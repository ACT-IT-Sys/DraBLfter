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

  return {
    escape,
    nextRowNumber,
  };
})();
