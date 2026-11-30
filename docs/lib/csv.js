// Small CSV reader with no dependencies. Plain ES module, so the same code runs in Node and in the demo page.
// Handles quotes, a BOM, comma / semicolon / tab separators, and both number styles (1,234.56 and 1.234,56).

// Looks at the first lines (title lines above the header have no separators) and picks the separator used most in any of them.
export function detectDelimiter(text) {
  const lines = String(text).replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).slice(0, 15);
  let best = ",", bestCount = -1;
  for (const d of [",", ";", "\t"]) {
    let most = 0;
    for (const line of lines) {
      let n = 0, inQuotes = false;
      for (const ch of line) {
        if (ch === '"') inQuotes = !inQuotes;
        else if (ch === d && !inQuotes) n++;
      }
      most = Math.max(most, n);
    }
    if (most > bestCount) { best = d; bestCount = most; }
  }
  return best;
}

// Returns every row as an array of strings. Blank lines are skipped.
export function parseCsv(text) {
  const src = String(text || "").replace(/^﻿/, "");
  const delimiter = detectDelimiter(src);
  const rows = [];
  let row = [], cell = "", inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return { rows, delimiter };
}

// Looks at the numeric-looking cells of a file and decides whether "," or "." is the decimal mark.
export function detectDecimal(cells) {
  let comma = 0, dot = 0;
  for (const c of cells) {
    const s = String(c).trim();
    if (/^[^\d-]*-?(\d{1,3}(\.\d{3})+|\d+),\d{1,2}\D*$/.test(s)) comma++;
    else if (/^[^\d-]*-?(\d{1,3}(,\d{3})+|\d+)\.\d{1,2}\D*$/.test(s)) dot++;
  }
  return comma > dot ? "," : ".";
}

// "€1.234,56", "1,234.56", "12%", "--" and "" all work. Anything that is not a number becomes null.
export function toNumber(value, decimal = ".") {
  const s = String(value ?? "").trim();
  if (!s || /^(--|-|n\/a|null|undefined)$/i.test(s)) return null;
  let t = s.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(t)) return null;
  t = decimal === "," ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
