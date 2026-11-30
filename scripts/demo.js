// Runs the real report on the fictional Kettle & Co exports. No accounts or keys needed.
import { readFileSync } from "node:fs";
import { buildReport, toMarkdown } from "../src/report.js";

const read = (n) => ({ name: n, text: readFileSync(new URL(`../examples/${n}`, import.meta.url), "utf8") });
const files = ["kettle-meta-ads.csv", "kettle-google-ads.csv", "kettle-tiktok-ads.csv"].map(read);
const plan = JSON.parse(readFileSync(new URL("../examples/plan.json", import.meta.url), "utf8"));
process.stdout.write(toMarkdown(buildReport(files, { margin: 0.55 }, plan), { title: "Kettle & Co (fictional): October results" }));
