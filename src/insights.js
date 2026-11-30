// Turns the numbers into plain sentences with simple rules. Each finding names the campaign and the figures it used,
// so you can check it. Rules cannot invent a number, and they only say "worth testing", never "proven".
import { money, num, pct, times } from "./format.js";

const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function findings(a) {
  const cur = a.options.currency;
  const out = [];
  const add = (type, level, text, test) => out.push({ type, level, text, test });
  const t = a.totals;
  const floor = a.breakEvenRoas ?? 1;
  const floorWords = a.breakEvenRoas ? `its break-even return of ${times(floor)}` : "1.00x (it returned less revenue than it cost)";

  const enough = a.campaigns.filter((c) => c.enough && c.roas != null);
  if (enough.length >= 2) {
    const best = [...enough].sort((x, y) => y.roas - x.roas)[0];
    add("best", "good", `"${best.name}" (${best.platform}) is the strongest campaign with enough data: ${times(best.roas)} return on ${money(best.spend, cur)} spent.`,
      `Check whether "${best.name}" has room to grow (more audience or searches). If it does, test a modest budget increase for a week.`);
  }

  for (const c of enough) {
    if (c.roas < floor) add("below", "watch", `"${c.name}" (${c.platform}) returned ${times(c.roas)} on ${money(c.spend, cur)}, below ${floorWords}.`,
      `Change the offer, audience or creative of "${c.name}", or cut its budget, then compare after a week.`);
  }

  for (const c of a.campaigns) {
    if (c.conversions === 0 && c.spendShare >= 0.02 && (c.clicks == null || c.clicks >= a.options.minClicks)) {
      add("nosales", "watch", `"${c.name}" (${c.platform}) spent ${money(c.spend, cur)}${c.clicks != null ? ` and got ${num(c.clicks)} clicks` : ""} but recorded no sales.`,
        `Check the tracking for "${c.name}" first (a missing purchase tag looks like zero sales), then fix or pause it.`);
    }
  }

  for (const c of a.campaigns) {
    if (!c.enough && c.roas != null && t.roas != null && c.roas >= t.roas * 1.5 && c.conversions > 0) {
      add("smallsample", "info", `"${c.name}" (${c.platform}) looks good (${times(c.roas)}) but has only ${num(c.conversions)} sale${c.conversions === 1 ? "" : "s"} and ${num(c.clicks)} clicks. That is too little data to act on.`,
        `Let "${c.name}" run longer before changing anything.`);
    }
  }

  const shown = a.channels.filter((c) => c.revenueShare != null && c.spendShare != null);
  if (shown.length >= 2) {
    for (const c of shown) {
      const gap = c.revenueShare - c.spendShare;
      if (gap <= -0.15) add("overspent", "watch", `${c.platform} took ${pct(c.spendShare, 0)} of the spend and brought ${pct(c.revenueShare, 0)} of the revenue.`,
        `Try moving a small part of the ${c.platform} budget to a channel with a better return, and compare.`);
      else if (gap >= 0.15) add("underspent", "good", `${c.platform} brought ${pct(c.revenueShare, 0)} of the revenue from ${pct(c.spendShare, 0)} of the spend.`,
        `Test a higher ${c.platform} budget and watch whether the return stays similar.`);
    }
  }

  const hist = a.campaigns.filter((c) => c.enough && c.ctr != null && c.cvr != null);
  if (hist.length >= 3) {
    const mc = median(hist.map((c) => c.ctr)), mv = median(hist.map((c) => c.cvr));
    for (const c of hist) {
      if (c.ctr > mc * 1.3 && c.cvr < mv * 0.6) add("clicksnobuyers", "watch", `"${c.name}" (${c.platform}) gets plenty of clicks (${pct(c.ctr, 2)} click rate) but few buyers (${pct(c.cvr, 2)} of clicks).`,
        `Look at the landing page, price and offer for "${c.name}": the ad works, the step after it does not.`);
    }
  }

  if (t.cac != null) add("cac", "info", `You paid ${money(t.cac, cur)} on average to win one new customer (${money(t.spend, cur)} for ${num(t.newCustomers)} new customers).`);
  else for (const c of a.channels) if (c.cac != null) add("cac", "info", `${c.platform}: you paid ${money(c.cac, cur)} on average to win one new customer (${money(c.spend, cur)} for ${num(c.newCustomers)} new customers). Other channels do not report new customers.`);
  if (a.options.margin != null && t.roi != null) add("roi", t.roi >= 0 ? "good" : "watch", `With a ${pct(a.options.margin, 0)} margin, ad spend ${t.roi >= 0 ? "earned" : "lost"} ${pct(Math.abs(t.roi), 0)} of what it cost.`);

  for (const f of a.forecastComparison || []) add("forecast", Math.abs(f.cpaDiff ?? 0) > 0.25 || Math.abs(f.roasDiff ?? 0) > 0.25 ? "watch" : "info", f.text);
  return out;
}
