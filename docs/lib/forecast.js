// Compares real results with a plan. The plan can come from Plano or from a spreadsheet:
// { "Meta": { "cpa": 12, "roas": 3.2 }, "Google": { "cpa": 9 } }.
import { money, times, pct } from "./format.js";

export function compareWithPlan(analysis, plan) {
  const out = [];
  if (!plan || typeof plan !== "object") return out;
  const cur = analysis.options.currency;
  for (const ch of analysis.channels) {
    const p = plan[ch.platform];
    if (!p || typeof p !== "object") continue;
    const cpaDiff = ch.cpa != null && p.cpa > 0 ? ch.cpa / p.cpa - 1 : null;
    const roasDiff = ch.roas != null && p.roas > 0 ? ch.roas / p.roas - 1 : null;
    const bits = [];
    if (cpaDiff != null) bits.push(`cost per sale ${money(ch.cpa, cur)} against ${money(p.cpa, cur)} planned (${cpaDiff >= 0 ? "+" : ""}${pct(cpaDiff, 0)})`);
    if (roasDiff != null) bits.push(`return ${times(ch.roas)} against ${times(p.roas)} planned (${roasDiff >= 0 ? "+" : ""}${pct(roasDiff, 0)})`);
    if (bits.length) out.push({ platform: ch.platform, cpaDiff, roasDiff, text: `${ch.platform} against the plan: ${bits.join("; ")}.` });
  }
  return out;
}
