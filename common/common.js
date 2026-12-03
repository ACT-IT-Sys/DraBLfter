// common.js – shared helpers for Bill of Lading

window.BL = window.BL || {};

window.BL.helpers = (() => {
  const HTML_ENTITIES = Object.freeze({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  });

  const ENTITY_PATTERN = new RegExp(
    `[${Object.keys(HTML_ENTITIES).join("")}]`,
    "g",
  );

  function escape(text) {
    return String(text ?? "").replace(
      ENTITY_PATTERN,
      (char) => HTML_ENTITIES[char],
    );
  }

  // Placeholder for row numbering that continues across pages
  function nextRowNumber(start = 1) {
    let n = start;
    return () => n++;
  }

  function formatDate(raw, fmt) {
    if (!raw) return "";
    const m = String(raw).match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (!m) return raw;
    const [, mo, da, yr] = m;
    const year = yr.length === 2 ? 2000 + +yr : +yr;
    const d = new Date(year, +mo - 1, +da);
    if (isNaN(d)) return raw;
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    const map = {
      MMMM: months[d.getMonth()],
      MMM: months[d.getMonth()].slice(0, 3),
      MM: String(d.getMonth() + 1).padStart(2, "0"),
      M: String(d.getMonth() + 1),
      DD: String(d.getDate()).padStart(2, "0"),
      D: String(d.getDate()),
      YYYY: String(d.getFullYear()),
      YY: String(d.getFullYear()).slice(-2),
    };
    return (fmt || "MMMM DD, YYYY").replace(
      /MMMM|MMM|MM|M|DD|D|YYYY|YY/g,
      (t) => map[t] || t,
    );
  }

  return {
    escape,
    nextRowNumber,
    formatDate,
  };
})();
