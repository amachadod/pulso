// The maths. Every number in a Pulso report comes from here and from your files, never from an AI model.
import { readTable, guessPlatform, FIELD_LABELS } from "./columns.js";

const FIELDS = ["spend", "impressions", "clicks", "conversions", "revenue", "newCustomers"];
const div = (a, b) => (a == null || b == null || !(b > 0) ? null : a / b);

export const DEFAULTS = { margin: null, minClicks: 100, minConversions: 10, currency: "EUR" };

// Totals in, rates out. Missing columns stay null, so the report says "n/a" instead of showing a wrong 0.
export function derive(t, { margin = null } = {}) {
  const r = { ...t };
  r.ctr = div(t.clicks, t.impressions);
  r.cpc = div(t.spend, t.clicks);
  r.cpm = t.impressions > 0 ? (t.spend / t.impressions) * 1000 : null;
  r.cvr = div(t.conversions, t.clicks);
  r.cpa = div(t.spend, t.conversions);
  r.roas = div(t.revenue, t.spend);
  r.aov = div(t.revenue, t.conversions);
  r.cac = div(t.spend, t.newCustomers);
  r.roi = margin != null && t.revenue != null && t.spend > 0 ? (t.revenue * margin - t.spend) / t.spend : null;
  return r;
}

// A field that is missing from a whole export (no such column) makes the total "n/a" instead of a wrong smaller number.
// An empty cell inside an existing column counts as 0 (Google writes "--" for zero).
const sumRows = (rows, nullIsMissing = false) => {
  const t = {};
  for (const f of FIELDS) {
    const present = (r) => (nullIsMissing ? r[f] != null : r[f] !== undefined);
    t[f] = f === "spend" || (rows.length && rows.every(present)) ? rows.reduce((s, r) => s + (r[f] || 0), 0) : null;
  }
  return t;
};

// files: [{ name, text, platform? }]. Returns campaigns, channels, totals and plain warnings.
export function analyze(files, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const warnings = [];
  if (o.margin != null && !(o.margin > 0 && o.margin <= 1)) { warnings.push("Margin must be between 0 and 1 (for example 0.55 for 55%). ROI was left out."); o.margin = null; }

  const byKey = new Map();
  const channelsWithoutField = {};
  for (const file of files) {
    const table = readTable(file.text);
    if (!table.ok) {
      warnings.push(`${file.name}: could not find the ${table.missing.join(" and ")} column. Columns seen: ${table.headers.filter(Boolean).slice(0, 12).join(", ") || "none"}.`);
      continue;
    }
    const platform = file.platform || guessPlatform(table.headers, file.name);
    channelsWithoutField[platform] = new Set([...(channelsWithoutField[platform] || []), ...table.missingOptional]);
    for (const row of table.rows) {
      const key = `${platform}\u0000${row.campaign}`;
      const e = byKey.get(key) || { platform, name: row.campaign, rows: [] };
      e.rows.push(row);
      byKey.set(key, e);
    }
  }
  for (const [platform, missing] of Object.entries(channelsWithoutField)) {
    for (const f of ["conversions", "revenue"]) if (missing.has(f)) warnings.push(`${platform}: no ${FIELD_LABELS[f]} column found, so the numbers that need it show n/a.`);
  }

  const campaigns = [...byKey.values()].map((e) => {
    const t = sumRows(e.rows);
    const d = derive(t, o);
    const enoughClicks = t.clicks == null || t.clicks >= o.minClicks;
    const enoughSales = t.conversions == null || t.conversions >= o.minConversions;
    return { platform: e.platform, name: e.name, ...d, enough: enoughClicks && enoughSales };
  }).sort((a, b) => b.spend - a.spend);

  const channels = [...new Set(campaigns.map((c) => c.platform))].map((platform) => {
    const list = campaigns.filter((c) => c.platform === platform);
    return { platform, campaigns: list.length, ...derive(sumRows(list, true), o) };
  }).sort((a, b) => b.spend - a.spend);

  const totals = derive(sumRows(campaigns, true), o);
  for (const c of channels) { c.spendShare = div(c.spend, totals.spend); c.revenueShare = div(c.revenue, totals.revenue); }
  for (const c of campaigns) c.spendShare = div(c.spend, totals.spend);

  return { options: o, totals, channels, campaigns, warnings, breakEvenRoas: o.margin ? 1 / o.margin : null };
}
