// bl.config.js – content/behaviour. Geometry lives in bl.renderer.js (GRID, in SVG units).

window.BLConfig = {
  company: "PT. ACT GLOBAL FREIGHT SERVICES",

  address: "Jl. Perak Timur No. 248, Surabaya, Indonesia",

  phone: "+6231 328 1530 (Hunting)",

  fax: "+6231 328 4364, 329 2490",

  email: "info@actglobal-freight.com",

  website: "www.actglobal-freight.com",

  themes: {
    dark: {
      label: "Dark",
      svg: "assets/border-dark.svg",
      ink: "#1d4f9f",
      input: "#000",
      co: "#1d4f9f",
      detail: "#1d4f9f",
    },
    light: {
      label: "Light",
      svg: "assets/border-light.svg",
      ink: "#333",
      input: "#111",
      co: "#333",
      detail: "#555",
    },
  },
  defaultTheme: "dark",

  autoTotalWords: true,

  borderSvg: "assets/border-dark.svg", // 595x842 viewBox; every box is placed from its coordinates

  logoVariant: "L1",

  logos: { L1: "assets/logo-L1.png", L2: "assets/logo-L2.png" },

  showSurrendered: false,

  surrenderedStamp: "assets/surrendered.png",

  surrendered: {
    defaultWidthMm: 48,
    defaultX: 150,
    defaultY: 175,
    minWidthMm: 18,
    maxWidthMm: 90,
    style: {
      rotate: [-3, 3],
      opacity: [0.78, 0.92],
      blend: "multiply",
    },
  },

  copyMode: "COPY", // "COPY" | "ORIGINAL"

  // Google Sheet (publish to web → CSV, or use full export URL)

  sheet: {
    // Paste the published CSV URL or the Sheet ID (we'll build the export URL)
    csvUrl:
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vQLXpstyYDDKLlXActF7SqNaU8YM9IngpMWcGQO-XfRB1edvPh-RYWCbXA2IgkBh_5UAcP0s6rCdHF8/pub?gid=2122069528&single=true&output=csv",
    sheetId: "",
    tabGid: "0",
    // Apps Script web app URL for write-back (doPost). Leave empty to disable Submit.
    webAppUrl:
      "https://script.google.com/macros/s/AKfycbxq8vhQlZDP1ON2aS2j2t0GkCCZnC85bxBAcuIPUf2qvj-5SIe0hkvYRLbF7hcMAwF1ng/exec",

    // Shared secret for write-back. Set the same value as Script property TOKEN in Apps Script.
    token: "",
    // true → containers of the B/L that were deleted in the form are also deleted in the sheet on Submit.
    replaceContainersOnSubmit: false,

    indexed: ["blNo", "consignee"], // columns to search and display in dropdown

    searchDropdownLimit: 12, // max rows displayed in search dropdown

    showRecentOnFocus: true, // show top rows when focusing an empty search box

    headerMap: {
      "B/L No.": "blNo",

      CNEE: "consignee",

      Shipper: "shipper",

      "Notify party": "notify",

      Vessel: "vessel",

      Voyage: "voyage",

      "Port of Loading": "portLoading",

      "Place of receipt": "placeOfReceipt",

      "Port of discharge": "portDischarge",

      "Place of delivery": "placeDelivery",

      "Original Bs/L": "noOriginals",

      "FOR DELIVERY APPLY TO": "deliveryApply",
      DATE: "shippedDate",
    },
    // Second sheet for container rows
    containersCsvUrl:
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vQLXpstyYDDKLlXActF7SqNaU8YM9IngpMWcGQO-XfRB1edvPh-RYWCbXA2IgkBh_5UAcP0s6rCdHF8/pub?gid=604636301&single=true&output=csv",
    containersTabGid: "",
    containerMap: {
      BL: "blNo",
      Container: "containerNo",
      Quantity: "quantity",
      Description: "description",
      Weight: "grossWeight",
      NWeight: "nWeight",
      Measurement: "measurement",
      MERGE: "merge",
    },
  },

  numberWords: [
    "",

    "ONE",

    "TWO",

    "THREE",

    "FOUR",

    "FIVE",

    "SIX",

    "SEVEN",

    "EIGHT",

    "NINE",

    "TEN",

    "ELEVEN",

    "TWELVE",

    "THIRTEEN",

    "FOURTEEN",

    "FIFTEEN",

    "SIXTEEN",

    "SEVENTEEN",

    "EIGHTEEN",

    "NINETEEN",

    "TWENTY",
  ],

  totalWordsPattern: "{word} ( {n} ) CONTAINER ONLY",

  totalWordsPatternPlural: "{word} ( {n} ) CONTAINERS ONLY",

  // Fallback pairs: if A is blank and B has value → copy B to A (and vice versa)

  fallbacks: [
    ["placeOfReceipt", "portLoading"],

    ["portDischarge", "placeDelivery"],
  ],

  units: {
    grossWeight: "KGS",

    measurement: "M³",
  },

  nWeightLabel: "N.W. :",

  shippedOnBoard: "SHIPPED ON BOARD",

  placeOfIssueCity: "Surabaya",

  signatory: "PT. ACT GLOBAL FREIGHT SERVICES",

  dateFormat: "MMMM DD, YYYY",

  title:
    "BILL OF LADING FOR COMBINED TRANSPORT SHIPMENT OR PORT TO PORT SHIPMENT",

  verticalNote:
    "Particular declared by Shipper weight and measurement of container not to be Included.",

  defaults: { noOfOriginals: "", placeOfIssue: "" },

  labels: {
    shipper: "Shipper",

    consignee: "Consignee",

    notify: "Notify party",

    blNo: "B / L No.",

    preCarriage: "Pre-carriage by",

    placeOfReceipt: "Place of receipt",

    vessel: "Vessel",

    voyage: "Voyage",

    portLoading: "Port of Loading",

    portDischarge: "Port of discharge",

    placeDelivery: "Place of delivery",

    noOriginals: "No. of original Bs/L",

    deliveryApply: "FOR DELIVERY APPLY TO:",

    containerNo: "Container No. Mark and Number",

    quantity: "Quantity and kind of package",

    description: "Description of goods",

    grossWeight: "Gross weight Kg",

    measurement: "Measurement",

    totalWords: "Total No. of Container of Packages - (in words)",

    freight: "Freight and Charges",

    placeDate: "Place and date of issue",
  },

  legal: `In accepting this Bill of Lading, the shipper, owner, and consignee of the goods, together with the holder of the Bill of Lading, hereby acknowledge and agree to be fully bound by all terms, exceptions, and conditions contained herein, whether written, stamped, or printed, as if each had been duly signed by the respective parties. This agreement shall prevail over any conflicting local customs or privileges and confirms that this Bill of Lading supersedes all prior agreements relating to the shipment of the goods.

  IN WITNESS WHEREOF, the master or agent of the said ship has signed the number of Bill(s) of Lading stated above, all of this tenor and date, one of which being accomplished, the others to stand void`,
};
