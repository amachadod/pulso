# Pulso

**Your ad exports, read for you: cost per sale, return, what stands out, and what to test next week.**

Pulso takes the CSV exports from Meta, Google or TikTok ads, works out the numbers, and writes a short plain-language report. Every figure comes from your files. The sentences come from simple rules that name the campaign and the figures they used, so you can check each one.

**Who it's for:** marketers and account managers who report on paid media every week and want the first reading done before they start.

👉 **[Live demo](https://amachadod.github.io/pulso/)**: read a fictional month for a tea brand, or drop in your own CSVs. It runs in your browser and nothing is uploaded.

*Portfolio project by Alberto Machado Domínguez. The brand, campaigns and numbers in the demo are fictional ("Kettle & Co" is made up).*

**Status:** built and tested on the fictional example files and on small hand-made edge cases. It has **not** been run on real exports from a live ad account yet. Export column names vary between accounts and languages, so if a column is not recognised Pulso says which one and shows what it saw.

---

## How it works

```
  EXPORT            READ                      FIND                      TEST
 ┌────────┐   ┌────────────────────┐   ┌──────────────────────┐   ┌──────────────────┐
 │ one CSV│──▶│ match columns by   │──▶│ winners, leaks, no   │──▶│ one thing to try │
 │ per    │   │ name, add up rows, │   │ sales, too little    │   │ per finding,     │
 │ platform│  │ work out the rates │   │ data, plan vs result │   │ as a Markdown    │
 └────────┘   └────────────────────┘   └──────────────────────┘   │ report           │
                                                                    └──────────────────┘
```

1. **Export** one CSV per platform from your ad account.
2. **Read.** Columns are matched by name in English, Spanish or Portuguese (`Amount spent`, `Importe gastado`, `Cost`, `Conv. value`…). Title lines above the header and "Total" rows below the data (Google adds both) are skipped. Both number styles work (`1,234.56` and `1.234,56`). Rows of the same campaign are added together.
3. **Find.** Rules look for the strongest campaign with enough data, campaigns below break-even, spend with no sales, campaigns that look great on too little data, channels that take much more spend than revenue, ad clicks that do not turn into buyers, and gaps against a plan.
4. **Test.** Each finding comes with one thing to try next week, phrased as a test ("worth testing"), not as proof.

## What the report looks like

Real output on the fictional files (`npm run demo`):

```
## What stands out
- "Search - Brand" (Google) is the strongest campaign with enough data: 6.09x return on €640 spent.
- "Matcha Launch - Video" (Meta) returned 1.28x on €1,600, below its break-even return of 1.82x.
- "Black Friday Teaser" (Meta) spent €700 and got 1,200 clicks but recorded no sales.
```

## The numbers

| Number | How it is worked out |
|---|---|
| Cost per sale (CPA) | spend ÷ sales |
| Return (ROAS) | revenue ÷ spend |
| Average order (AOV) | revenue ÷ sales |
| Cost per new customer (CAC) | spend ÷ new customers (only if the export has that column) |
| ROI | (revenue × gross margin − spend) ÷ spend. Needs the margin you enter |
| Break-even return | 1 ÷ gross margin |
| Click rate, cost per click, cost per 1,000 views, sales per click | the usual definitions |

## Design decisions

- **Enough data first.** A campaign needs 100 clicks and 10 sales before it is ranked. Smaller ones are shown as "not yet", so a lucky 6.5x on 6 sales never becomes the headline.
- **Missing is not zero.** If an export has no revenue column, the return shows `n/a` and a warning says why. A column that exists in one platform's file but not another's never produces a smaller, wrong total.
- **No sales means check tracking first.** A missing purchase tag looks exactly like zero sales.
- **Double counting is stated every time.** Meta and Google can each claim the same sale, so totals can overlap. Every report says so.
- **Text from your files is data.** Campaign names are escaped in tables and never treated as instructions. One example name is an instruction aimed at an AI; it is just another campaign and is flagged for too little data.
- **AI is optional and boxed in.** The report works without any key. With `--ai`, Claude only sees the finished figures and suggests up to five things to test. Its output is checked and shortened, appears under "AI suggestions (not results)", and cannot change a number.

## Try it without any accounts

Needs Node.js 20 or newer. No packages to install.

```bash
git clone https://github.com/amachadod/pulso
cd pulso
npm test          # 26 tests
npm run demo      # a report on the fictional files
```

Your own files:

```bash
node scripts/report.js meta.csv google.csv tiktok.csv --margin 0.55 --plan plan.json --out report.md
```

- `--margin 0.55` is your gross margin (55%). Without it, ROI is left out.
- `--plan plan.json` compares results with a plan, for example from [Plano](https://github.com/amachadod/plano): `{ "Meta": { "cpa": 18, "roas": 3.4 } }`.
- `--currency USD` changes the currency symbol (default EUR). Pulso does not convert currencies.
- `--ai` adds Claude's suggestions. Put `ANTHROPIC_API_KEY` in a `.env` file (see `.env.example`). Not tested against the live API yet; the tests use a fake response.

## Project structure

```
src/        csv.js (reader), columns.js (column names), metrics.js (the maths), insights.js (the rules),
            forecast.js (plan vs result), report.js (Markdown), ai.js (optional), format.js
scripts/    report.js (command line), demo.js, build-demo.js
examples/   three fictional exports (Meta, Google, TikTok) and a plan
docs/       the demo page; docs/lib is a copy of src made by npm run build:demo
test/       26 tests
```

## Limitations

- Not yet run on real exports. The recognised column names are common ones, not a complete list.
- Platform numbers use each platform's own attribution, so they will not match your shop exactly.
- Currencies are not converted. Put one currency per run.
- The rules are simple on purpose. They say where to look, not what is true.

## Part of a set

Plan the budget with [Plano](https://github.com/amachadod/plano), research competitors with [AdsDetective](https://github.com/amachadod/adsdetective), publish with [Signalpost](https://github.com/amachadod/signalpost), then read the results with Pulso. [AI Front Desk](https://github.com/amachadod/ai-front-desk) ties the set together.

## Tech

Plain JavaScript (ES modules), Node.js 20+, `node:test`, no dependencies. Claude API for the optional suggestions.

## Contact

[albertomachdom@gmail.com](mailto:albertomachdom@gmail.com) · [LinkedIn](https://www.linkedin.com/in/alberto-machado-dom%C3%ADnguez-708290251/)

## Licence

MIT. Meta, Google and TikTok are trademarks of their owners; Pulso is not affiliated with them.
