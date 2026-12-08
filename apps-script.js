/**
 * Apps Script – paste into the script bound to your spreadsheet.
 * Deploy as Web app: Execute as Me, Who has access: Anyone.
 *
 * Optional hardening (Project Settings → Script properties):
 *   TOKEN         shared secret; when set, requests must send the same `token` (BLConfig.sheet.token)
 *   MAIN_SHEET    name of the B/L tab        (default: first tab)
 *   CONT_SHEET    name of the container tab  (default: "Containers", else second tab)
 *
 * POST body: { blNo, fields, rows, replaceContainers?, token? }
 *   rows: [{ containerNo, quantity, description, grossWeight, nWeight, measurement, merge }]
 *   replaceContainers: true → containers of this B/L that are not in `rows` are deleted
 *
 * Containers header row: BL, Container, Quantity, Description, Weight, NWeight, Measurement, MERGE
 */
const MAX_ROWS = 300;
const MAX_CELL = 5000;

const BL_FIELD_MAP = {
  consignee: "CNEE",
  shipper: "Shipper",
  notify: "Notify party",
  vessel: "Vessel",
  voyage: "Voyage",
  portLoading: "Port of Loading",
  placeOfReceipt: "Place of receipt",
  portDischarge: "Port of discharge",
  placeDelivery: "Place of delivery",
  noOriginals: "Original Bs/L",
  deliveryApply: "FOR DELIVERY APPLY TO",
  shippedDate: "DATE",
  inword: "Inword",
};

function doPost(e) {
  // One writer at a time: concurrent submits used to race (duplicate appended rows).
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return json({ ok: false, error: "Server busy, try again" });
  }
  try {
    if (!e || !e.postData || !e.postData.contents)
      throw new Error("Empty request");
    const data = JSON.parse(e.postData.contents);

    const token = PropertiesService.getScriptProperties().getProperty("TOKEN");
    if (token && data.token !== token) throw new Error("Unauthorized");

    const blNo = clean(data.blNo);
    if (!blNo) throw new Error("blNo is required");
    const rows = Array.isArray(data.rows) ? data.rows : [];
    if (rows.length > MAX_ROWS)
      throw new Error("Too many rows (max " + MAX_ROWS + ")");
    const fields =
      data.fields && typeof data.fields === "object" ? data.fields : {};

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const result = { ok: true, bl: false, containers: 0, deleted: 0 };
    result.bl = updateBlRow(ss, blNo, fields);
    const c = upsertContainers(ss, blNo, rows, data.replaceContainers === true);
    result.containers = c.count;
    result.deleted = c.deleted;
    return json(result);
  } catch (err) {
    return json({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- helpers ---------- */

const key = (v) =>
  String(v == null ? "" : v)
    .trim()
    .toLowerCase();
const clean = (v) => String(v == null ? "" : v).trim();

// Anything that starts with = + - @ would be evaluated as a formula by Sheets
// (e.g. "=IMPORTXML(...)"). Prefix an apostrophe so user text always stays text.
function safe(v) {
  let s = String(v == null ? "" : v);
  if (s.length > MAX_CELL) s = s.slice(0, MAX_CELL);
  if (/^[=+\-@]/.test(s) && !/^[+-]?\d+([.,]\d+)*$/.test(s)) s = "'" + s;
  return s;
}

function findCol(headers, name) {
  const n = key(name);
  return headers.findIndex((h) => key(h) === n);
}

// Keep formulas: getValues() flattens them, so rewriting a row from values would silently
// replace formula cells with static results. cells[i][j] = formula if present, else value.
function mergeCells(values, formulas) {
  return values.map((v, j) => (formulas && formulas[j]) || v);
}

function pickSheet(ss, propName, fallbackName, fallbackIndex) {
  const wanted = PropertiesService.getScriptProperties().getProperty(propName);
  return (
    (wanted && ss.getSheetByName(wanted)) ||
    (fallbackName && ss.getSheetByName(fallbackName)) ||
    ss.getSheets()[fallbackIndex] ||
    null
  );
}

/* ---------- main B/L row ---------- */

function updateBlRow(ss, blNo, fields) {
  const sheet = pickSheet(ss, "MAIN_SHEET", null, 0);
  if (!sheet) return false;
  const range = sheet.getDataRange();
  const values = range.getValues();
  const formulas = range.getFormulas();
  if (values.length < 2) return false;
  const headers = values[0].map(String);
  const blCol = findCol(headers, "B/L No.");
  if (blCol < 0) return false;

  const needle = key(blNo);
  const rowIdx = values.findIndex((r, i) => i > 0 && key(r[blCol]) === needle);
  if (rowIdx < 0) return false;

  // Single batched write instead of one setValue() per cell.
  const row = mergeCells(values[rowIdx], formulas[rowIdx]);
  Object.keys(BL_FIELD_MAP).forEach((k) => {
    if (fields[k] == null) return;
    const col = findCol(headers, BL_FIELD_MAP[k]);
    if (col >= 0) row[col] = safe(fields[k]);
  });
  sheet.getRange(rowIdx + 1, 1, 1, row.length).setValues([row]);
  return true;
}

/* ---------- containers ---------- */

function upsertContainers(ss, blNo, rows, replace) {
  const out = { count: 0, deleted: 0 };
  const sheet = pickSheet(ss, "CONT_SHEET", "Containers", 1);
  if (!sheet) return out;
  const range = sheet.getDataRange();
  const values = range.getValues();
  if (!values.length) return out;
  const formulas = range.getFormulas();
  const cells = values.map((r, i) => mergeCells(r, formulas[i]));
  const dirty = new Set();
  const headers = values[0].map(String);

  const c = {
    bl: findCol(headers, "BL"),
    cont: findCol(headers, "Container"),
    qty: findCol(headers, "Quantity"),
    desc: findCol(headers, "Description"),
    w: findCol(headers, "Weight"),
    nw: findCol(headers, "NWeight"),
    m: findCol(headers, "Measurement"),
    merge: findCol(headers, "MERGE"),
  };
  if (c.bl < 0 || c.cont < 0) return out;

  const needle = key(blNo);
  // In-memory index (BL|container → row index) so duplicates inside one payload update, not append.
  const index = new Map();
  for (let i = 1; i < values.length; i++) {
    index.set(key(values[i][c.bl]) + "|" + key(values[i][c.cont]), i);
  }

  const submitted = new Set();
  const append = [];
  const pending = new Map();
  const width = headers.length;
  const set = (arr, col, v) => {
    if (col >= 0) arr[col] = v;
  };

  rows.forEach((r) => {
    const cont = clean(r && r.containerNo);
    if (!cont) return;
    const k = needle + "|" + key(cont);
    submitted.add(k);

    const existing = index.get(k);
    let target;
    if (existing !== undefined) {
      target = cells[existing];
      dirty.add(existing);
    } else if (pending.has(k)) {
      target = pending.get(k); // same container twice in one payload → last one wins
    } else {
      target = new Array(width).fill("");
      pending.set(k, target);
      append.push(target);
    }
    set(target, c.bl, safe(blNo));
    set(target, c.cont, safe(cont));
    set(target, c.qty, safe(r.quantity));
    set(target, c.desc, safe(r.description));
    set(target, c.w, safe(r.grossWeight));
    set(target, c.nw, safe(r.nWeight));
    set(target, c.m, safe(r.measurement));
    set(target, c.merge, r.merge ? "TRUE" : "FALSE");

    out.count++;
  });

  // 1) write back ONLY the rows that changed (untouched rows/formulas are never rewritten)
  dirty.forEach((i) => {
    sheet.getRange(i + 1, 1, 1, width).setValues([padTo(cells[i], width)]);
  });
  // 2) append new rows in one call
  if (append.length) {
    sheet
      .getRange(sheet.getLastRow() + 1, 1, append.length, width)
      .setValues(append);
  }
  // 3) optional: remove containers of this B/L that were deleted in the form (bottom-up)
  if (replace) {
    const fresh = sheet.getDataRange().getValues();
    for (let i = fresh.length - 1; i >= 1; i--) {
      if (
        key(fresh[i][c.bl]) === needle &&
        !submitted.has(needle + "|" + key(fresh[i][c.cont]))
      ) {
        sheet.deleteRow(i + 1);
        out.deleted++;
      }
    }
  }
  return out;
}

function padTo(row, width) {
  const r = row.slice(0, width);
  while (r.length < width) r.push("");
  return r;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
