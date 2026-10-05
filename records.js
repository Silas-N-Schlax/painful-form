// The Office's filing cabinet: everything submitted is kept in this browser's localStorage.
const Records = (() => {
  const KEY = "oar-records";

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  }

  function save(records) {
    try {
      localStorage.setItem(KEY, JSON.stringify(records));
    } catch {
      // Storage blocked or full. The Office has misplaced your file, as is tradition.
    }
  }

  const update = (key, value) => save({ ...load(), [key]: value });

  return {
    get applicant() { return load().applicant || null; },
    set applicant(value) { update("applicant", value); },
    get application() { return load().application || null; },
    set application(value) { update("application", value); },
    get boss() { return load().boss || null; },
    set boss(value) { update("boss", value); },
    get appeal() { return load().appeal || null; },
    set appeal(value) { update("appeal", value); },
    get recordsRequest() { return load().recordsRequest || null; },
    set recordsRequest(value) { update("recordsRequest", value); },
    get addressChange() { return load().addressChange || null; },
    set addressChange(value) { update("addressChange", value); },
    clear() {
      try { localStorage.removeItem(KEY); } catch { /* nothing to shred */ }
    },
  };
})();

// Shared helpers
function numberToWords(n) {
  const ones = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const under1000 = (x) => {
    const parts = [];
    if (x >= 100) parts.push(`${ones[Math.floor(x / 100)]} hundred`);
    const r = x % 100;
    if (r >= 20) parts.push(tens[Math.floor(r / 10)] + (r % 10 ? `-${ones[r % 10]}` : ""));
    else if (r > 0 || !parts.length) parts.push(ones[r]);
    return parts.join(" and ");
  };
  if (n === 0) return "zero";
  const groups = [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"], [1, ""]];
  const out = [];
  for (const [size, name] of groups) {
    const chunk = Math.floor(n / size) % 1000;
    if (chunk) out.push(`${under1000(chunk)}${name ? ` ${name}` : ""}`);
  }
  return out.join(", ");
}

function formatFiledDate(iso) {
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
