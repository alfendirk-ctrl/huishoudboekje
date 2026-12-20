# Huishoudboekje Features Roadmap — Architecture & Feasibility

## Bank API Integration: Backend Infrastructure Required

### Takeaway
Automatic bank integration for a Dutch Rabobank account requires a licensed third-party payment aggregator acting as the AISP. The app developer does not need their own PSD2 license if they route through a licensed aggregator, but as of mid-2025, the most accessible free-tier aggregator (GoCardless/Nordigen) has closed new signups. The OAuth callback architecture is feasible on GitHub Pages + Supabase Edge Functions.

### Cited Findings
- Rabobank's PSD2 Account Information API requires production enrollment as a certified AISP, PISP, or CISP. A successful enrollment creates a production account on the developer portal, which gives access to the PSD2 API products. The enrollment requires eIDAS certificates — not available to individual developers. — [Rabobank PSD2 Enrollment](https://developer.rabobank.nl/overview/psd2-enrollment)
- Rabobank has a Bookkeeping API listed as "No PSD2 license necessary," but this is a commercial premium API aimed at accounting software vendors. — [Rabobank Developer Portal Overview](https://developer.rabobank.nl/overview/account-information)
- PSD2 is implemented in the Netherlands through the Financial Supervision Act (Wft). The Dutch supervisory authority is DNB, which maintains a register of licensed providers. No personal-use exemption was found in DNB's published documentation. — [DNB PSD2 Overview](https://www.dnb.nl/en/sector-information/open-book-supervision/laws-and-eu-regulations/psd2/)
- GoCardless (formerly Nordigen) was the standard free personal-use aggregator: its API was described as free for both commercial and personal use. However, Actual Budget's docs now state that from July 2025, GoCardless stopped accepting new Bank Account Data accounts. Existing accounts continue to work. — [Actual Budget GoCardless docs](https://actualbudget.org/docs/advanced/bank-sync/gocardless/)
- The GoCardless Bank Account Data API uses a credential-based token exchange (not standard OAuth): a `secret_id` and `secret_key` are exchanged for a long-lived refresh token, then a short-lived access token. The end-user authorization uses a redirect URL that points back to the app after the user authenticates at their bank. — [GoCardless Quick Start](https://docs.gocardless.com/bank-account-data/quick-start-guide)
- The GoCardless redirect flow: (1) app backend creates a requisition with a `redirect` URL, (2) backend returns the GoCardless `link` to the client, (3) user opens link and authenticates at their bank, (4) bank redirects back to the `redirect` URL (can be a GitHub Pages URL), (5) app captures the `requisition_id` from the URL and calls the backend, (6) backend fetches accounts and transactions. The `secret_id`/`secret_key` never touch the browser. — [GoCardless Quick Start](https://docs.gocardless.com/bank-account-data/quick-start-guide)
- Tink (owned by Visa) and Salt Edge are enterprise alternatives with commercial pricing (contact-sales model). No published per-connection price was found for personal use. — [Tink Pricing](https://tink.com/pricing); [Open Banking Tracker NL](https://www.openbankingtracker.com/api-aggregators?country=NL)
- Using a licensed aggregator like GoCardless as the AISP means the app developer does not need their own AISP licence, since the aggregator already holds the required authorisation. — [Plaid on AISP](https://blog.plaid.com/aisp)
- GitHub Pages serves only static files and cannot handle server-side OAuth code-to-token exchange. Any credential exchange step must run outside GitHub Pages. — [GitHub Pages CORS/OAuth discussion](https://github.com/orgs/community/discussions/22399)
- Supabase Edge Functions can serve as the backend for the requisition creation and transaction-fetch steps. Wall-clock timeout: 150s (free tier), 400s (Pro). Memory: 256MB. Free tier: 500,000 invocations/month. — [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- Edge Function secrets (up to 100, up to 48 KiB each) provide a safe place to store the GoCardless `secret_id` and `secret_key` server-side, never exposed to the browser. — [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- Supabase pg_cron can schedule periodic Edge Function invocations for transaction sync. A community report notes that a pg_cron-triggered HTTP call to an Edge Function hit a 5,000ms per-call HTTP timeout, so long-running syncs should be chunked or run as background tasks. — [Supabase Community Discussion](https://github.com/orgs/supabase/discussions/37574)

### Inferences
- The GoCardless redirect can target a GitHub Pages URL because it is a simple browser redirect (not a server-to-server callback). The page just needs to read the `ref` query parameter returned by GoCardless and pass it to an Edge Function.
- Until GoCardless reopens free signups, a viable workaround is to continue with CSV import for Rabobank and implement the full bank sync architecture so it is ready to activate when API access becomes available.
- A minimal Edge Function surface of three functions (create-requisition, fetch-transactions, cron-sync) keeps the backend footprint small.

### Gaps
- Whether GoCardless free tier will reopen to new signups is unknown. The 2026 DEV Community post says new signups are disabled, but GoCardless's pricing page still lists a free plan — no authoritative confirmation either way.
- Rabobank's API for direct personal access (without eIDAS certificates) was 403 Forbidden during fetching, so enrollment requirements could not be fully confirmed from primary source.
- Exact PSD2 Article 3 personal-use exclusions under the Dutch Wft were not found in accessible sources.

---

## Supabase Edge Functions for OAuth Flow and Transaction Sync

### Takeaway
Supabase Edge Functions are well-suited for handling the GoCardless token exchange, requisition creation, and scheduled transaction sync. The free tier (500K invocations/month, 150s wall-clock) is more than adequate for a single-household hobby project with daily syncs.

### Cited Findings
- Edge Function hard limits per Supabase docs: memory 256MB, CPU 2s (async I/O excluded), wall-clock 150s (free) / 400s (Pro), 500K free-tier invocations/month. — [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- Up to 100 secrets per project allow secure storage of bank API credentials (GoCardless secret_id, secret_key) separate from code. — [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- Cold starts improved significantly in 2024; Supabase announced up to 97% faster cold starts. For a household app called on demand or via cron, cold-start latency is not a concern. — [Supabase: Faster Cold Starts](https://dev.to/supabase/persistent-storage-and-97-faster-cold-starts-for-edge-functions-516f)
- Scheduled Edge Function invocations are possible via pg_cron extension. The function is called over HTTP from the database, so it is subject to an HTTP call timeout. For daily bank syncs (a small number of API calls to GoCardless), this is unlikely to exceed limits. — [Supabase pg_cron discussion](https://github.com/orgs/supabase/discussions/37574)
- Access tokens (from GoCardless) and refresh tokens can be stored per-user in a Supabase table protected by Row Level Security. A community example uses a database table with the service role key for server-side writes. — [Supabase Community Token Storage](https://www.answeroverflow.com/m/1445436902990811278)
- Outgoing connections on ports 25 and 587 are blocked; all other outbound HTTPS to GoCardless API endpoints is allowed. — [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- For this app (one household, ~200 transactions/month, 1-2 daily syncs), the free tier of 500K invocations/month is vastly sufficient. — [Supabase Pricing](https://supabase.com/pricing)

### Inferences
- Three Edge Functions cover the full bank sync flow: `bank-link` (creates GoCardless requisition, returns link), `bank-callback` (fetches accounts after redirect, stores requisition_id), `bank-sync` (cron-scheduled daily transaction fetch and upsert).
- The existing Supabase project (single `storage` table) needs new tables added alongside it; the Edge Functions can operate on the same project without additional cost.
- RLS on the `transactions` table ensures only authenticated users can read their own data, mirroring the existing app's data isolation.

### Gaps
- Whether Supabase's free tier pg_cron invocations count against the 500K Edge Function invocation limit was not confirmed from official sources.
- Supabase Vault (pgsodium) for encrypting stored tokens at rest was not researched in depth; this is relevant for GDPR compliance when storing bank access tokens.

---

## Data Model: Tables, Schema, and Net Worth Tracking

### Takeaway
A relational schema of four new tables (accounts, transactions, categories, net_worth_snapshots) alongside the existing storage key-value table is sufficient. Net worth is best computed from account balances and snapshotted periodically for trend charts.

### Cited Findings
- A common personal finance relational model includes: `accounts` (bank/savings/investment), `transactions` (linked to account and category), `categories` (with group), and `net_worth_snapshots` (periodic total balances). — [Cashify DB Schema](https://www.mintlify.com/yyordan0v/cashify/development/database-schema); [Budget App DB Models](https://seanlewis08.github.io/budget_app/docs/02-database-and-models.html)
- Net worth snapshots: recommended as triggers on transaction create/update/delete. The snapshot stores total assets and total liabilities as `decimal(15,2)` with a timestamp. — [Cashify Net Worth Model](https://www.mintlify.com/yyordan0v/cashify/api/models/networth)
- An alternative approach is to compute net worth on-demand from account balances; snapshots are then stored only for historical trend charts. Some apps allow accounts to be excluded from net worth calculations (e.g. a credit card tracked separately). — [Open-source finance tracker via Concise ARCHITECTURE.md](https://raw.githubusercontent.com/Observe-1/concise/HEAD/ARCHITECTURE.md)
- For single-user personal finance, a simple relational PostgreSQL schema is preferred over document storage or computed-only approaches, because aggregation queries (monthly totals, category breakdowns) run efficiently on indexed columns. — [Plaid PFM use cases](https://plaid.com/use-cases/personal-finances/)
- Actual Budget uses SQLite with a local-first architecture; Firefly III uses a PHP + MySQL/PostgreSQL server model with double-entry bookkeeping. For a Supabase-backed app, PostgreSQL with standard tables (not double-entry) is simpler and adequate for household budgeting. — [Actual vs Firefly III comparison](https://selfhosted-sh.pages.dev/actual-budget-vs-firefly-iii)

### Inferences
Recommended schema for Huishoudboekje:

```sql
-- Accounts (bank/savings/investment accounts)
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,              -- e.g. "Rabobank Betaalrekening"
  type TEXT NOT NULL,              -- checking, savings, investment, cash
  currency TEXT DEFAULT 'EUR',
  current_balance DECIMAL(15,2),
  exclude_from_net_worth BOOLEAN DEFAULT false,
  gocardless_account_id TEXT,     -- for bank sync
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions (from CSV import or bank sync)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id),
  date DATE NOT NULL,
  amount DECIMAL(15,2) NOT NULL,  -- negative = expense
  description TEXT,
  counterparty TEXT,
  category_id UUID REFERENCES categories(id),
  source TEXT,                    -- 'csv', 'sync', 'manual'
  raw_data JSONB,                 -- original bank record
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categories with group membership
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  group_name TEXT,                -- maps to existing App.jsx groups
  keywords TEXT[],                -- for rule-based classification
  counterparty_patterns TEXT[]    -- bank codes / IBAN prefixes
);

-- Net worth snapshots for trend charts
CREATE TABLE net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_date DATE NOT NULL,
  total_assets DECIMAL(15,2),
  total_liabilities DECIMAL(15,2),
  net_worth DECIMAL(15,2),
  breakdown JSONB,                -- per-account balances
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

The existing `memory` localStorage / Supabase key becomes a migration source for learned category rules.

### Gaps
- Whether the existing `storage` table's JSON blobs (months[YYYY-MM]) should be migrated to the new `transactions` table, or kept alongside it, was not researched. A phased approach (keep existing data, add new tables for new data) is safer.

---

## Monolithic App.jsx: Refactor First or Add Incrementally?

### Takeaway
For a solo hobby developer, adding features incrementally to the monolith is acceptable and faster than a full refactor upfront. Extract only what you need as you go. A full refactor becomes worthwhile when the file exceeds ~2,000 lines or when debugging becomes difficult.

### Cited Findings
- Best practice is incremental refactoring: "Start with the JSX...this is probably the best refactor starting point." Move each piece into its own child component, keeping the state in the parent initially. — [O'Reilly React book, via Supabase Edge Functions search result]
- "The bigger the monolithic components become, the more difficult they are to refactor into something better later on." — [Packt React book, quoted in search results]
- A team case study on refactoring a large table component moved to a compound-component pattern while maintaining the original API. This approach lets you add new structure without breaking existing callers. — [DEV Community refactoring article](https://dev.to/aze3ma/breaking-up-with-our-monolithic-table-a-react-refactoring-journey-6k2)
- "Wait for the second use before extracting shared code." For a solo developer adding one-off features, premature extraction adds complexity without benefit. — [Search result from React tutorials]
- Context and reducers help tame state when multiple new components need the same data. Extracting the monthly ledger state into a context hook is a natural step once a second component reads it. — [Educative React course summary from search results]

### Inferences
- Recommended approach: add each new feature area (net worth, cash flow chart, bank sync) as a new file imported into App.jsx, rather than refactoring existing code first.
- The 1,800-line App.jsx can hold another 500–800 lines of new features before hitting the point where a broader split is mandatory.
- Extract `useBudget` / `useTransactions` custom hooks as the first structural step when ready to refactor; these replace the `useState` + `useEffect` + `useMemo` blocks that dominate the current file.
- The embedded ~500 lines of CSS could move to a separate `App.css` or CSS modules at any point without touching logic.

### Gaps
- No specific research was done on React performance implications of a 2,500-line single component; this is unlikely to matter for a personal household app.

---

## Effort Estimates for Each Feature Area

### Takeaway
AI-assisted categorization and cash flow visualization deliver value fastest (1–3 days each). Net worth tracking is a medium project (5–7 days). Bank integration is the highest-effort item (2–4 weeks) due to regulatory complexity and backend setup.

### Cited Findings
- No primary sources were found with public estimates for adding these features to an existing React app. The figures below are inferences from the task complexity.

### Inferences
Based on the technical complexity established by the research:

| Feature | Estimated Effort | Complexity Drivers |
|---|---|---|
| Improved auto-categorization (rule-based) | 1–2 days | Extend existing `classifyTx()` and `kwMatch()` functions; add keyword/counterparty rules UI |
| AI-assisted categorization (GPT-4o mini Edge Function) | 2–3 days | Write Edge Function, integrate API call, wire to existing transaction triage UI |
| Cash flow visualization (Recharts) | 1–3 days | New component, monthly income-vs-expense waterfall or bar chart using existing state |
| Net worth tracking (new tables + UI) | 5–7 days | New Supabase tables, account balance entry UI, snapshot logic, trend chart |
| Bank integration (GoCardless + Edge Functions) | 2–4 weeks | Edge Functions, GoCardless OAuth/requisition flow, cron sync, transaction deduplication, error handling |

### Gaps
- Effort estimates for the monolith refactor (if pursued before feature work) are not included; that depends on how aggressively the developer refactors.

---

## Ongoing Costs

### Takeaway
For a single-household hobby app, ongoing costs can be kept near zero using Supabase's free tier and GPT-4o mini batch pricing. The main cost uncertainty is bank API access — currently the best free option (GoCardless) is closed to new signups.

### Cited Findings
- Supabase free tier: 1 GB storage, 500K Edge Function invocations/month, 5 GB cached egress. For a household with ~200 transactions/month, this is vastly sufficient. — [Supabase Pricing](https://supabase.com/pricing)
- GPT-4o mini pricing: $0.15 input / $0.60 output per 1M tokens (standard); $0.075 / $0.30 via batch API. At ~500 input tokens + 20 output tokens per categorization request, cost is ~$0.000087/request. For 200 transactions/month: approximately $0.017/month at standard rates. — [OpenAI GPT-4o mini](https://openai.com/index/gpt-4o-mini-advancing-cost-efficient-intelligence/)
- Claude (Anthropic) Haiku pricing is competitive with GPT-4o mini for classification tasks; costs are similar in magnitude. — [Search results, OpenRouter listings]
- GoCardless free tier: was free for personal use; new signups closed July 2025. If reopened or accessed as an existing user, the free plan listed 50 connections/month. — [Actual Budget docs](https://actualbudget.org/docs/advanced/bank-sync/gocardless/); [GoCardless Bank Account Data](https://gocardless.com/bank-account-data/personal-finance)
- Tink and Salt Edge: enterprise/commercial pricing (contact sales), not cost-effective for a hobby project. — [Tink Pricing](https://tink.com/pricing)
- GitHub Pages: free for public repositories. No cost change from current deployment.

### Inferences
Estimated monthly cost breakdown:

| Component | Current | With New Features |
|---|---|---|
| Supabase | Free | Free (stays within free tier) |
| GitHub Pages | Free | Free |
| GPT-4o mini categorization | €0 | ~€0.015/month (~200 transactions) |
| Bank API (GoCardless) | N/A | Free (if signup reopens) or €0 (CSV fallback) |
| Total | €0 | ~€0.015–€0.02/month |

The app can remain essentially free if bank sync uses CSV import as fallback and AI categorization uses batch API pricing.

### Gaps
- Supabase free tier invocation count per pg_cron-triggered Edge Function was not confirmed from official sources.
- Claude API (Anthropic) pricing vs. OpenAI for this specific use case was not independently confirmed.

---

## Recommended Build Order

### Takeaway
Build in order of value-to-effort ratio, with each step unlocking the next. Categorization improvements come first (immediate value, zero new infrastructure), then cash flow visualization, then net worth, then bank sync last (most infrastructure, most regulatory complexity).

### Cited Findings
- Actual Budget's local-first architecture separates sync from budgeting: the budgeting logic works fully without bank sync, and sync is layered on top. This is the right model for this app too. — [Actual Budget vs Firefly III](https://selfhosted-sh.pages.dev/actual-budget-vs-firefly-iii)
- Firefly III docs show GoCardless integration as an optional add-on to an already-working system, not a foundation. — [Firefly III GoCardless docs](https://docs.firefly-iii.org/how-to/data-importer/import/gocardless/)

### Inferences

**Phase 1 (Week 1–2): Improved Categorization**
- Extend `classifyTx()` and `kwMatch()` with an exportable rules table (category name → keywords + IBAN patterns)
- Add a simple UI to edit/add rules (replaces purely hardcoded logic)
- Migrate existing `memory` learned mappings into the rules table
- Deliverable: faster, more accurate CSV triage; no new infrastructure

**Phase 2 (Week 2–3): Cash Flow Visualization**
- Add Recharts (or reuse if already bundled) for a monthly income vs. expense bar/waterfall chart
- New component: `CashFlowChart.jsx`, reads from existing App.jsx state
- Add a 12-month trend view to the existing "Resultaat" tab
- Deliverable: visible spending patterns; no new backend

**Phase 3 (Week 3–5): Net Worth Tracking**
- Create `accounts`, `net_worth_snapshots` tables in Supabase
- New UI tab or section: manual account balance entry (bank, savings, investments)
- Snapshot trigger: on save, compute net worth from account balances
- Net worth trend chart
- Deliverable: household financial overview including savings and investments

**Phase 4 (Week 6–10): Bank Integration**
- Prerequisite: GoCardless free signup available again (or choose alternative)
- Deploy three Supabase Edge Functions: `bank-link`, `bank-callback`, `bank-sync`
- Add `transactions` table, deduplication logic, GoCardless → category mapping
- Wire CSV import parser to populate `transactions` table (bridging manual + automatic flows)
- Cron: daily sync via pg_cron
- Deliverable: automatic transaction import replacing manual CSV upload

### Gaps
- If GoCardless free tier remains closed, Phase 4 is blocked on finding an affordable alternative. The recommended fallback is to build Phase 4's Edge Function infrastructure but keep triggering it via manually uploaded CSV files, so the transition to auto-sync requires only configuration changes.

---

## Security Considerations

### Takeaway
Storing bank API credentials in Supabase Edge Function secrets (not in the browser or client code) is the correct pattern. The main GDPR risk is storing bank transaction data in Supabase without adequate security; using RLS and potentially Supabase Vault for token encryption addresses this.

### Cited Findings
- GoCardless `secret_id` and `secret_key` are long-lived credentials that must never appear in client-side code. Edge Function secrets are the appropriate storage location. — [GoCardless Quick Start](https://docs.gocardless.com/bank-account-data/quick-start-guide); [Supabase Edge Functions Limits](https://supabase.com/docs/guides/functions/limits)
- A Supabase community example stores OAuth access and refresh tokens in a per-user database table using the service role key for writes, protected by RLS. This is considered acceptable for personal apps but not for multi-tenant production systems. — [Supabase community discussion](https://www.answeroverflow.com/m/1445436902990811278)
- PSD2 consent for account information access via GoCardless is valid for 90 days and requires renewal (GoCardless's re-authorisation flow). Rabobank PSD2 consent is valid for 180 days. — [GoCardless docs]; [Rabobank developer portal](https://developer.rabobank.nl/oauth-psd2-and-premium)
- An AISP using GoCardless as the licensed intermediary does not need its own PSD2 registration, because GoCardless holds the licence. The app would be using GoCardless as a service consumer rather than acting as an AISP directly. — [Plaid on AISP licensing](https://blog.plaid.com/aisp)
- Supabase projects pause after 1 week of inactivity on the free tier. This is relevant for security review cycles (a paused project may miss cron-triggered syncs). — [Supabase Pricing / Free Tier behavior, mentioned in multiple community sources]

### Inferences
- Use Supabase RLS: `transactions` and `accounts` tables should require `auth.uid() = user_id` for all reads/writes.
- GoCardless access tokens (short-lived, 24h) and refresh tokens (30-day) can be stored in a `bank_tokens` table with RLS, refreshed automatically by the `bank-sync` Edge Function.
- GDPR: since this is a household app for personal use by the account owner, GDPR's data controller obligations are minimal. However, storing bank transactions in a third-party cloud (Supabase, hosted in US/EU depending on project region) should be acknowledged. Supabase offers EU region projects.
- Keep Supabase project active by configuring a weekly lightweight health-check query, to prevent the free tier pause from disrupting scheduled syncs.

### Gaps
- Supabase Vault / pgsodium for encrypting stored bank tokens at rest was not researched. For a hobby project, RLS alone is likely sufficient, but this should be evaluated if the Supabase project is ever made multi-user.
- Exact GDPR obligations for a EU personal-use app storing bank data in Supabase was not researched. DNB and the Dutch Autoriteit Persoonsgegevens guidance was not reviewed.

---

## Minimum Viable Versions

### Takeaway
Each feature has a 1–3 day MVP that delivers measurable value before the full implementation. All four MVPs can be built independently.

### Cited Findings
- No primary sources directly address MVP definitions for these features; inferences are based on the architecture research above.

### Inferences

**Auto-categorization MVP (1 day)**
- Export the existing hardcoded rules in `classifyTx()` and `kwMatch()` to an editable JSON structure stored in Supabase `storage` table as a new key `rules`
- Add a simple "Edit rules" panel to the Maandcheck tab
- Result: users can add/edit category keywords without editing source code

**Cash flow visualization MVP (1–2 days)**
- Add a stacked bar chart to the existing Resultaat tab showing monthly income, fixed expenses, variable expenses, and savings for the last 6–12 months
- Uses existing `months[YYYY-MM]` data already in Supabase, requires only a new Recharts component
- Result: immediate visual spending trend without any backend changes

**Net worth tracking MVP (2–3 days)**
- Add a new Supabase key `accounts` to the existing `storage` table (staying in the current key-value model, no schema change needed)
- Simple form: enter current balance per account (Rabobank checking, savings, brokerage, etc.)
- Display a running net worth number and a hand-drawn 12-month chart
- Full table migration can follow in Phase 3

**Bank integration MVP (3–5 days, requires GoCardless access)**
- Single Edge Function `bank-sync` that accepts a GoCardless `requisition_id` (provided manually by the user after first-time setup through GoCardless's own flow)
- Fetches last 30 days of transactions and writes them to a `transactions` table
- In the app, a "Sync from bank" button calls the Edge Function and shows a list of new transactions
- Manual categorization of the new transactions reuses the existing Maandcheck triage UI
- Full cron automation and re-authorization flow come in the complete implementation

---

## Summary Table: All Dimensions

| Dimension | Bank Sync | Auto-Categorize | Cash Flow Viz | Net Worth |
|---|---|---|---|---|
| Infrastructure needed | Edge Functions + new tables | None (rule-based) or Edge Function (AI) | None | New Supabase tables |
| Effort (solo dev) | 2–4 weeks | 1–3 days | 1–3 days | 5–7 days |
| Ongoing cost | €0 (GoCardless free) or blocked | ~€0.02/month (AI) or €0 (rule-based) | €0 | €0 |
| Regulatory risk | Low (using licensed AISP aggregator) | None | None | None |
| MVP time | 3–5 days | 1 day | 1–2 days | 2–3 days |
| Recommended order | 4th | 1st | 2nd | 3rd |
| Unlocks | Auto-sync for net worth | Faster triage | — | Full financial picture |
