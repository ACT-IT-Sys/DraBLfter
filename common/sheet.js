// sheet.js – Google Sheet search for Bill of Lading (config-driven)
(() => {
  const cfg = () => window.BLConfig?.sheet || {};

  function csvUrl() {
    const s = cfg();
    if (s.csvUrl) return s.csvUrl;
    if (s.sheetId)
      return `https://docs.google.com/spreadsheets/d/${s.sheetId}/export?format=csv&gid=${s.tabGid || "0"}`;
    return "";
  }

  function parseCsv(text) {
    const rows = [];
    let cur = "", inQ = false, row = [];
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') { inQ = !inQ; continue; }
      if (!inQ && c === ",") { row.push(cur); cur = ""; continue; }
      if (!inQ && (c === "\n" || c === "\r")) {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur); rows.push(row); row = []; cur = ""; continue;
      }
      cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(c => c.trim()));
  }

  async function loadRows() {
    const url = csvUrl();
    if (!url) throw new Error("No sheet URL configured");
    const res = await fetch(url);
    if (!res.ok) throw new Error("Sheet fetch failed");
    const text = await res.text();
    const table = parseCsv(text);
    if (!table.length) return [];
    const headers = table[0].map(h => h.trim());
    const map = cfg().headerMap || {};
    return table.slice(1).map(r => {
      const obj = {};
      headers.forEach((h, i) => {
        const key = map[h] || h;
        obj[key] = (r[i] || "").trim();
      });
      return obj;
    });
  }

  function search(rows, q) {
    if (!q) return [];
    const indexed = cfg().indexed || ["blNo", "consignee"];
    const needle = q.toLowerCase();
    return rows.filter(r =>
      indexed.some(k => (r[k] || "").toLowerCase().includes(needle))
    );
  }

  window.BLSheet = { loadRows, search };
})();
