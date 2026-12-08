// sheet.js – Google Sheet read/search/write-back for Bill of Lading (config-driven)
(() => {
  const cfg = () => window.BLConfig?.sheet || {};
  const TTL_MS = 60_000; // reuse a downloaded sheet for a minute
  const TIMEOUT_MS = 15_000;

  // url -> { at, rows, promise }.  `promise` de-duplicates concurrent loads (focus + input fire together).
  const cache = new Map();

  const exportUrl = (gid) =>
    cfg().sheetId
      ? `https://docs.google.com/spreadsheets/d/${cfg().sheetId}/export?format=csv&gid=${gid || "0"}`
      : "";
  const mainUrl = () => cfg().csvUrl || exportUrl(cfg().tabGid);
  const containersUrl = () =>
    cfg().containersCsvUrl ||
    (cfg().containersTabGid ? exportUrl(cfg().containersTabGid) : "");

  // RFC-4180: quoted fields, "" escapes, commas/newlines inside quotes, CRLF, BOM.
  function parseCsv(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const rows = [];
    let cur = "",
      row = [],
      inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            cur += '"';
            i++;
          } else inQ = false;
        } else cur += c;
        continue;
      }
      if (c === '"') inQ = true;
      else if (c === ",") {
        row.push(cur);
        cur = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur);
        rows.push(row);
        row = [];
        cur = "";
      } else cur += c;
    }
    if (cur || row.length) {
      row.push(cur);
      rows.push(row);
    }
    return rows.filter((r) => r.some((c) => c.trim()));
  }

  async function fetchText(url, { bust = false } = {}) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const u = bust
        ? url + (url.includes("?") ? "&" : "?") + "_=" + Date.now()
        : url;
      const res = await fetch(u, {
        signal: ctl.signal,
        cache: bust ? "no-store" : "default",
      });
      if (!res.ok) throw new Error(`Sheet fetch failed (${res.status})`);
      return await res.text();
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Sheet request timed out");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  // Header matching ignores case / extra spaces, so "b/l no." or "B/L  No." still map.
  const norm = (h) =>
    String(h ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();

  function toObjects(table, map) {
    if (!table.length) return [];
    const lookup = Object.fromEntries(
      Object.entries(map || {}).map(([h, k]) => [norm(h), k]),
    );
    const keys = table[0].map((h) => lookup[norm(h)] || String(h).trim());
    return table.slice(1).map((r) => {
      const o = {};
      keys.forEach((k, i) => {
        o[k] = String(r[i] ?? "").trim();
      });
      return o;
    });
  }

  // One cached, de-duplicated table loader for both sheets.
  // Failures are never cached; if a refresh fails but old data exists, old data is served.
  function loadTable(url, map, { force = false } = {}) {
    if (!url) return Promise.reject(new Error("No sheet URL configured"));
    const hit = cache.get(url);
    if (hit?.promise) return hit.promise;
    if (!force && hit?.rows && Date.now() - hit.at < TTL_MS)
      return Promise.resolve(hit.rows);

    const promise = fetchText(url, { bust: force })
      .then((txt) => {
        const rows = toObjects(parseCsv(txt), map);
        cache.set(url, { at: Date.now(), rows });
        return rows;
      })
      .catch((err) => {
        if (hit?.rows) {
          cache.set(url, { at: hit.at, rows: hit.rows });
          return hit.rows;
        } // stale > nothing
        cache.delete(url);
        throw err;
      });
    cache.set(url, { ...(hit || {}), promise });
    return promise;
  }

  const loadRows = (opts) => loadTable(mainUrl(), cfg().headerMap, opts);

  function invalidate() {
    cache.clear();
  }

  function getIndexedColumns() {
    const s = cfg();
    const keys = s.indexed || ["blNo", "consignee"];
    const reverse = {};
    Object.entries(s.headerMap || {}).forEach(([h, k]) => {
      if (!reverse[k]) reverse[k] = h;
    });
    const labels = window.BLConfig?.labels || {};
    return keys.map((key) => ({
      key,
      label: labels[key] || reverse[key] || key,
    }));
  }

  function search(rows, q) {
    const needle = String(q || "")
      .trim()
      .toLowerCase();
    const indexed = cfg().indexed || ["blNo", "consignee"];
    if (!needle) return cfg().showRecentOnFocus ? rows.slice() : [];
    return rows.filter((r) =>
      indexed.some((k) => (r[k] || "").toLowerCase().includes(needle)),
    );
  }

  const TRUE_RE = /^(1|true|yes|y)$/i;
  async function loadContainerRows(blNo, opts) {
    const needle = String(blNo ?? "")
      .trim()
      .toLowerCase();
    if (!needle || !containersUrl()) return [];
    const all = await loadTable(containersUrl(), cfg().containerMap, opts);
    return all
      .filter((r) => (r.blNo || "").trim().toLowerCase() === needle)
      .map((r) => ({
        containerNo: r.containerNo || "",
        quantity: r.quantity || "",
        description: r.description || "",
        grossWeight: r.grossWeight || "",
        nWeight: r.nWeight || "",
        measurement: r.measurement || "",
        merge: TRUE_RE.test(r.merge || ""),
      }));
  }

  // Write-back to the Apps Script web app. Always invalidates the read cache so the next
  // search shows what was just saved instead of a minute-old copy.
  async function postRecord(payload) {
    const url = cfg().webAppUrl;
    if (!url) throw new Error("No webAppUrl configured");
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS * 2); // script locks/writes can be slow
    try {
      const body = cfg().token ? { ...payload, token: cfg().token } : payload;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // simple request → no CORS preflight
        body: JSON.stringify(body),
        signal: ctl.signal,
      });
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(
          res.ok ? "Unexpected reply from script" : `HTTP ${res.status}`,
        );
      }
      if (json.error || json.ok === false)
        throw new Error(json.error || "Script reported failure");
      return json;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Request timed out");
      throw e;
    } finally {
      clearTimeout(timer);
      invalidate();
    }
  }

  window.BLSheet = {
    loadRows,
    search,
    getIndexedColumns,
    loadContainerRows,
    postRecord,
    invalidate,
  };
})();
