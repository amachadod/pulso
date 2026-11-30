// Usage: node scripts/report.js meta.csv google.csv tiktok.csv [--margin 0.55] [--currency EUR] [--plan plan.json] [--title "..."] [--out report.md] [--ai]
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { buildReport, toMarkdown } from "../src/report.js";
import { suggestIdeas } from "../src/ai.js";
import { loadDotEnv, getConfig } from "../src/config.js";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i === -1 ? null : args.splice(i, 2)[1]; };
const flag = (name) => { const i = args.indexOf(`--${name}`); if (i === -1) return false; args.splice(i, 1); return true; };

const margin = opt("margin"), currency = opt("currency"), planPath = opt("plan"), title = opt("title"), out = opt("out"), useAi = flag("ai");
if (!args.length) { console.error("Give at least one CSV file. Example: node scripts/report.js meta.csv google.csv --margin 0.55"); process.exit(1); }

const files = args.map((p) => ({ name: basename(p), text: readFileSync(p, "utf8") }));
const plan = planPath ? JSON.parse(readFileSync(planPath, "utf8")) : null;
const a = buildReport(files, { margin: margin ? Number(margin) : null, ...(currency ? { currency } : {}) }, plan);

let ideas = [];
if (useAi) {
  loadDotEnv();
  const cfg = getConfig();
  try { ideas = await suggestIdeas(a, { apiKey: cfg.anthropicKey, model: cfg.model }); }
  catch (e) { console.error(`AI suggestions skipped: ${e.message}`); }
}
const md = toMarkdown(a, { title: title || "Campaign results", ideas });
if (out) { writeFileSync(out, md); console.error(`Wrote ${out}`); } else process.stdout.write(md);
