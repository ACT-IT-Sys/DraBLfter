// bl.renderer.js – ACT Global B/L. Geometry = SVG coordinates (595x842) taken from assets/bl-border.svg.

(() => {
  const cfg = window.BLConfig || {};

  const { escape, formatDate } = window.BL.helpers;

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

      w: cfg.surrendered?.defaultWidthMm ?? 48,
    },
  };

  const pct = (v, t) => ((v / t) * 100).toFixed(4) + "%";

  const box = (x1, y1, x2, y2, html, cls = "") =>
    `<div class="abs ${cls}" style="left:${pct(x1, U.w)};top:${pct(y1, U.h)};width:${pct(x2 - x1, U.w)};height:${pct(y2 - y1, U.h)}">${html}</div>`;

  const hasVal = (v) => String(v ?? "").trim() !== "";

  // Unit label is shown only while its value cell has content.

  const unitAttr = (v) => (hasVal(v) ? "" : " hidden");

  const unitHtml = (u, def) => escape(u || def).replace("³", "<sup>3</sup>");

  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

  const colsPct = (arr) => {
    const t = arr.reduce((a, b) => a + b, 0);

    return arr.map((v) => `<col style="width:${pct(v, t)}">`).join("");
  };

  // Only rows that actually have a container no. count as containers.
  const containerCount = () =>
    state.rows.filter((r) => hasVal(r.containerNo)).length;

  const autoTotalOn = () =>
    document.getElementById("autoTotalFlag")?.checked ?? cfg.autoTotalWords;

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
          ? `<td colspan="2"><div class="merge-flex"><input style="text-align: center;" data-f="quantity" value="${escape(r.quantity || "")}"><textarea style="text-align: center;" data-f="description" rows="1">${escape(r.description || "")}</textarea></div></td>`
          : `<td><input style="text-align: center;" data-f="quantity" value="${escape(r.quantity || "")}"></td><td><textarea style="text-align: center;" data-f="description" rows="1">${escape(r.description || "")}</textarea></td>`;

        return `<tr data-row="${i}">
        <td><textarea data-f="containerNo" rows="1">${escape(r.containerNo || "")}</textarea></td>${mid}
        <td>
          <div class="val-unit">
            <input class="num" data-f="grossWeight" value="${escape(r.grossWeight || "")}">
            <span class="unit"${unitAttr(r.grossWeight)}>${unitHtml(cfg.units?.grossWeight, "KGS")}</span>
          </div>
          <div class="nw-block"${unitAttr(r.grossWeight)}><span class="nw-label">${escape(cfg.nWeightLabel || "N.W. :")}</span><input data-f="nWeight" value="${escape(r.nWeight || "")}"><span class="nw-unit">${unitHtml(cfg.units?.grossWeight, "KGS")}</span></div>
        </td>
        <td><div class="val-unit"><input class="num" data-f="measurement" value="${escape(r.measurement || "")}"><span class="unit"${unitAttr(r.measurement)}>${unitHtml(cfg.units?.measurement, "M³")}</span></div>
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

      box(394, 34, 570, 61, field(L.blNo, "blNo", d, { center: 1 }), "blno"),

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

      box(26, 363, 44, 567, cfg.verticalNote, "vnote"),

      box(26, 545, 570, 567, state.copyMode, "copy-text"),

      state.surrendered
        ? `<div class="stamp-wrap" style="left:${state.stamp.x}mm;top:${state.stamp.y}mm;width:${state.stamp.w}mm;transform:rotate(${state.stamp.rot || 0}deg);opacity:${state.stamp.op || 0.85}" data-stamp>
            <img src="${cfg.surrenderedStamp}" alt="" style="mix-blend-mode:${cfg.surrendered?.style?.blend || "multiply"}">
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

        480,

        591,

        `<div class="field"><input data-key="totalWords" value="${escape(d.totalWords || "")}"></div>`,
      ),

      box(
        480,

        567,

        570,

        591,

        `<div class="sob">${cfg.shippedOnBoard || "SHIPPED ON BOARD"}<br>${escape(d.placeDateVal || "")}</div>`,
      ),

      box(
        26,

        591,

        570,

        707,

        `<table class="freight"><colgroup>${colsPct([166, 98, 99, 99, 82])}</colgroup>

        <tr><th>${L.freight}</th><th>Revenue Tons</th><th>Rate <span style="float:right">Per</span></th><th>Prepaid</th><th>Collect</th></tr>

        <tr>${fr("freightDesc")}${fr("revTons")}<td><div class="rateper"><textarea data-key="rate">${escape(d.rate || "")}</textarea><textarea class="num" style="width:40%" data-key="per">${escape(d.per || "")}</textarea></div></td><td class="center"><textarea data-key="prepaid">${escape(d.prepaid || "")}</textarea></td><td class="center"><textarea data-key="collect">${escape(d.collect || "")}</textarea></td></tr></table>`,
      ),

      box(26, 707, 98, 732, field("Ex. Rate", "exRate", d)),

      box(98, 707, 247, 732, field("Prepaid at", "prepaidAt", d)),

      box(247, 707, 389, 732, field("Payable at", "payableAt", d)),

      box(
        389,

        707,

        570,

        732,

        `<div class="place-date-split">

          <div class="field" style="width:fit-content"><label>${L.placeDate}</label><input style="text-transform:uppercase; width: 20mm;" data-key="placeCity" value="${escape(d.placeCity ?? cfg.placeOfIssueCity ?? "")}"></div>

          <div class="field"><label>&nbsp;</label><input data-key="placeDateVal" value="${escape(d.placeDateVal || "")}" style="position: relative; right: 13px; margin: 0px 10px 0px auto; width: 29mm; text-align: right; padding: 0px !important;"></div>

        </div>`,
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

        `<img class="logo-sig" src="${cfg.logos?.[cfg.logoVariant] || cfg.logos?.L2 || ""}" alt=""><input class="signatory-overlay" data-key="signatory" value="${escape(d.signatory ?? cfg.signatory ?? "")}">BY ..............................................<br>AS AGENT FOR THE CARRIER<span class="co">${cfg.company.replace("PT. ", "").toUpperCase()}</span>`,

        "sig",
      ),
    ].join("");
  }

  function applyTheme(key) {
    const t = cfg.themes?.[key] || cfg.themes?.[cfg.defaultTheme];
    if (!t) return;
    const page = document.querySelector("#preview .page");
    if (page) {
      page.style.backgroundImage = `url('${t.svg}')`;
      page.style.setProperty("--ink", t.ink);
      page.style.setProperty("--input", t.input);
      page.style.setProperty("--co", t.co || t.ink);
      page.style.setProperty("--detail", t.detail || t.ink);
    }
    document.documentElement.style.setProperty("--ink", t.ink);
    document.documentElement.style.setProperty("--input", t.input);
    document.documentElement.style.setProperty("--co", t.co || t.ink);
    document.documentElement.style.setProperty("--detail", t.detail || t.ink);
    state.theme = key;
  }

  // Auto-height for the goods-table textareas (container no. / description):
  // the <tr> follows its tallest cell, so rows expand instead of clipping text.
  function grow(el) {
    if (!el || !el.isConnected) return;
    el.style.height = "auto";
    const h = el.scrollHeight;
    if (h) el.style.height = h + "px"; // 0 = not laid out yet (hidden)
  }

  function growAll(scope = document.getElementById("preview")) {
    scope?.querySelectorAll(".rows textarea").forEach(grow);
    checkOverflow();
  }

  // Font load / print can change line wrapping, so re-measure.
  document.fonts?.ready?.then(() => growAll());
  window.addEventListener("beforeprint", () => growAll());

  function render() {
    const el = document.getElementById("preview");

    if (!el) return;

    const d = { ...state.fields };

    if (autoTotalOn()) {
      d.totalWords = totalWords(containerCount());
      state.fields.totalWords = d.totalWords; // keep it if "auto" is switched off later
    }

    el.innerHTML = `<div class="page" style="background-image:url('${cfg.borderSvg}')">${sheet(d)}</div>`;

    growAll(el);
  }

  const root = () => document.getElementById("preview");

  // Rows taller than the goods area (y 363–567) would cover the totals: flag it on screen.

  function checkOverflow() {
    const r = root()?.querySelector(".rows");

    const t = r?.querySelector("table");

    const over = !!t && t.offsetHeight > r.clientHeight + 1;

    r?.classList.toggle("over", over);

    const w = document.getElementById("overflowWarn");

    if (w)
      w.textContent = over
        ? "⚠ Too many rows for one page — content overlaps the totals"
        : "";
  }

  let loadSeq = 0;
  async function loadRecord(rec) {
    const seq = ++loadSeq;
    // Fresh B/L: start from the record only, so freight/prepaid/etc. typed on the previous one never leak over.
    state.fields = { ...rec };
    applyFallbacks(state.fields);
    if (rec.shippedDate) {
      state.fields.placeDateVal = formatDate(rec.shippedDate, cfg.dateFormat);
    }
    let rows = [{}];
    if (rec.blNo && window.BLSheet?.loadContainerRows) {
      try {
        const c = await window.BLSheet.loadContainerRows(rec.blNo);
        if (c.length) rows = c;
      } catch (e) {
        console.warn("Container load failed", e);
      }
    }
    if (seq !== loadSeq) return; // a newer selection finished first – don't overwrite it
    state.rows = rows;
    render();
  }

  document.addEventListener("input", (e) => {
    const t = e.target;

    if (!root()?.contains(t)) return;

    if (t.dataset.key) state.fields[t.dataset.key] = t.value;

    if (t.dataset.key === "placeDateVal") {
      const sob = root()?.querySelector(".sob");

      if (sob)
        sob.innerHTML = `${cfg.shippedOnBoard || "SHIPPED ON BOARD"}<br>${escape(t.value)}`;
    }

    const tr = t.closest("tr[data-row]");

    if (tr && t.dataset.f) {
      state.rows[+tr.dataset.row][t.dataset.f] = t.value;
      if (t.tagName === "TEXTAREA") grow(t);
      if (t.dataset.f === "containerNo" && autoTotalOn()) {
        state.fields.totalWords = totalWords(containerCount());
        const tw = root().querySelector('[data-key="totalWords"]');
        if (tw) tw.value = state.fields.totalWords;
      }
    }

    if (t.dataset.f) {
      if (t.dataset.f === "grossWeight" || t.dataset.f === "measurement") {
        const u = t.nextElementSibling;

        if (u?.classList.contains("unit")) u.hidden = !hasVal(t.value);
        if (t.dataset.f === "grossWeight")
          t.closest("td")
            ?.querySelector(".nw-block")
            ?.toggleAttribute("hidden", !hasVal(t.value));
      }

      checkOverflow();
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
      state.stamp.x = clamp(drag.origX + dx, 0, 210 - state.stamp.w);

      state.stamp.y = clamp(
        drag.origY + dy,

        0,

        297 - state.stamp.w * drag.ratio,
      );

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

  // --- Responsive Mobile Header Drawer ---

  function initHeaderDrawer() {
    const header = document.getElementById("appHeader");

    const toggleBtn = document.getElementById("headerToggle");

    const closeBtn = document.getElementById("headerClose");

    const backdrop = document.getElementById("headerBackdrop");

    if (!header || !toggleBtn) return;

    const setDrawer = (open) => {
      header.classList.toggle("is-open", open);

      backdrop?.classList.toggle("is-open", open);

      toggleBtn.setAttribute("aria-expanded", String(open));

      document.body.classList.toggle("drawer-open", open);
    };

    toggleBtn.addEventListener("click", () =>
      setDrawer(!header.classList.contains("is-open")),
    );

    closeBtn?.addEventListener("click", () => setDrawer(false));

    backdrop?.addEventListener("click", () => setDrawer(false));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && header.classList.contains("is-open")) {
        setDrawer(false);
      }
    });

    window.BLCloseDrawer = () => setDrawer(false);
  }

  // --- Live Sheet Search with Indexed Column Dropdown ---

  function initSheetSearch() {
    const input = document.getElementById("searchInput");

    const dropdown = document.getElementById("searchResults");

    const clearBtn = document.getElementById("searchClear");

    if (!input || !dropdown) return;

    let currentHits = [];

    let activeIdx = -1;

    let isLoading = false;
    let searchSeq = 0;

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    function highlight(text, query) {
      const raw = String(text ?? "");

      const q = String(query ?? "").trim();

      if (!q || !raw) return escape(raw);

      const re = new RegExp(`(${escapeRegex(q)})`, "ig");

      return raw

        .split(re)

        .map((part, i) =>
          i % 2 === 1 ? `<mark>${escape(part)}</mark>` : escape(part),
        )

        .join("");
    }

    function openDropdown() {
      dropdown.hidden = false;

      input.setAttribute("aria-expanded", "true");
    }

    function closeDropdown() {
      dropdown.hidden = true;

      input.setAttribute("aria-expanded", "false");

      activeIdx = -1;
    }

    function syncActiveItem() {
      const items = dropdown.querySelectorAll(".search-item");

      items.forEach((el, idx) => {
        const active = idx === activeIdx;

        el.classList.toggle("is-active", active);

        el.setAttribute("aria-selected", String(active));

        if (active) el.scrollIntoView({ block: "nearest" });
      });
    }

    function selectHit(idx) {
      const hit = currentHits[idx];

      if (!hit) return;

      loadRecord(hit);

      const cols = window.BLSheet?.getIndexedColumns?.() || [];

      const primaryKey = cols[0]?.key || "blNo";

      if (hit[primaryKey]) input.value = hit[primaryKey];

      if (clearBtn) clearBtn.hidden = !input.value;

      closeDropdown();

      window.BLCloseDrawer?.();
    }

    function renderStatus(message, isError = false) {
      currentHits = [];

      activeIdx = -1;

      dropdown.innerHTML = `<div class="search-status${isError ? " is-error" : ""}">${escape(message)}</div>`;

      openDropdown();
    }

    function renderResults(hits, query) {
      const limit = cfg.sheet?.searchDropdownLimit || 12;

      const cols = window.BLSheet?.getIndexedColumns?.() || [
        { key: "blNo", label: "B/L No." },

        { key: "consignee", label: "Consignee" },
      ];

      currentHits = hits.slice(0, limit);

      activeIdx = currentHits.length ? 0 : -1;

      if (!currentHits.length) {
        renderStatus(
          query
            ? `No matching records for "${query}"`
            : "No records found in sheet",
        );

        return;
      }

      const headerHtml = `<div class="search-header"><span>Indexed Results (${hits.length})</span><span>${cols.map((c) => escape(c.label)).join(" · ")}</span></div>`;

      const listHtml = currentHits

        .map((row, idx) => {
          const cells = cols

            .map((col, cIdx) => {
              const val = row[col.key] || "—";

              const cls =
                cIdx === 0 ? "search-col-primary" : "search-col-secondary";

              return `<div class="${cls}"><span class="search-col-label">${escape(col.label)}:</span> ${highlight(val, query)}</div>`;
            })

            .join("");

          return `<button type="button" role="option" class="search-item${idx === activeIdx ? " is-active" : ""}" data-hit-idx="${idx}" aria-selected="${idx === activeIdx}">${cells}</button>`;
        })

        .join("");

      const footerHtml =
        hits.length > limit
          ? `<div class="search-footer">Showing top ${limit} of ${hits.length} matches — type more to refine</div>`
          : "";

      dropdown.innerHTML = `${headerHtml}<div class="search-list">${listHtml}</div>${footerHtml}`;

      openDropdown();
    }

    async function runSearch({ forceFetch = false } = {}) {
      const q = input.value;
      const seq = ++searchSeq;

      if (clearBtn) clearBtn.hidden = !q;

      if (!window.BLSheet) {
        renderStatus("Sheet module not loaded", true);

        return;
      }

      const shouldShowEmpty = !!cfg.sheet?.showRecentOnFocus;

      if (!q.trim() && !shouldShowEmpty) {
        closeDropdown();

        return;
      }

      if (!isLoading) {
        isLoading = true;

        renderStatus("Loading sheet data…");
      }

      try {
        const rows = await window.BLSheet.loadRows({ force: forceFetch });
        if (seq !== searchSeq) return; // outdated response

        isLoading = false;

        const hits = window.BLSheet.search(rows, q);

        renderResults(hits, q.trim());
      } catch (err) {
        if (seq !== searchSeq) return;
        isLoading = false;
        renderStatus(`Sheet error: ${err.message}`, true);
      }
    }

    input.addEventListener("focus", () => runSearch());

    let debounce;
    input.addEventListener("input", () => {
      if (clearBtn) clearBtn.hidden = !input.value;
      clearTimeout(debounce);
      debounce = setTimeout(() => runSearch(), 120);
    });

    clearBtn?.addEventListener("click", () => {
      input.value = "";

      clearBtn.hidden = true;

      input.focus();

      runSearch();
    });

    input.addEventListener("keydown", (e) => {
      if (dropdown.hidden) {
        if (e.key === "ArrowDown" || e.key === "Enter") {
          e.preventDefault();

          runSearch();
        }

        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();

        if (currentHits.length) {
          activeIdx = (activeIdx + 1) % currentHits.length;

          syncActiveItem();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();

        if (currentHits.length) {
          activeIdx = (activeIdx - 1 + currentHits.length) % currentHits.length;

          syncActiveItem();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();

        if (activeIdx >= 0 && currentHits[activeIdx]) {
          selectHit(activeIdx);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();

        closeDropdown();
      }
    });

    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest("[data-hit-idx]");

      if (item) selectHit(Number(item.dataset.hitIdx));
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-box")) {
        closeDropdown();
      }
    });
  }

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
      if (v) {
        const s = cfg.surrendered?.style || {};
        const [rMin, rMax] = s.rotate || [-3, 3];
        const [oMin, oMax] = s.opacity || [0.78, 0.92];
        state.stamp.rot = rMin + Math.random() * (rMax - rMin);
        state.stamp.op = oMin + Math.random() * (oMax - oMin);
      }
      render();
    },
  };

  document.getElementById("refreshBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("refreshBtn");
    if (!window.BLSheet) return;
    btn.disabled = true;
    btn.textContent = "Refreshing…";
    try {
      window.BLSheet.invalidate();
      await window.BLSheet.loadRows({ force: true });
      const blNo = state.fields.blNo;
      if (blNo && window.BLSheet.loadContainerRows) {
        const c = await window.BLSheet.loadContainerRows(blNo, { force: true });
        if (c.length) {
          state.rows = c;
          render();
        }
      }
      btn.textContent = "Refreshed";
    } catch (e) {
      console.error(e);
      btn.textContent = "Refresh";
      alert("Refresh failed: " + e.message);
    } finally {
      setTimeout(() => {
        btn.textContent = "Refresh";
        btn.disabled = false;
      }, 1200);
    }
  });

  document.getElementById("reset")?.addEventListener("click", () => {
    window.BLRenderer.reset();
    window.BLCloseDrawer?.();
  });

  document.getElementById("submit")?.addEventListener("click", async () => {
    const btn = document.getElementById("submit");
    if (!window.BLSheet?.postRecord) return;
    const blNo = state.fields.blNo;
    if (!blNo) {
      alert("B/L No. is required");
      return;
    }
    btn.disabled = true;
    btn.textContent = "Submitting…";
    try {
      const rows = state.rows.filter((r) => hasVal(r.containerNo));
      const skipped =
        state.rows.length -
        rows.length -
        state.rows.filter(
          (r) => !Object.values(r).some((v) => v === true || hasVal(v)),
        ).length;
      const fields = { ...state.fields };
      // Date edited on the form is written back to DATE; otherwise the sheet's own value is left alone.
      if (
        hasVal(fields.placeDateVal) &&
        fields.placeDateVal !== formatDate(fields.shippedDate, cfg.dateFormat)
      )
        fields.shippedDate = fields.placeDateVal;
      if (hasVal(fields.totalWords)) fields.inword = fields.totalWords;
      const res = await window.BLSheet.postRecord({
        blNo,
        fields,
        rows,
        replaceContainers: !!cfg.sheet?.replaceContainersOnSubmit,
      });
      const notes = [];
      if (!res.bl)
        notes.push(
          "B/L No. not found in the sheet – only container rows were saved.",
        );
      if (skipped > 0)
        notes.push(`${skipped} row(s) skipped: no container no.`);
      btn.textContent = "Submitted";
      if (notes.length) alert(notes.join("\n"));
      setTimeout(() => {
        btn.textContent = "Submit";
        btn.disabled = false;
      }, 1500);
    } catch (e) {
      console.error(e);
      alert("Submit failed: " + e.message);
      btn.textContent = "Submit";
      btn.disabled = false;
    }
  });

  document.getElementById("printBtn")?.addEventListener("click", () => {
    const bl = state.fields.blNo || "BL";
    const cnee = (state.fields.consignee || "")
      .split("\n")[0]
      .trim()
      .slice(0, 40);
    const prev = document.title;
    document.title = cnee ? `${bl} - ${cnee}` : bl;
    window.addEventListener("afterprint", () => (document.title = prev), {
      once: true,
    });
    window.print();
  });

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

  initHeaderDrawer();

  initSheetSearch();

  render();
})();
