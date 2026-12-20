# Visualization Options for Huishoudboekje

## React libraries supporting Sankey/flow diagrams: D3, Recharts, Nivo, Victory, Visx — which is easiest?

### Takeaway
Recharts has a built-in `<Sankey>` component that is the easiest drop-in for a project already using React, while @nivo/sankey offers richer styling defaults; both are free and open-source. D3 with d3-sankey offers maximum control at the cost of significant custom code.

### Cited Findings
- **Recharts** ships a `<Sankey>` component out of the box; it accepts `data = { nodes: [{name}], links: [{source (index), target (index), value}] }` and renders via `<ResponsiveContainer>` for responsive layouts. Wrapping with `<Tooltip>` requires a single extra child element. — [Recharts Sankey API](https://recharts.github.io/api/Sankey)
- Recharts Sankey example: `links: [{ source: 0, target: 1, value: 3728.3 }]` — sources reference nodes by **array index**. — [Recharts Sankey API](https://recharts.github.io/api/Sankey)
- Recharts learning curve is rated **Low** (easiest to pick up among the major libraries). — [PkgPulse 2026 comparison](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026)
- **@nivo/sankey** is a standalone package in the Nivo ecosystem. It takes `data = { nodes: [{id}], links: [{source (id string), target (id string), value}] }` — sources reference nodes by **string ID** rather than index. — [npm: @nivo/sankey via npmjs.com](https://npmjs.com/package/@nivo/sankey); [MUI Sankey docs](https://mui.com/x/react-charts/sankey/) (confirms string-ID pattern)
- Nivo has **Medium** learning curve: "Config-heavy — more props than Recharts." — [PkgPulse 2026](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026)
- **@visx/sankey** "largely mirrors d3-sankey" — it is a low-level primitive that wraps D3's Sankey layout but leaves rendering to the developer. String-id references. — [npm: @visx/sankey](https://npmjs.com/package/@visx/sankey)
- Visx has a **High** learning curve; teams unfamiliar with D3 reportedly need "two to three times as long" to build a first chart compared with Recharts. — [PkgPulse 2026](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026)
- **MUI Charts `<SankeyChart>`** has a clean API (string IDs, infers nodes from links if omitted), but it is a **paid Pro feature** imported from `@mui/x-charts-pro/SankeyChart`. — [MUI x-charts Sankey docs](https://mui.com/x/react-charts/sankey/)
- **D3 + d3-sankey** approach: "D3 computes layout positions; React renders them." Data model identical to Recharts (nodes + index-based links). Requires installing `d3-sankey` and writing custom SVG `<rect>` and `<path>` elements. — [React Graph Gallery – Sankey](https://www.react-graph-gallery.com/sankey-diagram)
- **Victory** does **not** include a Sankey chart type. — [PkgPulse 2026](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026)
- Commercial alternatives with Sankey: KendoReact (auto-layout, export), Syncfusion React Sankey, DevExtreme, ApexSankey — all commercial or require licensing. — [Telerik KendoReact Sankey](https://www.telerik.com/kendo-react-ui/components/charts/sankey); [Syncfusion Sankey blog](https://www.syncfusion.com/blogs/post/view-energy-flow-react-sankey-diagram)

### Inferences
- For a lightweight GitHub Pages SPA with no TypeScript and inline CSS, **Recharts is the best starting point**: if the app already pulls in Recharts for bar/line charts, the Sankey is a free addition with zero extra dependencies. If Recharts is not yet in the project, **@nivo/sankey** (install only that package) is a close second with better visual defaults.
- Avoid MUI Charts Pro (requires paid license) and visx (too low-level for this use case).
- The D3/d3-sankey approach is worth considering only if you need maximum CSS control or want to avoid all third-party chart packages.

### Gaps
- Recharts' Sankey is not explicitly marked "stable" in the docs — its production-readiness relative to its line/bar charts is unclear; check GitHub issues before committing.
- No download-count or maintenance-activity data was found for `@nivo/sankey` vs Recharts Sankey specifically.

---

## What does a "cash flow" visualization look like in practice for a household budget?

### Takeaway
The canonical household cash flow Sankey shows a single "Income" source node splitting into spending-category destination nodes, with an optional "Savings" leaf node capturing the residual; the width of each flow band represents the euro amount.

### Cited Findings
- **Monarch Money** has a Sankey under Reports → Cash Flow. The diagram shows "where your money comes from and where it goes each month." You can group by Category, Category Group, or both; set timeframes from daily to yearly; and share the view with a family member or financial planner. The page has a privacy mode that hides dollar amounts. — [Monarch Money blog](https://www.monarch.com/blog/visualize-your-cash-flow-like-never-before); [Monarch help: Cash Flow](https://help.monarch.com/hc/en-us/articles/20504904768020-Cash-Flow)
- Monarch's cash-flow page also shows income, expenses, and savings rate as summary numbers alongside the Sankey. A bug fix confirmed that a negative savings rate would display as 0% — implying the diagram calculates and shows a savings rate. — [Monarch Money blog](https://www.monarch.com/blog/visualize-your-cash-flow-like-never-before)
- Monarch's Sankey is listed as "web only" in its help center, though a separate mobile features page also mentions it; this conflict was not resolved from search results alone. — [Monarch help: Using Reports](https://help.monarch.com/hc/en-us/articles/21846787088916-Using-Reports)
- **Actual Budget** (open-source) has two Sankey views: (1) *Spent* — flows from payees/income sources through accounts into category groups/categories; (2) *Budgeted* — flows from income categories into how money is allocated. Width = amount. Items below a threshold merge into "Other." — [Actual Budget Sankey docs](https://actualbudget.org/docs/reports/sankey-report)
- The standard conceptual flow for a household budget Sankey is: **Total Income → Category Group (Housing, Food, Transport, Leisure, …) → Savings (residual)**. — [Actual Budget Sankey](https://actualbudget.org/docs/reports/sankey-report); [Monarch help](https://help.monarch.com/hc/en-us/articles/20504904768020-Cash-Flow)
- For Huishoudboekje specifically, its existing data model maps well: `data.inkomen` (Dirk + Shelley salaries) → `data.groups` (4 expense categories) → `data.spaar` (savings pots). The Sankey nodes would be: 1 income node, N category nodes, M savings nodes; links from income to each category and from income to each savings pot.

### Inferences
- A simple three-layer Sankey (Income → Categories → Savings) is the minimum viable cash flow visualization for Huishoudboekje.
- Because Actual Budget's Sankey is open-source, its data-shaping logic (grouping small items into "Other") is worth studying as a reference implementation.

### Gaps
- **Dumpling Money** was not found in any search results. No information about its "Cash Flow streams" feature could be sourced. This is either a very new or niche product.
- Monarch's exact visual design (colors, hover behavior, mobile layout) is behind a login; no screenshots were accessible.

---

## How to build a net worth over time line chart (assets minus liabilities)?

### Takeaway
A Recharts `<AreaChart>` with `type="monotone"` is the standard approach: one data point per month with a computed `netWorth` value (assets − liabilities), optionally with a stacked area showing assets and liabilities separately.

### Cited Findings
- Recharts `<AreaChart>` description: "Visualize cumulative data or ranges with filled areas." Net worth is a running balance, making AreaChart the natural fit. — [DEV Community Recharts guide 2026](https://dev.to/stacknotice/recharts-react-data-visualization-complete-guide-2026-24ln)
- Setting `type="monotone"` on `<Area>` smooths the line from point to point. — [GeeksforGeeks stacked area chart](https://www.geeksforgeeks.org/?p=651315)
- For stacked assets vs liabilities: add `stackId="1"` to multiple `<Area>` components. — [GeeksforGeeks](https://www.geeksforgeeks.org/?p=651315)
- Practical data shape for a running-total (DCA-style) chart: one object per time interval with a computed cumulative value. For net worth: `[{ date: "2024-01", assets: 50000, liabilities: 20000, netWorth: 30000 }, ...]` — [DEV Community DCA chart with Recharts](https://dev.to/codypearce/how-to-build-a-bitcoin-dca-chart-with-react-and-recharts-5554)
- Responsive sizing uses `<ResponsiveContainer width="100%" height={300}>` as the outer wrapper. — [DEV Community Recharts guide 2026](https://dev.to/stacknotice/recharts-react-data-visualization-complete-guide-2026-24ln)

### Inferences
- Huishoudboekje's existing `data.months[YYYY-MM]` keyed structure needs a simple derivation step: for each saved month, compute `netWorth = sum(spaar pots) - totalLiabilities`. Since the app tracks savings pots (`data.spaar`) and spending but not liabilities, net worth here is essentially cumulative savings growth over time.
- An area chart fills the region under the curve, visually communicating growth better than a bare line chart for a household savings tracker.

### Gaps
- The app currently has no explicit "liabilities" field in its data model; a true net worth chart would require either adding one or framing the chart as "cumulative savings balance over time" instead.

---

## Best React chart libraries for a mobile-first, lightweight app (bundle size matters)

### Takeaway
For a mobile-first GitHub Pages SPA, install only the specific @nivo or @visx sub-packages you need (smallest per-chart cost), or use Recharts if you need multiple chart types with one import (larger but more batteries-included).

### Cited Findings
- **Bundle sizes (gzipped, single line chart, React excluded):** react-chartjs-2+Chart.js 55 kB, visx 62 kB, Victory 84 kB, Nivo 109 kB, Recharts 119 kB. — [Querio comparison via best-of-web.builder.io/library/plouc/nivo](https://best-of-web.builder.io/library/plouc/nivo)
- **Full-package gzipped sizes:** Recharts full package ~136 kB gzipped / ~515 kB minified (v3.8.1+). — [chartts.pages.dev best React chart libraries 2026](https://chartts.pages.dev/blog/best-react-chart-libraries-2026)
- **@nivo/core** alone is ~40 kB; total Nivo suite is ~186 kB. Because Nivo is split into per-chart packages, installing only `@nivo/sankey` + `@nivo/line` keeps the total well below 186 kB. — [PkgPulse 2026](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026)
- Multiple sources note conflicting bundle-size figures due to different methodologies (gzipped vs minified, per-chart vs full package). Recommend measuring your specific build with `bundlephobia.com` or the Vite bundle analyzer. — [PkgPulse 2026](https://www.pkgpulse.com/guides/recharts-vs-chartjs-vs-nivo-vs-visx-react-charting-2026); [Querio](https://querio.ai/articles/top-react-chart-libraries-data-visualization)
- Recharts includes `<ResponsiveContainer>` for fluid/mobile layouts out of the box. — [Recharts API](https://recharts.github.io/api/Sankey)
- Visx is "the lightest of the four" (Recharts, nivo, visx, victory) but "needs more manual composition." — [Querio via best-of-web.builder.io](https://best-of-web.builder.io/library/plouc/nivo)

### Inferences
- For Huishoudboekje's use case (3–4 chart types: Sankey, area/line, bar, progress), Recharts is likely the pragmatic single-library choice: one dependency, ~136 kB gzipped, covers all needed chart types including Sankey.
- If the Sankey alone is needed and Recharts is not already a dependency, `d3-sankey` (the core algorithm) is tiny and can be paired with React SVG rendering without any chart library at all.

### Gaps
- No source provided Sankey-specific bundle cost for Recharts (the Sankey component may add incremental weight on top of the base).
- Victory's Sankey support (or lack thereof) was confirmed by inference from PkgPulse's chart-type list; not verified against Victory's own docs.

---

## Existing open-source personal finance dashboard components

### Takeaway
Several open-source React personal finance dashboards exist on GitHub and can serve as reference implementations; the most relevant use Recharts or Nivo and store data in localStorage/Supabase — the same stack as Huishoudboekje.

### Cited Findings
- **a2rp/personal-finance-dashboard**: React + Vite + Recharts + localStorage, features budgets, envelopes, charts, and CSV export. Very close to Huishoudboekje's tech stack. — [awesome.ecosyste.ms listing](https://awesome.ecosyste.ms/projects/github.com%2Fa2rp%2Fpersonal-finance-dashboard)
- **mentorg/fintrack**: React + TypeScript + MUI + Nivo, full finance management app. Good reference for Nivo chart patterns. — [awesome.ecosyste.ms listing](https://awesome.ecosyste.ms/projects/github.com%2Fmentorg%2Ffintrack)
- **afaneca/myfin**: React + TypeScript full finance app. — [GitHub: afaneca/myfin](https://github.com/afaneca/myfin)
- **ahmsalah/jars**: React progressive web app for personal money management. — [GitHub: ahmsalah/jars](https://github.com/ahmsalah/jars/)
- **Actual Budget**: Open-source self-hosted budget app with a Sankey report. Its data-shaping logic (payees → accounts → categories) is a usable reference for the "income → categories" transform. — [Actual Budget docs](https://actualbudget.org/docs/reports/sankey-report)
- **SankeyFinance** (iOS app, id1608531776): A standalone Sankey finance app on the App Store — indicates there is a user market for this visualization type. — [App Store](https://apps.apple.com/us/app/sankeyfinance/id1608531776)

### Inferences
- The existence of a2rp/personal-finance-dashboard on the exact same stack (React + Vite + Recharts + localStorage) means its source code is a direct model for how to integrate Recharts charts into Huishoudboekje.
- Actual Budget's Sankey being open-source (MIT license) makes it the best available reference for how to transform transaction data into the nodes/links structure needed by a Sankey component.

### Gaps
- Star counts for most of these repos were 0 in the search results, so community maturity is uncertain; their actual activity and maintenance status should be verified on GitHub before relying on them.

---

## Data shape/structure for feeding these visualizations

### Takeaway
All React Sankey libraries use a `{ nodes, links }` object; lines/areas use a flat array of time-keyed objects; progress bars need only a `{ spent, budget }` pair per category.

### Cited Findings
- **Sankey (Recharts/D3):** `{ nodes: [{ name }], links: [{ source: <index>, target: <index>, value: <number> }] }` — [Recharts Sankey API](https://recharts.github.io/api/Sankey); [React Graph Gallery](https://www.react-graph-gallery.com/sankey-diagram)
- **Sankey (Nivo/@nivo/sankey, MUI Pro):** `{ nodes: [{ id: <string> }], links: [{ source: <id>, target: <id>, value: <number> }] }` — [MUI x-charts Sankey](https://mui.com/x/react-charts/sankey/); [Snyk @nivo/sankey examples](https://snyk.io/advisor/npm-package/@nivo/sankey/example)
- **Net worth / cumulative line:** `[{ date: "YYYY-MM", netWorth: <number>, assets: <number>, liabilities: <number> }]` — derived from monthly snapshots. — [DEV Community DCA chart](https://dev.to/codypearce/how-to-build-a-bitcoin-dca-chart-with-react-and-recharts-5554)
- **Monthly spending breakdown (bar chart):** `[{ month: "YYYY-MM", housing: <n>, food: <n>, transport: <n>, leisure: <n> }]` — standard Recharts grouped/stacked bar format. — [GeeksforGeeks Recharts stacked area](https://www.geeksforgeeks.org/?p=651315)
- **Budget progress per category:** `{ spent: <number>, budget: <number> }` — render as `width: (spent/budget)*100 + "%"` on a styled div. No library needed. — [Logan Budget App blog](https://pedropcamellon.github.io/blog/from-idea-to-reality-how-i-created-a-budget-app-using-react.html)
- **Huishoudboekje mapping for Sankey:** Existing keys map directly: `data.inkomen` → income node values; `data.groups` → category node labels; `data.months[YYYY-MM]` posts → link values from income to category; `data.spaar[YYYY-MM]` → savings leaf nodes.

### Inferences
- The only data transformation needed to feed a Recharts Sankey from Huishoudboekje's existing state is: (1) create one `{name: "Inkomen"}` node; (2) create one node per expense group; (3) create one savings leaf node; (4) create links from index 0 (income) to each category index with `value = groupTotal`.
- For net worth, since the app only tracks savings pots (not liabilities), the chart should be framed as "Spaarsaldo over tijd" (savings balance over time) until a liabilities field is added.

### Gaps
- No authoritative source described how to handle the "remainder" (unspent income) in a Sankey for a household budget — does it appear as a "Remaining" node or is it omitted?

---

## How does Dumpling Money's cash flow screen work conceptually?

### Takeaway
No reliable information about Dumpling Money's cash flow feature was found across multiple search attempts. Monarch Money's implementation is the closest confirmed analogue.

### Cited Findings
- No search results returned any information about Dumpling Money or its "Cash Flow streams" feature. The product may be very new, niche, or named differently in public sources.
- **Monarch Money** (closest confirmed analogue): cash flow Sankey shows income flowing to spending categories, with a savings rate summary. Available under Reports → Cash Flow → Sankey chart selector. Groups by Category, Category Group, or both. — [Monarch Money blog](https://www.monarch.com/blog/visualize-your-cash-flow-like-never-before); [Monarch help](https://help.monarch.com/hc/en-us/articles/20504904768020-Cash-Flow)
- **Conceptual flow model** (inferred from Actual Budget + Monarch Money): `Total Income → Fixed Needs (rent, insurance, subscriptions) → Flexible Wants (groceries, dining, entertainment) → Savings pots → Remaining`. Each spending node's width corresponds to its fraction of total income. — [Actual Budget Sankey](https://actualbudget.org/docs/reports/sankey-report); [Monarch Money help](https://help.monarch.com/hc/en-us/articles/20504904768020-Cash-Flow)

### Inferences
- The "income → fixed → flexible → savings → kept" framing described in the assignment is consistent with Monarch's category grouping (Group level = Fixed/Flexible/Savings) and Actual Budget's category-group Sankey. Huishoudboekje's existing 4 `data.groups` already provide this structure.

### Gaps
- Dumpling Money's specific UI/UX details (animation, interaction style, color coding) are completely unavailable; no screenshots or demos were accessible.
- It is unknown whether Dumpling Money uses a Sankey specifically or a different flow visualization type (e.g., waterfall chart, flow diagram).
