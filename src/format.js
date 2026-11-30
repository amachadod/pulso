// Number formatting shared by the report and the demo page.
export const money = (n, cur = "EUR") => n == null ? "n/a" : new Intl.NumberFormat("en-GB", { style: "currency", currency: cur, maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 2 }).format(n);
export const num = (n) => n == null ? "n/a" : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n);
export const pct = (n, d = 1) => n == null ? "n/a" : `${(n * 100).toFixed(d)}%`;
export const times = (n) => n == null ? "n/a" : `${n.toFixed(2)}x`;
// Keeps campaign names from breaking a Markdown table.
export const mdCell = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").replace(/\|/g, "\\|").replace(/`/g, "'").trim();
