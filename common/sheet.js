// sheet.js – Google Sheet search for Bill of Lading (config-driven)
(() => {
  const cfg = () => window.BLConfig?.sheet || {};
  const TTL_MS = 60_000; // reuse the downloaded sheet for a minute
  const TIMEOUT_MS = 15_000;
  let cache = { at: 0, rows: null };

  function csvUrl() {
    const s = cfg();
    if (s.csvUrl) return s.csvUrl;
    if (s.sheetId)
      return `https://docs.google.com/spreadsheets/d/${s.sheetId}/export?format=csv&gid=${s.tabGid || "0"}`;
    return "";
  }

  // RFC-4180 style: quoted fields, "" escapes, commas/newlines inside quotes, CRLF, BOM.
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

  async function fetchText(url) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { signal: ctl.signal });
      if (!res.ok) throw new Error(`Sheet fetch failed (${res.status})`);
      return await res.text();
    } catch (e) {
      if (e.name === "AbortError") throw new Error("Sheet request timed out");
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadRows({ force = false } = {}) {
    if (!force && cache.rows && Date.now() - cache.at < TTL_MS)
      return cache.rows;
    const url = csvUrl();
    if (!url) throw new Error("No sheet URL configured");
    const table = parseCsv(await fetchText(url));
    if (!table.length) return (cache = { at: Date.now(), rows: [] }).rows;
    const headers = table[0].map((h) => h.trim());
    const map = cfg().headerMap || {};
    const rows = table.slice(1).map((r) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[map[h] || h] = (r[i] || "").trim();
      });
      return obj;
    });
    cache = { at: Date.now(), rows };
    return rows;
  }

  function search(rows, q) {
    const needle = String(q || "")
      .trim()
      .toLowerCase();
    if (!needle) return [];
    const indexed = cfg().indexed || ["blNo", "consignee"];
    return rows.filter((r) =>
      indexed.some((k) => (r[k] || "").toLowerCase().includes(needle)),
    );
  }

  window.BLSheet = { loadRows, search };
})();
