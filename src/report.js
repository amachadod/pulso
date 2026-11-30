// Puts it together: files in, one analysis (with findings) and a Markdown report out.
import { analyze } from "./metrics.js";
import { findings } from "./insights.js";
import { compareWithPlan } from "./forecast.js";
import { money, num, pct, times, mdCell } from "./format.js";

export function buildReport(files, options = {}, plan = null) {
  const a = analyze(files, options);
  a.forecastComparison = compareWithPlan(a, plan);
  a.findings = findings(a);
  return a;
}

const row = (cells) => `| ${cells.join(" | ")} |`;

export function toMarkdown(a, { title = "Campaign results", ideas = [] } = {}) {
  const cur = a.options.currency, t = a.totals, m = a.options.margin != null;
  const L = [];
  L.push(`# ${mdCell(title)}`, "");
  L.push("## In numbers", "");
  L.push(row(["Spend", "Revenue", "Sales", "Cost per sale", "Return (ROAS)", m ? "ROI" : "Avg. order", "Cost per new customer"]));
  L.push(row(["---", "---", "---", "---", "---", "---", "---"]));
  L.push(row([money(t.spend, cur), money(t.revenue, cur), num(t.conversions), money(t.cpa, cur), times(t.roas), m ? pct(t.roi, 0) : money(t.aov, cur), money(t.cac, cur)]), "");

  L.push("## By channel", "");
  L.push(row(["Channel", "Spend", "Share of spend", "Revenue", "Share of revenue", "Cost per sale", "Return", "Cost per new customer"]));
  L.push(row(["---", "---", "---", "---", "---", "---", "---", "---"]));
  for (const c of a.channels) L.push(row([mdCell(c.platform), money(c.spend, cur), pct(c.spendShare, 0), money(c.revenue, cur), pct(c.revenueShare, 0), money(c.cpa, cur), times(c.roas), money(c.cac, cur)]));
  L.push("");

  L.push("## By campaign", "");
  L.push(row(["Campaign", "Channel", "Spend", "Sales", "Cost per sale", "Return", "Enough data?"]));
  L.push(row(["---", "---", "---", "---", "---", "---", "---"]));
  for (const c of a.campaigns) L.push(row([mdCell(c.name), mdCell(c.platform), money(c.spend, cur), num(c.conversions), money(c.cpa, cur), times(c.roas), c.enough ? "yes" : "not yet"]));
  L.push("");

  L.push("## What stands out", "");
  for (const f of a.findings) L.push(`- ${mdCell(f.text)}`);
  if (!a.findings.length) L.push("- Nothing unusual with this data.");
  L.push("");

  const tests = a.findings.filter((f) => f.test);
  L.push("## What to test next week", "");
  if (tests.length) for (const f of tests) L.push(`- ${mdCell(f.test)}`); else L.push("- No change suggested yet.");
  if (ideas.length) { L.push("", "### AI suggestions (not results)", ""); for (const i of ideas) L.push(`- **${mdCell(i.title)}**: ${mdCell(i.why)}`); }
  L.push("");

  L.push("## Read this before acting", "");
  L.push("- Figures come from your exports. Each platform counts its own sales, so a sale can appear in more than one channel and the totals can double count. Use your shop's own order numbers to check.");
  L.push(`- A campaign needs at least ${a.options.minClicks} clicks and ${a.options.minConversions} sales to count as "enough data". Smaller ones are shown but not ranked.`);
  if (a.options.margin != null) L.push(`- ROI uses a gross margin of ${pct(a.options.margin, 0)} that you entered (break-even return ${times(a.breakEvenRoas)}).`);
  for (const w of a.warnings) L.push(`- ${mdCell(w)}`);
  return L.join("\n") + "\n";
}
