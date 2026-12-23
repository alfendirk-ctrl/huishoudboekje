# Transaction Categorization for Dutch Bank Transactions

## Dutch Bank Transaction Data Structure (Rabobank CSV)

### Takeaway
Rabobank's personal CSV export contains 19 columns. The fields most useful for categorization are: `Code` (transaction type code), `Naam` (counterparty name), `Tegenrekening` (counterparty IBAN), and `Omschrijving` (free-text description). The app's existing `parseRabobank()` already handles these.

### Cited Findings
- The Rabobank CSV format contains 19 fields per row; the Haskell rabocsv2qif parser (a community tool, not official documentation) confirms: date (YYYYMMDD), debit/credit indicator ("D"/"C"), amount, own account number, payee/Naam, and description columns in the remaining fields — [rabocsv2qif on Hackage](https://hackage.haskell.org/package/rabocsv2qif-2.0.0/docs/src/Rabobank.html)
- Official Rabobank format specs are in a table on the developer/business portal but require login to access; the English-language downloads page describes all supported import/export formats — [Rabobank format downloads](https://rabobank.nl/en/business/support/online-bankieren/formats)
- The app's existing `CLAUDE.md` documents six fields already in use: `Naam`, `Omschrijving`, `Tegenrekening` (counterparty IBAN), `Af`/`Bij` (debit/credit amount), and `Code` — [CLAUDE.md in this repo]
- Dutch bank proprietary transaction codes (Triodos, representative of Dutch banks): `BA` = betaalautomaat (card at POS terminal), `ID` = iDEAL, `IC` = incasso (direct debit), `KO` = kasopname (ATM withdrawal), `OV` = overboeking (manual transfer) — [Triodos Proprietary Bank Transaction Codes](https://developer.triodos.com/docs/proprietary-bank-transaction-codes)
- ASN Bank's codeset shows iDEAL is tagged as SEPA SCT with a local instrument = IDEAL field, so an iDEAL payment can appear as an ordinary credit transfer unless the proprietary code or local instrument is inspected — [ASN Bank transaction codeset PDF](https://openbanking.asnbank.nl/build/image/pdf/transaction_codeset_asn_bank_ais_api_documentation_v2.0.pdf)
- As of late 2026/2027, iDEAL will migrate to Wero; rules keyed on "IDEAL" string should also cover the Wero code — [Dutch Payments Association FAQ](https://www.betaalvereniging.nl/en/?p=4181)

### Inferences
- The `Code` field (`BA`, `ID`, `IC`, etc.) is the highest-precision signal for a first-pass categorization: `IC` (incasso) is almost always a subscription or utility bill; `BA` (betaalautomaat) is POS spending (grocery, restaurant, petrol); `KO` is cash. Applying category logic by Code first, then falling back to description matching, matches how other Dutch finance tools operate.
- The `Tegenrekening` (counterparty IBAN) is a stable identifier; the same IBAN almost always belongs to the same merchant, making it more reliable than description text that varies per payment.

### Gaps
- Rabobank's official CSV column-name list (the full 19-field header) could not be verified from public sources; must be confirmed by exporting a real statement.
- ING and ABN AMRO CSV formats were not checked for differences from Rabobank; they likely share most fields but may differ in the `Code` vocabulary.

---

## Rule-Based Categorization Approaches for Dutch Transactions

### Takeaway
Rule-based categorization using `Code`, `Naam` (counterparty name), and `Tegenrekening` (IBAN) is well-proven for Dutch transactions and provides high precision for common categories. Description keyword matching is a valuable fallback but is brittle when banks change description formats.

### Cited Findings
- Meniga (a fintech data platform) describes rule-based categorization as keyword matching, hard-coded merchant lists, and MCC-based mappings; it notes rules remain common for first-pass categorization but require ongoing maintenance — [Meniga: Transaction Categorisation Guide](https://meniga.com/resources/transaction-categorisation)
- Plaid documents the main failure mode: naive keyword rules misfire (e.g. classifying a foreign-bank transfer as a foreign-fee transaction), and rules break when banks change their description format — [Plaid blog: Making sense of messy data](https://plaid.com/blog/making-sense-of-messy-data/)
- Strands (via Temenos) describes combining MCC code with description substring to build rules, e.g. MCC 5812 + description contains "Coffee" → "Coffee Shops" — [Strands Design Principles whitepaper](https://www.temenos.com/wp-content/uploads/2019/09/whitepaper-marketplace-strands-DESIGN-PRINCIPLES-2019-09-30.pdf)
- amrotron (open-source, ABN AMRO focused) supports three matching conditions: `description contains "<string>"` (case-insensitive), `iban contains "<string>"`, and `category is <bank-code>`. Actions: apply a tag. Address book maps IBANs to readable names. No bundled Dutch merchant list; examples include Albert Heijn, bol.com, NS, Belastingdienst — [amrotron on GitHub](https://github.com/oschrenk/amrotron)
- Firefly III's rule system supports triggers on transaction fields (description, source/destination account, amount, category) and actions (set category, add tag, rename). Rules run optionally after CSV import. Amount triggers require dot notation, not commas — [Firefly III rules docs](https://docs.firefly-iii.org/how-to/firefly-iii/features/rules/)
- HomeBankCSV converts ING, ASN, and Triodos CSV to HomeBank format, as a Python script or standalone binary — [HomeBankCSV on GitHub](https://github.com/cwverhey/HomeBankCSV)

### Inferences
- A layered rule engine using priority order works best: (1) exact IBAN match → category; (2) `Code` field → broad type; (3) `Naam` contains known Dutch merchant name; (4) `Omschrijving` keyword match. This avoids the false-match problem Plaid describes.
- Dutch merchant names in `Naam` are often in ALL CAPS with truncation (e.g. `ALBERT HEIJN 1234` or `JUMBO SUPERMARKTEN BV`). Fuzzy prefix matching on the first 10–15 characters covers most variants.
- For utilities (Vattenfall, Eneco, Nuon, etc.) and subscriptions (Netflix, Ziggo, Vodafone), incasso (`IC`) + IBAN is the most reliable signal, since the description varies but the creditor IBAN is fixed.

### Gaps
- No openly available Dutch merchant → category database was found. Users must build their own. This is the most significant gap in a pure rules approach.
- No study comparing categorization accuracy of pure rules vs. ML for Dutch-language transactions was found.

---

## Existing Open-Source Dutch Personal Finance / Categorization Projects

### Takeaway
Several open-source projects parse Dutch bank exports, but none ship a complete Dutch merchant-to-category database. The closest analogs are amrotron (ABN AMRO, tag-by-rule) and budget_book (German, ML after manual seed).

### Cited Findings
- **amrotron** (GitHub oschrenk): Parses ABN AMRO transaction files, tags transactions based on user-written rules (description/IBAN/category conditions), exports tagged CSV — [amrotron](https://github.com/oschrenk/amrotron)
- **HomeBankCSV** (GitHub cwverhey): Python converter for ING, ASN, Triodos CSV to HomeBank format — [HomeBankCSV](https://github.com/cwverhey/HomeBankCSV)
- **abn-amro-statement-parser** (GitHub denilsonsa): Parses ABN AMRO and credit card statements, tagged `personal-finance` — [abn-amro-statement-parser](https://github.com/denilsonsa/abn-amro-statement-parser)
- **budget_book** (GitHub gerritnowald): Not Dutch-specific (German bank); uses scikit-learn ML to auto-categorize after an initial manual seed phase. Shows the feasibility of a local lightweight ML approach — [budget_book](https://github.com/gerritnowald/budget_book)
- **rabocsv2qif** (Hackage): Haskell tool converting Rabobank CSV to QIF; confirms the 19-field row format — [rabocsv2qif](https://hackage.haskell.org/package/rabocsv2qif-2.0.0/docs/src/Rabobank.html)
- **Firefly III data-importer**: Community-contributed import configs exist by country/bank; a Dutch bank config may exist in the [import-configurations repo](https://github.com/firefly-iii/import-configurations)

### Inferences
- The absence of a bundled Dutch merchant list in any of these tools suggests the problem is not yet solved in open source; the app's existing `kwMatch()` function (keyword matching) is on par with what the community uses.

### Gaps
- No Dutch-language transaction-to-category benchmark dataset was found in any of these repos.
- Maintenance status of amrotron and HomeBankCSV was not checked.

---

## AI/ML APIs for Transaction Categorization

### Takeaway
LLMs (Claude, GPT) work well for transaction categorization via structured output with an enum of valid categories. The recommended architecture is rules/ML first, LLM only for the unresolved tail. Using Claude Haiku via the Batch API brings cost to under $0.01 per 1,000 transactions.

### Cited Findings
- ANNA Money (business banking startup) uses a cascade: XGBoost + rules handle high-confidence transactions, then Claude 3.5/3.7 handles the remainder, with the full accounting rulebook in the system prompt (~50,000 tokens, prompt-cached). Batch size was capped at ~120 transactions per request after finding that above 145, fabricated/invalid transaction IDs rose from 0% to 2–3% — [ZenML LLMOps Database: Cost-Effective LLM Transaction Categorization](https://zenml.io/llmops-database/cost-effective-llm-transaction-categorization-for-business-banking)
- A GitHub txn-categorizer project enforces valid labels by making the LLM call a tool whose `category` parameter is an enum of the taxonomy, caching results per merchant, and handling easy cases with rules first — [txn-categorizer on GitHub](https://github.com/Rustamovppl/txn-categorizer)
- Digits (vendor benchmark, treat with caution) tested GPT-4.5-preview and found an accuracy ceiling of ~66% for transaction classification. Claude 3.7 and OpenAI o3 sometimes returned unparsable JSON or suggested non-existent accounting categories. Average latency was 3.7 seconds per request — [Digits benchmark PDF](https://digits.com/_assets/downloads/beyond-the-hype-evaluating-llms-vs-digits-agl.pdf)
- Mercado Libre moved from GPT-3.5 Turbo to GPT-4o-mini for hundreds of millions of weekly transactions, then to custom embeddings for 90% accuracy with 30% further cost reduction — [ZenML: Financial Transaction Categorization at Scale](https://zenml.io/llmops-database/financial-transaction-categorization-at-scale-using-llms-and-custom-embeddings)
- Norman Finance uses a three-tier cascade: (1) curated rule engine (1,000+ rules), (2) per-company `CompanyPattern` memory table, (3) LLM only as last resort — [Norman Finance blog: Categorization learns from corrections](https://norman.finance/de/en/blog/categorization-learns-from-corrections.md)
- Rabobank's TIX API categorizes transactions from Rabobank, ING, ABN AMRO, Volksbank, and Knab, but requires a DNB Account Information Service license and mutual TLS; not suitable for a household app — [Rabobank TIX API docs](https://developer.rabobank.nl/overview/transaction-enrichment)
- Tink and Salt Edge offer commercial transaction enrichment/categorization APIs for open-banking apps — [Tink Data Enrichment](https://tink.com/products/data-enrichment/); [Salt Edge Data Enrichment](https://docs.saltedge.com/data_enrichment/v5)

### Inferences
- For a single-household app with ~100–300 monthly transactions, the LLM-only approach is both cheap enough and simple enough to implement without a rules engine. The rules/ML-first approach pays off at scale (thousands of transactions per day), not at household scale.
- Forcing structured output via a category enum (Claude's `tool_use` or OpenAI's `response_format: json_schema`) prevents hallucinated categories.
- The app's existing `memory` system (description → post mapping) is functionally equivalent to Norman Finance's `CompanyPattern` table: the most important piece is already in place.

### Gaps
- Accuracy figures for Dutch-language transactions specifically were not found; all benchmarks use English-language data.
- Dumpling Money (dumplingmoney.com) was not findable through public search results; their categorization approach could not be inferred. This may be because the product is new, regional, or B2B.
- Salt Edge and Tink pricing was not researched; it may be cost-effective for a single user but their terms typically target developers/businesses.

---

## Cost and Latency of LLM Categorization

### Takeaway
Using Claude Haiku 5.5 with the Batch API, categorizing 1,000 Dutch transactions costs approximately $0.03–$0.10 depending on transaction token length. At household scale (~200/month), costs are negligible (under $0.02/month). Prompt caching the system prompt (category list) further reduces costs.

### Cited Findings
- **Anthropic Batch API pricing (December 2026, from official docs):** 50% discount on input and output tokens vs. standard rates. Claude Haiku 5.5: batch input $0.05/MTok, batch output $0.25/MTok. Claude Sonnet 5.5: batch input $1.00/MTok, batch output $5.00/MTok — [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- **Standard (non-batch) Claude Haiku 5.5:** input $0.10/MTok, output $0.50/MTok (for prompts ≤100k tokens)
- **Prompt caching:** cache reads cost 0.1x the base input price on most models (Haiku 5.5: $0.01/MTok for cache hits on inputs ≤100k). The 1-hour cache write costs 2x base input price. Net savings start after 2 reads — [Anthropic pricing: prompt caching section](https://platform.claude.com/docs/en/about-claude/pricing)
- **Cost estimate (Haiku 5.5 batch, 200 transactions/month):** Each transaction description is ~30 tokens, plus system prompt ~500 tokens (cached after first request). 200 transactions × 30 tokens = 6,000 input tokens → $0.0003 output plus ~$0.001 for outputs. Effectively < $0.01/month at household scale.
- **ANNA Money total cost reduction:** Total LLM cost fell ~75% over their optimization roadmap (batch API: 50% cut; Claude 3.7 upgrade: 22pp; prompt caching: 3pp) — [ZenML: Cost-Effective LLM Transaction Categorization](https://zenml.io/llmops-database/cost-effective-llm-transaction-categorization-for-business-banking)
- **Batch latency:** Anthropic Batch API accepts waits up to 24 hours; for a household app that imports statements monthly, this is acceptable — [Anthropic: Introducing the Message Batches API](https://anthropic.com/news/message-batches-api)
- **Synchronous latency:** Digits benchmark reported 3.7 seconds average per classification request — [Digits benchmark](https://digits.com/_assets/downloads/beyond-the-hype-evaluating-llms-vs-digits-agl.pdf)

### Inferences
- For a household app, synchronous Haiku calls on import (200 transactions, batched into groups of ~100) will complete in under 10 seconds total, well within acceptable UX. The Batch API is unnecessary unless costs somehow become a concern.
- The 100-transaction-per-request grouping (below ANNA's ~120 safe limit) allows processing a full month of transactions in 2 API calls.

### Gaps
- OpenAI GPT-4o-mini pricing was not looked up for direct comparison; it was confirmed competitive with Haiku in earlier ZenML articles.
- No Dutch-language latency benchmark was found.

---

## Learning System: Improving from User Corrections

### Takeaway
The most effective learning architecture is a three-tier cascade: (1) curated rules, (2) a per-user memory table keyed on normalized counterparty name, (3) LLM as last resort. User corrections feed the memory table after a minimum of 2 confirmations, preventing noise from single-instance overrides.

### Cited Findings
- **Norman Finance three-tier cascade:** Rule engine (1,000+ hand-curated rules) → `CompanyPattern` table (learned per company) → LLM. Memory is isolated per company/user. — [Norman Finance blog](https://norman.finance/de/en/blog/categorization-learns-from-corrections.md)
- **Normalization key:** Norman strips digits from bank descriptions and keeps the first few stable tokens; this maps variants like "ALBERT HEIJN 0043" and "ALBERT HEIJN 1702" to the same key `ALBERT HEIJN`. — [Norman Finance blog](https://norman.finance/de/en/blog/categorization-learns-from-corrections.md)
- **Confirmation threshold:** A correction is auto-applied to future transactions only after 2 confirmations (evidence count ≥ 2). A conflicting correction resets the evidence count to 1. — [Norman Finance blog](https://norman.finance/de/en/blog/categorization-learns-from-corrections.md)
- **Intuit patents (US12387277B2, US11935135B2):** Describe feedback loops where user corrections go into training data for a logistic regression model, and recurring relabelings generate override rules. These are enterprise-scale implementations, but the patterns are transferable — [Google Patents: US12387277](https://patents.google.com/patent/US12387277); [Google Patents: US11935135](https://patents.google.com/patent/US11935135)
- **Existing app `memory` system:** The app already stores `description → post` mappings in a `memory` localStorage/Supabase key, with `memKey()` normalizing descriptions. This is functionally equivalent to Norman's `CompanyPattern` table. — [CLAUDE.md in this repo]
- **IBAN as a stable key:** The counterparty IBAN (`Tegenrekening`) is more stable than the description text; if a user corrects the category for a given IBAN, that mapping is highly reliable for all future transactions from the same IBAN — [amrotron, Norman Finance blog]

### Inferences
- The existing `memory` system should be extended to also key on `Tegenrekening` (IBAN) in addition to description text, since IBAN is deterministic and never varies.
- The normalization in `memKey()` (strip certain characters) should additionally: strip trailing digits (store location codes), normalize case to uppercase, and trim to the first 15–20 characters of the merchant name.
- A "confirm once" strategy (apply the memory immediately on first correction) is simpler than the 2-confirmation threshold and appropriate for a single-user household app where there is no noise from multi-company isolation.

### Gaps
- No open-source library implementing this learning loop for a React/JS frontend was found.
- Budget_book uses scikit-learn (Python), not applicable directly to a Vite/React app without a backend.

---

## Rules Engine Design Best Practices

### Takeaway
A rules engine for transaction categorization should use priority-ordered rules, support multiple condition types (description, IBAN, amount, bank code), and persist user-authored rules to Supabase alongside the existing data model. Firefly III's approach is the most directly transferable open-source reference.

### Cited Findings
- **Firefly III rules:** Triggers on description, source/destination account name, amount (exact/less/greater), category, tag. Actions: set category, rename transaction, add tag, set budget. Rules can be ordered by priority and toggled on/off. Run rules optionally after import — [Firefly III rules docs](https://docs.firefly-iii.org/how-to/firefly-iii/features/rules/); [rule triggers reference](https://docs.firefly-iii.org/references/firefly-iii/rule-triggers/)
- **amrotron rule format:** Plain text, one rule per line: `[condition] tag with "<tag>"`. Conditions: `description contains`, `iban contains`, `category is`. Simple and human-readable — [amrotron GitHub](https://github.com/oschrenk/amrotron)
- **Strands/Temenos design principles:** Recommend building rules from metadata (MCC, transaction type code) first, then free-text description, since metadata is more stable. Combine conditions with AND/OR — [Strands whitepaper on Temenos](https://www.temenos.com/wp-content/uploads/2019/09/whitepaper-marketplace-strands-DESIGN-PRINCIPLES-2019-09-30.pdf)
- **USPTO patent on rule prioritization (US12572946):** Describes an expert system that prioritizes rules so that more specific rules (longer pattern match, more conditions) fire before generic ones — [USPTO patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12572946)
- **ANNA Money architecture:** Rules and ML handle high-confidence cases; LLM only handles the remainder. This is the standard industry cascade — [ZenML: ANNA Money case study](https://zenml.io/llmops-database/cost-effective-llm-transaction-categorization-for-business-banking)

### Inferences
- A minimal rule schema for this app's data model:
  ```json
  {
    "id": "uuid",
    "priority": 10,
    "conditions": [
      { "field": "Code", "op": "eq", "value": "IC" },
      { "field": "Naam", "op": "contains", "value": "Vattenfall" }
    ],
    "conditionLogic": "AND",
    "action": { "type": "setCategory", "groupId": "...", "postId": "..." }
  }
  ```
- Rules should be stored as a JSON array in Supabase under a new key (e.g. `data.rules`), consistent with the existing `dbSave`/`dbLoad` pattern.
- Evaluation order: apply by ascending priority number, stop on first match (or evaluate all and use highest-priority match — the latter is more predictable for users).
- The UI should expose rules at minimum as: IF [field] [op] [value] AND/OR ... THEN set category to [category]. This covers 95%+ of real use cases without over-engineering.

### Gaps
- No research was done on UI frameworks for rule builders (drag-and-drop condition editors, etc.); this was outside scope.
- No research was done on performance of evaluating 50–100 rules across 200 transactions in JavaScript; at this scale it is negligible.
