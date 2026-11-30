// Finds the columns Pulso needs in an ad export. Export names differ by platform, account and language,
// so each field has a list of names it recognises (most specific first). If a column is not found,
// Pulso says so instead of guessing.
import { parseCsv, detectDecimal, toNumber } from "./csv.js";

export const norm = (h) => String(h || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]/g, "");

export const ALIASES = {
  campaign: ["campaignname", "campaign", "campana", "nombredelacampana", "nomedacampanha", "campanha"],
  spend: ["amountspent", "spend", "cost", "costs", "totalcost", "coste", "costo", "importegastado", "gasto", "valorgasto", "custo"],
  impressions: ["impressions", "impr", "impresiones", "impressoes"],
  clicks: ["linkclicks", "clicks", "clics", "clicsenelenlace", "cliques"],
  conversions: ["purchases", "conversions", "compras", "conversoes", "conversiones", "results", "resultados"],
  revenue: ["purchaseconversionvalue", "convvalue", "conversionvalue", "totalpurchasevalue", "purchasevalue", "revenue", "valordeconversion", "valordeconversao", "ingresos"],
  newCustomers: ["newcustomers", "nuevosclientes", "novosclientes"],
};
export const REQUIRED = ["campaign", "spend"];
export const FIELD_LABELS = { campaign: "campaign name", spend: "spend", impressions: "impressions", clicks: "clicks", conversions: "conversions (purchases)", revenue: "conversion value (revenue)", newCustomers: "new customers" };

export function findColumns(headers) {
  const normed = headers.map(norm);
  const map = {};
  for (const [field, names] of Object.entries(ALIASES)) {
    for (const name of names) {
      const i = normed.indexOf(name);
      if (i !== -1 && !Object.values(map).includes(i)) { map[field] = i; break; }
    }
  }
  return map;
}

export function guessPlatform(headers, fileName = "") {
  const n = String(fileName).toLowerCase();
  if (/meta|facebook|instagram/.test(n)) return "Meta";
  if (/google|adwords/.test(n)) return "Google";
  if (/tiktok/.test(n)) return "TikTok";
  if (/linkedin/.test(n)) return "LinkedIn";
  if (/pinterest/.test(n)) return "Pinterest";
  const h = headers.map(norm);
  if (h.includes("amountspent")) return "Meta";
  if (h.includes("convvalue") || h.includes("impr")) return "Google";
  if (h.includes("totalpurchasevalue")) return "TikTok";
  return "Other";
}

// Reads one export. Title lines above the header and "Total" rows below the data (Google adds both) are skipped.
export function readTable(text) {
  const { rows } = parseCsv(text);
  let headerIndex = -1, map = null;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    if (rows[i].filter((c) => c.trim()).length < 3) continue;
    const m = findColumns(rows[i]);
    if (REQUIRED.every((f) => m[f] !== undefined)) { headerIndex = i; map = m; break; }
  }
  if (headerIndex < 0) {
    const first = rows.find((r) => r.filter((c) => c.trim()).length >= 3) || [];
    return { ok: false, headers: first, missing: REQUIRED.map((f) => FIELD_LABELS[f]), rows: [] };
  }
  const headers = rows[headerIndex];
  const body = rows.slice(headerIndex + 1);
  const numericFields = Object.keys(map).filter((f) => f !== "campaign");
  const decimal = detectDecimal(body.flatMap((r) => numericFields.map((f) => r[map[f]] ?? "")));
  const out = [];
  for (const r of body) {
    const name = String(r[map.campaign] ?? "").trim();
    if (!name || /^(total|grand total|all campaigns|--)/i.test(name)) continue;
    const row = { campaign: name };
    for (const f of numericFields) row[f] = toNumber(r[map[f]], decimal);
    if (row.spend == null) continue;
    out.push(row);
  }
  const missingOptional = Object.keys(ALIASES).filter((f) => !REQUIRED.includes(f) && map[f] === undefined);
  return { ok: true, headers, map, decimal, missingOptional, rows: out };
}
