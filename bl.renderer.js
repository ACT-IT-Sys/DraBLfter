// bl.renderer.js – ACT Global B/L. Geometry = SVG coordinates (595x842) taken from assets/bl-border.svg.
(() => {
  const cfg = window.BLConfig || {};
  const { escape } = window.BL.helpers;
  const L = cfg.labels;
  const U = { w: 595, h: 842 };
  const state = {
    rows: [{}],
    fields: {},
    copyMode: cfg.copyMode || "COPY",
    surrendered: !!cfg.showSurrendered,
    stamp: {
      x: cfg.surrendered?.defaultX ?? 150,
      y: cfg.surrendered?.defaultY ?? 175,
      w: cfg.surrendered?.defaultWidthMm ?? 38,
    },
  };
  const pct = (v, t) => ((v / t) * 100).toFixed(4) + "%";
  const box = (x1, y1, x2, y2, html, cls = "") =>
    `<div class="abs ${cls}" style="left:${pct(x1, U.w)};top:${pct(y1, U.h)};width:${pct(x2 - x1, U.w)};height:${pct(y2 - y1, U.h)}">${html}</div>`;
  const colsPct = (arr) => {
    const t = arr.reduce((a, b) => a + b, 0);
    return arr.map((v) => `<col style="width:${pct(v, t)}">`).join("");
  };

  function totalWords(n) {
    if (!n) return "";
    const w = (cfg.numberWords || [])[n] || String(n);
    const p = n === 1 ? cfg.totalWordsPattern : cfg.totalWordsPatternPlural;
    return (p || "{word} ( {n} ) CONTAINER ONLY")
      .replace("{word}", w)
      .replace("{n}", n);
  }

  function applyFallbacks(fields) {
    const pairs = cfg.fallbacks || [];
    pairs.forEach(([a, b]) => {
      const va = (fields[a] || "").trim();
      const vb = (fields[b] || "").trim();
      if (!va && vb) fields[a] = vb;
      else if (!vb && va) fields[b] = va;
    });
  }
  const field = (label, key, d, o = {}) => {
    const v = escape(d[key] ?? "");
    const c = o.area
      ? `<textarea data-key="${key}">${v}</textarea>`
      : `<input data-key="${key}" value="${v}">`;
    return `<div class="field ${o.center ? "center" : ""}"><label>${label}</label>${c}</div>`;
  };

  function sheet(d) {
    const logo = cfg.logos?.[cfg.logoVariant] || cfg.logos?.L2 || "";
    const gh = [
      [26, 159, L.containerNo],
      [159, 297, L.quantity],
      [297, 434, L.description],
      [434, 507, L.grossWeight],
      [507, 570, L.measurement],
    ];
    const rows = state.rows
      .map((r, i) => {
        const mid = r.merge
          ? `<td colspan="2"><textarea data-f="description" rows="1">${escape(r.description || "")}</textarea></td>`
          : `<td><input data-f="quantity" value="${escape(r.quantity || "")}"></td><td><textarea data-f="description" rows="1">${escape(r.description || "")}</textarea></td>`;
        return `<tr data-row="${i}">
        <td><input data-f="containerNo" value="${escape(r.containerNo || "")}"></td>${mid}
        <td><input class="num" data-f="grossWeight" value="${escape(r.grossWeight || "")}"></td>
        <td><input class="num" data-f="measurement" value="${escape(r.measurement || "")}">
          <div class="tools no-print"><label title="Merge Quantity + Description (this row only)"><input type="checkbox" data-merge ${r.merge ? "checked" : ""}>Merge Qty</label><button type="button" data-add title="Add row below">+</button><button type="button" data-del title="Delete row">✕</button></div></td>
      </tr>`;
      })
      .join("");
    const fr = (k, a = {}) =>
      `<td><textarea data-key="${k}">${escape(d[k] || "")}</textarea></td>`;
    return [
      box(26, 8, 570, 34, cfg.title, "title"),
      box(26, 34, 297, 112, field(L.shipper, "shipper", d, { area: 1 })),
      box(26, 112, 297, 195, field(L.consignee, "consignee", d, { area: 1 })),
      box(26, 195, 297, 273, field(L.notify, "notify", d, { area: 1 })),
      box(26, 273, 159, 297, field(L.preCarriage, "preCarriage", d)),
      box(159, 273, 297, 297, field(L.placeOfReceipt, "placeOfReceipt", d)),
      box(26, 297, 159, 321, field(L.vessel, "vessel", d)),
      box(159, 297, 297, 321, field(L.voyage, "voyage", d)),
      box(26, 321, 159, 345, field(L.portLoading, "portLoading", d)),
      box(159, 321, 297, 345, field(L.portDischarge, "portDischarge", d)),
      box(394, 34, 570, 61, field(L.blNo, "blNo", d, { center: 1 })),
      box(
        297,
        61,
        570,
        242,
        `<div class="company"><img src="${logo}" alt=""><div class="co">${cfg.company}</div>${cfg.address}<br>Phone : ${cfg.phone} Fax : ${cfg.fax}<br>E-mail : ${cfg.email} Website : ${cfg.website}</div>`,
      ),
      box(
        297,
        242,
        570,
        321,
        field(L.deliveryApply, "deliveryApply", d, { area: 1 }),
      ),
      box(297, 321, 434, 345, field(L.placeDelivery, "placeDelivery", d)),
      box(
        434,
        321,
        570,
        345,
        field(L.noOriginals, "noOriginals", {
          noOriginals: d.noOriginals ?? cfg.defaults.noOfOriginals,
        }),
      ),
      ...gh.map(([a, b, t]) => box(a, 345, b, 363, t, "gh")),
      box(
        26,
        363,
        570,
        567,
        `<table><colgroup>${colsPct([133, 138, 137, 73, 63])}</colgroup><tbody>${rows}</tbody></table>`,
        "rows",
      ),
      box(26, 363, 20, 567, cfg.verticalNote, "vnote"),
      box(26, 545, 570, 567, state.copyMode, "copy-text"),
      state.surrendered
        ? `<div class="stamp-wrap" style="left:${state.stamp.x}mm;top:${state.stamp.y}mm;width:${state.stamp.w}mm" data-stamp>
            <img src="${cfg.surrenderedStamp}" alt="">
            <div class="handle no-print" data-resize></div>
          </div>`
        : "",
      box(
        26,
        567,
        172,
        591,
        `<div class="field"><label>${L.totalWords}</label></div>`,
      ),
      box(
        172,
        567,
        570,
        591,
        `<div class="field"><input data-key="totalWords" value="${escape(d.totalWords || "")}"></div>`,
      ),
      box(
        26,
        591,
        570,
        707,
        `<table class="freight"><colgroup>${colsPct([166, 98, 99, 99, 82])}</colgroup>
        <tr><th>${L.freight}</th><th>Revenue Tons</th><th>Rate <span style="float:right">Per</span></th><th>Prepaid</th><th>Collect</th></tr>
        <tr>${fr("freightDesc")}${fr("revTons")}<td><div class="rateper"><textarea data-key="rate">${escape(d.rate || "")}</textarea><textarea class="num" style="width:40%" data-key="per">${escape(d.per || "")}</textarea></div></td>${fr("prepaid")}${fr("collect")}</tr></table>`,
      ),
      box(26, 707, 98, 732, field("Ex. Rate", "exRate", d)),
      box(98, 707, 247, 732, field("Prepaid at", "prepaidAt", d)),
      box(247, 707, 389, 732, field("Payable at", "payableAt", d)),
      box(
        389,
        707,
        570,
        732,
        field(L.placeDate, "placeDate", {
          placeDate: d.placeDate ?? cfg.defaults.placeOfIssue,
        }),
      ),
      box(
        26,
        732,
        389,
        830,
        cfg.legal
          .split("\n")
          .map((p) => `<p>${escape(p)}</p>`)
          .join(""),
        "legal",
      ),
      box(
        389,
        732,
        570,
        830,
        `BY ..............................................<br>AS AGENT FOR THE CARRIER<span class="co">${cfg.company.replace("PT. ", "").toUpperCase()}</span>`,
        "sig",
      ),
    ].join("");
  }

  function render() {
    const el = document.getElementById("preview");
    if (!el) return;
    const d = { ...state.fields };
    if (document.getElementById("autoTotalFlag")?.checked ?? cfg.autoTotalWords)
      d.totalWords = totalWords(state.rows.length);
    el.innerHTML = `<div class="page" style="background-image:url('${cfg.borderSvg}')">${sheet(d)}</div>`;
    // Rows taller than the goods area (y 363–567) would cover the totals: flag it on screen.
    const rows = el.querySelector(".rows"),
      tbl = rows?.querySelector("table");
    const over = !!rows && tbl.offsetHeight > rows.clientHeight + 1;
    rows?.classList.toggle("over", over);
    const w = document.getElementById("overflowWarn");
    if (w)
      w.textContent = over
        ? "⚠ Too many rows for one page — content overlaps the totals"
        : "";
  }

  const root = () => document.getElementById("preview");
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (!root()?.contains(t)) return;
    if (t.dataset.key) state.fields[t.dataset.key] = t.value;
    const tr = t.closest("tr[data-row]");
    if (tr && t.dataset.f) state.rows[+tr.dataset.row][t.dataset.f] = t.value;
    if (t.dataset.f) {
      const r = root().querySelector(".rows");
      r?.classList.toggle(
        "over",
        r.querySelector("table").offsetHeight > r.clientHeight + 1,
      );
    }
  });
  document.addEventListener("change", (e) => {
    const t = e.target,
      tr = t.closest?.("tr[data-row]");
    if (root()?.contains(t) && tr && t.matches("[data-merge]")) {
      state.rows[+tr.dataset.row].merge = t.checked;
      render();
    }
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button"),
      tr = b?.closest("tr[data-row]");
    if (!tr || !root()?.contains(b)) return;
    const i = +tr.dataset.row;
    if (b.hasAttribute("data-add")) {
      state.rows.splice(i + 1, 0, {});
      render();
    }
    if (b.hasAttribute("data-del") && state.rows.length > 1) {
      state.rows.splice(i, 1);
      render();
    }
  });

  // --- Surrendered stamp drag + resize (ratio locked) ---
  let drag = null;
  const mm = (px, page) => (px / page.getBoundingClientRect().width) * 210;

  document.addEventListener("pointerdown", (e) => {
    const wrap = e.target.closest?.(".stamp-wrap");
    if (!wrap || !root()?.contains(wrap)) return;
    const page = wrap.closest(".page");
    const rect = page.getBoundingClientRect();
    const isResize = e.target.hasAttribute("data-resize");
    drag = {
      wrap,
      page,
      isResize,
      startX: e.clientX,
      startY: e.clientY,
      origX: state.stamp.x,
      origY: state.stamp.y,
      origW: state.stamp.w,
      ratio:
        wrap.querySelector("img").naturalHeight /
          wrap.querySelector("img").naturalWidth || 0.4,
    };
    wrap.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });

  document.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = mm(e.clientX - drag.startX, drag.page);
    const dy = mm(e.clientY - drag.startY, drag.page);
    const lim = cfg.surrendered || {};
    if (drag.isResize) {
      let w = Math.max(
        lim.minWidthMm || 18,
        Math.min(lim.maxWidthMm || 90, drag.origW + dx),
      );
      state.stamp.w = w;
      drag.wrap.style.width = w + "mm";
    } else {
      state.stamp.x = drag.origX + dx;
      state.stamp.y = drag.origY + dy;
      drag.wrap.style.left = state.stamp.x + "mm";
      drag.wrap.style.top = state.stamp.y + "mm";
    }
  });

  document.addEventListener("pointerup", () => {
    drag = null;
  });
  document.addEventListener("pointercancel", () => {
    drag = null;
  });

  window.BLRenderer = {
    render,
    addRow() {
      state.rows.push({});
      render();
    },
    reset() {
      state.fields = {};
      render();
    }, // keeps container rows
    setRows(r) {
      state.rows = r.length ? r : [{}];
      render();
    },
    setCopyMode(m) {
      state.copyMode = m;
      render();
    },
    setSurrendered(v) {
      state.surrendered = !!v;
      render();
    },
  };
  document
    .getElementById("reset")
    ?.addEventListener("click", () => window.BLRenderer.reset());
  document.getElementById("autoTotalFlag")?.addEventListener("change", render);
  document
    .getElementById("surrenderedFlag")
    ?.addEventListener("change", (e) =>
      window.BLRenderer.setSurrendered(e.target.checked),
    );
  document
    .getElementById("copyMode")
    ?.addEventListener("change", (e) =>
      window.BLRenderer.setCopyMode(e.target.value),
    );

  // --- Sheet search ---
  document.getElementById("searchBtn")?.addEventListener("click", async () => {
    const q = document.getElementById("searchInput")?.value.trim();
    if (!q) return;
    const btn = document.getElementById("searchBtn");
    btn.disabled = true;
    btn.textContent = "Searching…";
    try {
      const rows = await window.BLSheet.loadRows();
      const hits = window.BLSheet.search(rows, q);
      if (!hits.length) {
        alert("No match");
        return;
      }
      if (hits.length === 1) {
        Object.assign(state.fields, hits[0]);
        applyFallbacks(state.fields);
        render();
      } else {
        const pick = hits
          .map((h, i) => `${i + 1}. ${h.blNo || "?"} – ${h.consignee || "?"}`)
          .join("\n");
        const n = prompt(`Multiple matches:\n${pick}\n\nEnter number:`);
        const idx = parseInt(n, 10) - 1;
        if (hits[idx]) {
          Object.assign(state.fields, hits[idx]);
          applyFallbacks(state.fields);
          render();
        }
      }
    } catch (err) {
      alert("Search failed: " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Search";
    }
  });
  document.getElementById("searchInput")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("searchBtn")?.click();
  });

  render();
})();
