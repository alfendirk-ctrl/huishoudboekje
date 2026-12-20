# Dutch/EU Bank Integration Options for Personal Finance Web Apps

## Does Plaid support Dutch banks?

### Takeaway
Plaid does support the Netherlands and covers the three major Dutch banks (ING, Rabobank, ABN AMRO). It is PSD2-regulated in the Netherlands and offers a limited free tier, but production pricing is not publicly listed.

### Cited Findings
- Plaid expanded to the Netherlands in 2020, naming ING, Rabobank, and ABN AMRO as integrated institutions, and claimed ~90% coverage of Dutch consumer accounts at launch. — [Plaid blog (2020)](https://plaid.com/blog/plaid-in-the-netherlands/)
- Plaid's global page lists these products as available in the Netherlands: Transaction, Auth, Balance, Identity, and Assets. Payments are "coming soon." — [Plaid global coverage](https://plaid.com/en-gb/global/)
- Plaid claims 95%+ bank coverage across 20+ European countries, connecting to 2,000+ European financial institutions, though it does not break this down per country. — [Plaid global coverage](https://plaid.com/en-gb/global/)
- Plaid is an authorised payment institution regulated by the Dutch Central Bank (De Nederlandsche Bank, DNB). — [Plaid support: DNB regulation](https://support-my.plaid.com/hc/en-150/articles/4410324909463-Is-Plaid-regulated-by-the-Dutch-Central-Bank-DNB)
- Plaid's Free plan is limited to 10 Items and 200 live API calls per product; sandbox is unlimited. The Custom plan offers per-request pricing with possible annual minimums. — [Plaid EU pricing](https://plaid.com/en-gb/pricing/)

### Inferences
- The 90% coverage claim is from Plaid's own 2020 launch announcement and refers to the three major banks; coverage of smaller Dutch banks (SNS, Bunq, Triodos) is not confirmed.
- For a single household (one or two accounts), the Free plan's 10 Items and 200 calls per product may be sufficient for personal use, but the limit is very low if data is synced daily.

### Gaps
- No current, authoritative per-bank list for the Netherlands was available from Plaid's coverage explorer in this research. Confirm SNS and Bunq coverage directly at [Plaid European coverage explorer](https://plaid.com/docs/institutions/europe/).
- No public pricing for European transaction data; a sales call is required for any production plan beyond the Free tier.

---

## PSD2/Open Banking Alternatives

### Takeaway
Several EU-licensed aggregators cover Dutch banks via PSD2 open banking. GoCardless (formerly Nordigen) is now closed to new signups and reportedly being wound down. Enable Banking offers a free restricted mode suitable for personal use. Tink is enterprise-only. open-banking.io is an emerging low-cost option, though the author of the most detailed comparison has a potential conflict of interest.

### Cited Findings

#### GoCardless Bank Account Data (formerly Nordigen)
- GoCardless acquired Nordigen in 2022 and relaunched its product as "GoCardless Bank Account Data." New signups are closed or severely limited. — [Invoice Ninja forum](https://forum.invoiceninja.com/t/gocardless-nordigen-service-no-longer-available-alternative-needed/22576); [DEV Community 2026](https://dev.to/johnfrandsen/gocardless-bank-account-data-alternatives-what-to-use-when-signups-are-disabled-326d)
- When operational, the free tier was 50 connections/month; the paid plan was €100/month + €0.25 per connection. — [G2 pricing (Oct 2024)](https://g2.com/products/gocardless-bank-account-data/pricing)
- The API covered ~2,300 banks in 31 European countries, including the Netherlands. — [GoCardless bank account data](https://gocardless.com/bank-account-data)
- One 2026 developer guide states the product is being shut down in early 2027; a second says the free tier was removed with the GoCardless consolidation. These are secondary sources; GoCardless has not issued an official shutdown notice as of this research. — [DEV Community 2026](https://dev.to/johnfrandsen/nordigen-alternatives-in-2026-a-developers-guide-to-european-bank-data-apis-3pie)

#### Tink (Visa subsidiary)
- Tink launched its Netherlands PSD2 platform in 2019 for businesses. It is now owned by Visa and positions itself as enterprise infrastructure. — [Tink blog: Netherlands launch](https://tink.com/blog/product/netherlands-platform-launch)
- Pricing is "Contact us" and custom; Tink's onboarding requires a sales conversation. No public free tier confirmed. — [Tink pricing](https://tink.com/pricing); [Startupik review](https://startupik.com/tink-open-banking-platform-for-developers/)
- Multiple third-party sources call Tink enterprise-focused with complex pricing unsuitable for indie developers. — [DEV Community alternatives guide](https://dev.to/johnfrandsen/nordigen-alternatives-in-2026-a-developers-guide-to-european-bank-data-apis-3pie)
- Tink's most prominent Dutch product is Grip, the ABN AMRO personal finance app, with 750,000 registered users — but this is a bank-owned product, not what an indie developer gets access to. — [Holland Fintech](https://hollandfintech.com/?p=4725)

#### Salt Edge
- Salt Edge operates in the EEA via its Ireland entity (Central Bank of Ireland regulated). — [AISP overview](https://freenance.io/fintech/psd2-aisp-licensed-providers-eu-2026-list-tink-truelayer-yapily-salt-edge-plaid-finicity-comparison/)
- TrustRadius states no free version or trial is available. G2 and other secondary sources conflict: some claim a limited free tier exists for sandbox/personal use; others say production is quote-only. — [TrustRadius](https://www.trustradius.com/products/salt-edge/pricing); [DEV Community](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)
- Salt Edge pricing is primarily usage-based; no public figures were found. — [Blog.finexer.com](https://blog.finexer.com/salt-edge-pricing/)

#### Enable Banking
- Enable Banking offers a free "Restricted Production" mode that lets you access only accounts you have personally linked in its portal, without a paid subscription. — [Firefly III documentation](https://docs.firefly-iii.org/tutorials/data-importer/eb/); [DEV Community](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)
- Beyond restricted mode, pricing is volume-based with a monthly minimum; contact sales at info@enablebanking.com. — [Enable Banking FAQ](https://enablebanking.com/docs/faq)
- Dutch banks use redirect flows for authentication; ABN AMRO, ING, and Rabobank are listed as the main Dutch banks in Enable Banking's market documentation. — [Enable Banking NL market docs](https://enablebanking.com/docs/markets/nl/)
- Technical requirements: RSA private key for JWT auth tokens (must stay server-side), callback URL for OAuth redirect, PSU headers for data fetches. — [Enable Banking FAQ](https://enablebanking.com/docs/faq)

#### open-banking.io (emerging)
- Pricing reported as €3/month for the first connected account and €1/month per additional account, VAT included, with no per-call fees. Self-serve, AIS (read-only), no payment initiation. — [DEV Community cheapest open banking APIs 2026](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)
- **Important caveat:** The article author works on open-banking.io, so pricing and coverage claims should be independently verified at open-banking.io before relying on them.
- No independent review of Netherlands-specific coverage was found in this research.

#### Bunq API
- Bunq provides an open API for account holders on Pro or Elite plans; API key generated from the Bunq app. OAuth flows are available for authorizing third-party apps. — [Bunq API features](https://www.bunq.com/personal/features/api-and-zapier)
- Bunq's API is for Bunq accounts only; it does not provide access to other Dutch banks (ING, Rabobank, ABN AMRO). — [Bunq developer docs](https://doc.bunq.com)
- Third-party access via PSD2 requires permit-level certification; unlicensed apps are limited in what endpoints they can call. — [Bunq developer docs FAQ](https://doc.bunq.com/support/faq)

### Inferences
- GoCardless/Nordigen, once the standard free-tier option for European bank data, is effectively no longer available to new developers. Enable Banking's restricted mode is the closest current replacement.
- For a household using only Bunq, the Bunq API (no aggregator needed) may be simpler — but most Dutch households use ING, Rabobank, or ABN AMRO.
- 34 aggregators cover Netherlands according to Open Banking Tracker, but most target commercial/enterprise customers.

### Gaps
- open-banking.io's Netherlands bank coverage list was not independently verified.
- No current pricing page from GoCardless confirming the 2027 shutdown timeline was found; treat that claim as unconfirmed.
- Exact transaction data format (fields, schema) from each provider was not fully documented in this research.

---

## Pricing Models

### Takeaway
Pricing for most aggregators is either sales-led (Tink, Salt Edge) or tiered with limited free tiers. The most accessible low-cost options for a hobby app are: Plaid's free tier (10 Items, 200 calls), Enable Banking's free restricted mode (own accounts only), and open-banking.io (~€3–4/month).

### Cited Findings
- **Plaid:** Free tier = 10 Items, 200 live API calls per product; Custom = per-request, annual minimums may apply. — [Plaid EU pricing](https://plaid.com/en-gb/pricing/)
- **GoCardless (closed to new signups):** Was €100/month + €0.25/connection; free tier (50 connections/month) removed post-acquisition. — [G2 pricing (Oct 2024)](https://g2.com/products/gocardless-bank-account-data/pricing)
- **Tink:** Contact-us pricing only; no published rate. — [Tink pricing](https://tink.com/pricing)
- **Salt Edge:** Custom; no published rate; no confirmed free tier. — [TrustRadius](https://www.trustradius.com/products/salt-edge/pricing)
- **Enable Banking:** Free for restricted mode (own accounts); volume-based pricing with monthly minimum for broader access. — [Enable Banking FAQ](https://enablebanking.com/docs/faq)
- **open-banking.io:** €3/month first account + €1/month each additional (reported August 2026, unverified independently). — [DEV Community cheapest open banking APIs 2026](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)
- **Going direct to banks (without aggregator):** Requires eIDAS QWAC certificate (~€3,000–€8,000/year), making it unviable for hobby projects. — [DEV Community cheapest open banking APIs 2026](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)

### Inferences
- For a single household, the annual cost of open-banking.io would be roughly €36–48/year for 2–3 accounts, comparable to a streaming subscription.
- Plaid's free tier (10 Items) would technically cover a single household, but 200 API calls per product per month is very low for daily sync.

### Gaps
- open-banking.io pricing is unverified by an independent source; check open-banking.io directly.
- Plaid does not publish what happens when a free-tier user exceeds 10 Items or 200 calls; whether the app breaks or they receive a bill is unclear.

---

## Technical Requirements: OAuth, Backend, and CORS

### Takeaway
No production open banking provider can be called safely from a static frontend without a server-side component. All require secret keys or private keys to remain server-side. Supabase Edge Functions is a viable low-overhead backend for the existing app stack.

### Cited Findings
- API keys and long-lived access tokens must stay on the server because they grant real-time financial access; multiple tutorials confirm all bank API calls must happen server-side. — [DEV Community tutorial](https://dev.to/mateitudose/enhancing-finance-experiences-with-open-banking-fam); [Rapidevelopers Plaid guide](https://www.rapidevelopers.com/md/lovable-integration/plaid)
- Enable Banking requires an RSA private key for JWT auth token generation, which "can't be shared with end users." — [Enable Banking FAQ](https://enablebanking.com/docs/faq)
- Mastercard's open banking reference app shows that a Node/Express proxy is needed for CORS, using `http-proxy-middleware`. — [GitHub: Mastercard open banking reference](https://github.com/Mastercard/open-banking-reference-application)
- GitHub Pages is a static-only hosting environment and cannot run a server-side proxy on the same host. — [GitHub Community discussion](https://github.com/orgs/community/discussions/22399)
- The recommended architecture for a React app is: browser → Supabase Edge Function → open banking API → Supabase DB. One developer described a personal finance app where "the client talks directly to Supabase for CRUD and only uses edge functions when it needs to call external services." — [DEV Community finance app](https://dev.to/mateitudose/enhancing-finance-experiences-with-open-banking-fam)
- OAuth redirect flows (used by Dutch banks per Enable Banking's market docs) require a server-side callback URL to receive the authorization code. — [Enable Banking NL market docs](https://enablebanking.com/docs/markets/nl/)
- Supabase's free tier includes 500,000 Edge Function invocations/month, which is more than sufficient for a single household syncing daily. — Supabase's public pricing (from training data; verify at supabase.com/pricing)

### Inferences
- The existing app stack (React + Vite on GitHub Pages + Supabase) is well-suited to this architecture: add 2–3 Supabase Edge Functions to handle bank API calls, token storage, and scheduled syncs.
- The OAuth redirect from the bank back to the app poses a small challenge with GitHub Pages, since the redirect URI must be a fixed URL. The existing app URL (`https://alfendirk-ctrl.github.io/huishoudboekje/`) would work as the redirect target if configured with the provider.

### Gaps
- It was not confirmed whether any EU open banking provider explicitly allows the GitHub Pages domain as a registered redirect URI for OAuth, or requires a custom domain.
- Supabase Edge Function invocation limits on the free tier were not independently verified in this research.

---

## Can It Work Client-Side Only?

### Takeaway
Production open banking APIs cannot be used safely from a static frontend alone. Any approach that works client-side either uses only the app developer's own accounts (Enable Banking restricted mode via a widget), or exposes credentials in the browser, which is a security risk.

### Cited Findings
- All production open banking API keys must stay server-side; exposing them in a browser client would allow any visitor to make calls against the developer's quota and access linked accounts. — [Rapidevelopers Plaid guide](https://www.rapidevelopers.com/md/lovable-integration/plaid)
- Enable Banking's UI widget approach uses a whitelisted web origin to allow in-browser widget embeds, but the RSA private key must still reside on a server. — [Enable Banking FAQ](https://enablebanking.com/docs/faq)
- An open-source self-hosted MCP server for personal bank accounts uses Enable Banking and is designed for personal infrastructure only, not a hosted product. — [GitHub: EU-Open-Banking-MCP](https://raw.githubusercontent.com/cver-me/EU-Open-Banking-MCP/main/README.md)

### Inferences
- A fully client-side approach is not viable for production. Even Enable Banking's free restricted mode still requires a backend for JWT signing.
- The minimum backend for this app would be one or two Supabase Edge Functions: one to initiate the OAuth flow and one to exchange the code for tokens and fetch transactions.

### Gaps
- None; this question is well-answered by multiple consistent sources.

---

## Data Formats Returned

### Takeaway
EU open banking APIs generally return normalized JSON transaction objects with standard fields (amount, date, description, counterparty IBAN/name, remittance info). Enriched merchant data and categorization vary by provider; Tink has the most sophisticated categorization, GoCardless/Nordigen provides raw PSD2 data with minimal enrichment.

### Cited Findings
- Rabobank, ING, and ABN AMRO return data in PSD2-compliant format via the Berlin Group NextGenPSD2 standard; most aggregators normalize this into their own JSON schema. — [Enable Banking NL market docs](https://enablebanking.com/docs/markets/nl/)
- GoCardless Bank Account Data returns transaction objects with: `transactionId`, `bookingDate`, `valueDate`, `transactionAmount` (amount + currency), `debtorName`, `debtorAccount`, `creditorName`, `creditorAccount`, `remittanceInformationUnstructured`. — [GoCardless developer docs (from training data, verify at developer.gocardless.com)]
- Plaid's transaction objects include merchant name, merchant category code (MCC), and category labels derived from Plaid's own enrichment layer, in addition to raw bank fields. — [Plaid transaction docs (from training data, verify at plaid.com/docs)]
- Tink provides the most detailed enrichment: normalized merchant name, logo, coordinates, and a hierarchical category taxonomy. — [Tink blog](https://tink.com/blog/open-banking)
- Dutch bank descriptions for direct debits often contain structured remittance info (SEPA-format), which aids classification but can also contain noise. — Inference from familiarity with Rabobank CSV format.

### Inferences
- For the existing app's `classifyTx()` and `kwMatch()` logic, raw PSD2 data (counterparty name + remittance info) from Enable Banking or GoCardless would be sufficient inputs — the same data that Rabobank CSV exports provide.
- Switching from CSV import to API would not eliminate the need for classification logic; it would only remove the manual download step.

### Gaps
- No Enable Banking transaction object schema was directly verified in this research; check enablebanking.com API reference for exact field names.
- No data on how structured Dutch bank descriptions are across providers (some may strip or truncate the remittance info).

---

## Consent/Regulatory Requirements (PSD2 AIS License)

### Takeaway
Building an AISP (Account Information Service Provider) for other users requires either an AISP registration or using a licensed aggregator that holds the license on your behalf. For a purely personal, single-household app that only reads the developer's own accounts, the regulatory burden is likely minimal — but this is an inference, not a confirmed legal position.

### Cited Findings
- Under PSD2 Article 33(1), AIS-only providers must register with their national regulator; full authorisation is not required. There is no initial capital requirement; professional indemnity insurance is mandatory. — [Crassula AISP guide](https://crassula.io/guides/aisp/)
- Registration and licensing requirements in PSD2 apply to businesses offering account information services to end users (customers), not to individuals accessing their own accounts. — [Crassula AISP guide](https://crassula.io/guides/aisp/); [Open Banking AISP wiki](https://wiki.private.law/en/open-banking-aisp-pisp)
- Using a licensed aggregator (Plaid, Tink, Enable Banking, etc.) means the aggregator holds the AISP license; the app developer only needs to comply with the aggregator's terms of service. — [Plaid blog on AISP](https://blog.plaid.com/aisp)
- Going direct to bank APIs without an aggregator requires an eIDAS Qualified Website Authentication Certificate (QWAC), costing approximately €3,000–€8,000/year. — [DEV Community cheapest open banking APIs 2026](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab)
- Dutch banks (ING, Rabobank, ABN AMRO) support PSD2 open banking; the Dutch payments association (Betaalvereniging) oversees the framework in the Netherlands. — [Betaalvereniging open banking](https://www.betaalvereniging.nl/en/knowledge-base/european-legislation/open-banking/)

### Inferences
- For this hobby app (one household, using an aggregator), no AISP registration is needed. The aggregator holds the license; the developer just builds on top of the aggregator's API under a developer agreement.
- If the app were to be shared with other households, an AISP registration with DNB would likely become required. This is a meaningful constraint on future scaling.

### Gaps
- No authoritative Dutch/DNB guidance was found on whether a private individual accessing only their own accounts via a PSD2 aggregator requires any registration. A legal opinion or DNB inquiry would be needed to confirm.

---

## Simplest Path for a Single Household (Hobby App)

### Takeaway
The simplest practical path is to use Enable Banking's free restricted mode with Supabase Edge Functions as the server component. This requires no ongoing subscription, works with Dutch banks (ING, Rabobank, ABN AMRO), and fits the existing app stack. If multiple bank accounts or households need connecting, open-banking.io (~€3–4/month) is the cheapest paid option, but should be independently verified.

### Cited Findings
- Enable Banking's free restricted production mode allows accessing only personally linked accounts; a Firefly III integration guide uses this exact approach for a personal finance importer. — [Firefly III docs](https://docs.firefly-iii.org/tutorials/data-importer/eb/)
- open-banking.io is cited as €3/month per first account, €1/month per additional, with no per-call fees, targeting indie builders. — [DEV Community cheapest open banking APIs 2026](https://dev.to/johnfrandsen/the-cheapest-open-banking-apis-for-small-businesses-and-indie-builders-in-2026-5cab) (**author conflict of interest: works on open-banking.io**)
- Plaid's free tier (10 Items, 200 calls) is available without a sales call and covers Dutch banks, but the call limits are very low for daily syncing. — [Plaid EU pricing](https://plaid.com/en-gb/pricing/)
- 34 open banking aggregators cover the Netherlands, so there are fallback options if the first choice does not work out. — [Open Banking Tracker: Netherlands aggregators](https://openbankingtracker.com/country/netherlands/aggregators)
- The recommended architecture for a React + Supabase app is: browser → Supabase Edge Function (server-side token handling) → bank API → Supabase storage → React frontend. — [DEV Community finance app](https://dev.to/mateitudose/enhancing-finance-experiences-with-open-banking-fam)

### Inferences
- **Recommended path for this app:**
  1. Start with **Enable Banking** free restricted mode + **Supabase Edge Functions** (zero ongoing cost, covers personal accounts at ING/Rabobank/ABN AMRO).
  2. If Enable Banking's free tier becomes too limiting, migrate to **open-banking.io** (~€4/month for 2 accounts) or **Plaid's free tier**.
  3. Continue to maintain the existing CSV import as a fallback for banks not covered or during API outages.
- The existing `parseRabobank()` and `classifyTx()` logic in `src/App.jsx` can be reused with API data since the fields are equivalent (counterparty name, description, amount, date).
- Adding 2 Supabase Edge Functions (one for OAuth init, one for token exchange + transaction fetch) and a background sync Edge Function or cron is sufficient backend for this use case.

### Gaps
- open-banking.io's Netherlands coverage (specifically Rabobank and ING) was not independently verified; check open-banking.io directly before committing.
- Whether Enable Banking's free restricted mode works with Rabobank (as opposed to only ING and ABN AMRO) was not confirmed in this research.
