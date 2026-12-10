# MemeLand Performance Methodology — Proposal v0.1

**Status:** DRAFT — OWNER APPROVAL REQUIRED  
**Scope:** design contract for performance records, calculation, review, correction, and public reporting  
**Effective date:** not set; this proposal is not an active calculation policy  
**Publication gate:** closed. No performance figure may be calculated for public display or published under this proposal until the owner approves the methodology and the implementation passes its acceptance tests.

## 1. Purpose and non-negotiable principles

MemeLand must publish performance only when a reader can identify what was measured, which records were included, how values were calculated, what costs were deducted, and what the result does not represent.

The system must:

1. Preserve every issued record, source observation, revision, review decision, correction, and revocation as attributable history.
2. Keep actual execution, paper/signal outcomes, and backtest/simulated results in distinct populations. Never blend simulated results into actual results or imply that a signal price movement is an account return.
3. Calculate every published value from validated source facts using a versioned, deterministic methodology and exact decimal arithmetic.
4. Include all records that meet the published inclusion policy. No selective removal of losing, terminated, cancelled-after-issue, or otherwise inconvenient records.
5. Separate open, closed, cancelled/unfilled, incomplete, and revoked records in both the data model and public disclosures.
6. Block public totals when required inputs are absent, ambiguous, stale, or cannot be independently traced.
7. Make corrections visible and attributable. Never silently overwrite or delete an approved performance record.

This is an internal product methodology proposal, not a claim of GIPS compliance and not a legal opinion.

## 2. What the current repository actually models

The existing PerformanceRecord model contains an instrument, direction, timeframe, entry/exit values, outcome, gross/net return percentages, fees percentage, open/close timestamps, methodology version, creator, reviewer, revocation metadata, revisions, source observations, and source references.

The repository already has:

- PerformanceRecordRevision for append-only version history.
- PerformanceObservation with source system, external reference, raw JSON payload, payload schema version, SHA-256 hash, and observation time.
- SQLite migration `20261210204000_performance_observation_immutability` prevents updates to the observation identity, source system/reference, raw payload, payload schema version/hash, observed time, and creation time, and prevents deleting observations. Only the nullable `performanceRecordId` association can be attached/detached; the captured source evidence itself cannot be rewritten.
- PerformanceRecordSource for source-reference links.
- SQLite lifecycle/value triggers and OWNER/ANALYST permissions.

It does **not** yet have a performance service, write contracts, admin APIs/UI, calculation engine, public DAL, public reporting, or an end-to-end performance workflow.

The current record shape is not sufficient to prove a portfolio return. It does not record execution fills/quantities, the capital denominator, margin mode, contract specification, individual fee/funding events, partial exits, benchmark, or the execution type (actual, paper, or backtest). Entry, exit, and a single fees percentage cannot reconstruct those facts.

The current PerformanceStatus values are DRAFT, IN_REVIEW, APPROVED, and REVOKED; there is no PUBLISHED state or publishedAt. The permission policy currently includes both approve and publish for OWNER. Before service implementation, choose one unambiguous meaning: either OWNER approval itself is the public gate, or a separate publication state and timestamp are added. Do not implement two actions that cannot be represented in persisted lifecycle state.

The current externalReference uniqueness on PerformanceRecord is global, while raw observations are unique by (sourceSystem, externalReference, payloadSha256). This needs reconciliation before import: the same external ID may be valid in two distinct source systems.

## 3. Proposed V1 scope: a verified record ledger, not an account-return claim

### 3.1 Record classes

Add an explicit, immutable record class:

- ACTUAL_EXECUTION: supported by execution-level evidence such as exchange fills or a reconciled execution export.
- PAPER_SIGNAL: a published signal tracked against predeclared entry/exit rules but not represented as a filled account position.
- BACKTEST: a result generated from historical data or a model simulation.

The public page must show these classes separately. The actual-execution summary must contain only ACTUAL_EXECUTION. Paper and backtest results must be clearly labelled and must never be combined with actual results or linked into one continuous actual track record.

**Proposed launch gate:** keep public actual-execution statistics disabled until execution evidence and all required cost/capital fields are available. If MemeLand chooses to publish paper-signal outcomes first, label the metric as *signal price movement* or *paper-signal outcome*, not account ROI, realised P&L, or portfolio return.

### 3.2 Price movement is not return on capital

If the only verified facts are entry price, exit price, and direction, the only defensible numeric result is directional price movement:

- Long: 100 × (exitPrice / entryPrice − 1).
- Short: 100 × (1 − exitPrice / entryPrice).

This is an unleveraged price-movement percentage relative to entry price. It excludes position size, capital employed, leverage, fees, funding, borrow, spread, execution slippage, liquidation, and account-level cash flows. It must not be labelled net return, ROI, or portfolio performance.

Do not sum or compound trade-level percentages to create cumulative strategy returns. An equal-weighted average of trade percentages, if eventually approved, must be labelled *average per-record result* and must disclose the exact denominator and sample. It is not a portfolio return.

### 3.3 Actual execution and net P&L

An actual-execution result requires execution-level data. The proposed model is event/fill based, not one entry and one exit field:

- Each fill stores side, quantity, price, execution timestamp, venue/source, instrument specification, and external execution reference.
- Fees are separate ledger events with amount and currency. Include trading commissions and any applicable funding, borrow interest, network/gas, or other direct costs.
- Store the fee conversion rate, quote currency, conversion timestamp, and price source whenever a cost must be converted into the reporting currency.
- Store contract type/specification and multiplier. Do not infer linear, inverse, spot, option, or leveraged-token mechanics from a symbol string.
- Define and version the lot-matching/cost-basis rule used for partial closes. Apply it consistently.
- Calculate gross realised P&L from matched fills. Calculate net P&L by deducting eligible costs exactly once. If actual fills already embody spread/slippage, do not subtract the same effect a second time.
- A net return percentage requires a defined denominator. Store the capital base and basis explicitly (for example, allocated initial margin versus entry notional); never use the terms ROI and return interchangeably.

If any necessary data is unavailable, the record may remain a private draft or be displayed only with an explicit incomplete-data status. It must not be included in net performance totals.

### 3.4 Leverage and liquidation

Store leverage, margin mode (isolated/cross/other supported mode), collateral currency, and the capital base used for any return-on-capital calculation. Leverage must come from evidence, not from a guessed default. A directional price move multiplied by a leverage number is not sufficient to establish realised ROI: fees, funding, margin changes, liquidation rules, and collateral movements can materially change the result.

Liquidated positions are closed outcomes and must remain in the record population. Their realised result and loss must not be discarded or replaced by a hypothetical stop execution.

### 3.5 Partial exits and stop changes

Represent each partial close as a separate execution event with quantity, price, time, fee, and evidence. Aggregate only after applying the approved lot-matching and cost-allocation policy. Never overwrite several fills with one untraceable average exit.

Represent every stop/target/entry amendment as a timestamped immutable event containing the prior value, new value, author/source, and reason where available. Keep the originally published terms. An amendment takes effect only from its recorded timestamp; it must not rewrite the historical terms as though they had always existed.

### 3.6 Open, cancelled, and incomplete records

- OPEN: retain and disclose separately. Do not include unrealised P&L in realised/closed totals. Any optional mark-to-market view needs a named price source and mark timestamp and must be clearly labelled unrealised.
- CANCELLED_UNFILLED / expired before a valid fill: retain in the issued-record population, show a separate count, and exclude from closed-trade return and win-rate denominators.
- Cancelled after any fill: it is not an unfilled cancellation; close/resolve the filled quantity using its actual execution events and retain the cancellation event.
- Incomplete or unverified: retain privately with a reason; exclude from public performance calculations.
- REVOKED: never delete. Show a public correction/revocation notice and reason when the record was previously public; exclude it from current approved totals. Preserve the prior revision and audit trail.

The exact status vocabulary should be implemented as explicit enums/events rather than inferred from whether exit or closedAt happens to be null.

## 4. Proposed aggregate reporting policy

For a trade-level ledger, initially publish only metrics whose inputs are complete and whose meaning is unambiguous:

| Metric | Proposed calculation / disclosure |
|---|---|
| Records issued | Count all records issued to the defined population, including later-cancelled and revoked records, with separate status breakdowns. |
| Closed sample | Count verified, closed, non-revoked records in the stated class and period. |
| Wins / losses / breakeven | Report each count separately. |
| Win rate | wins ÷ (wins + losses + breakeven) × 100; state this denominator and show sample size. Cancelled/unfilled and open records are excluded but reported separately. |
| Average / median result | Only after record-level result and denominator are approved; label as per-record statistics, never as portfolio return. |
| Cumulative / annualised return | **Not in V1** unless a fully specified portfolio/capital-allocation ledger exists with time-series equity, overlapping exposure, cash flows, and complete net costs. Never add or compound isolated trade percentages. |
| Risk-adjusted metrics | **Not in V1** until a periodic portfolio return series, sampling frequency, benchmark, and treatment of cash flows are defined and tested. |

Every public summary should show at least: record class, strategy/population definition, reporting currency, start/end timestamps and timezone, number of issued/open/closed/cancelled/revoked/incomplete records, calculation version, fees/cost treatment, leverage/capital-basis treatment, benchmark basis or an explicit statement that no benchmark is used, data limitations, and the latest data timestamp.

Do not annualise an individual trade result. Do not publish a summary for a period with incomplete records or unresolved corrections.

## 5. Benchmark policy

A benchmark must be selected per strategy before results are calculated. Store the benchmark identifier, venue/index/source, quote currency, price series methodology, and the exact aligned start/end timestamps. A benchmark comparison must use the same period and a disclosed calculation basis.

There is no assumed universal benchmark for every asset or strategy. Until a strategy-specific benchmark is approved and data is available, show “no benchmark” rather than choosing a favourable comparison after observing the result. Benchmark-relative or excess-return figures remain disabled in V1 until this policy and tests exist.

## 6. Time, provenance, corrections, and review

- Store event timestamps in UTC. Preserve the source's original timestamp and timezone/offset in the raw observation payload.
- Preserve the original source payload, canonical payload hash, source system, external reference, observation time, and retrieval/ingestion time.
- Make ingestion idempotent. Exact replay of the same source observation must not create another record or alter a prior result. A changed payload creates a new observation/revision and is reviewed; it must not silently overwrite an approved record.
- Each approved record references an immutable methodology version and the exact calculation input/output snapshot.
- Require an Analyst or Editor-equivalent authorised creator to submit. An independent OWNER who did not create the record must review/approve it. The author cannot approve their own record.
- A correction to an approved record creates a new revision and a visible correction event. A revocation requires a reason, actor, timestamp, and audit event.
- Public statistics are calculated from the approved, non-revoked population only. Drafts, in-review items, malformed payloads, and incomplete records are excluded at the public DAL, not merely hidden in the UI.

## 7. Exact decimal storage proposal for SQLite

The original Prisma fields used `Decimal`, which mapped to SQLite `DECIMAL` and therefore SQLite `NUMERIC` affinity. Numeric-looking strings could be coerced to INTEGER or REAL; SQLite's documented text-to-REAL conversion preserves only about 15.95 significant decimal digits, and binary64 values are approximate. A decimal library cannot recover precision that was already lost by storage.

**Storage foundation implemented on `main`:**

- The five existing `PerformanceRecord` fields (`entry`, `exit`, `grossReturnPct`, `netReturnPct`, `feesPct`) now use Prisma `String`, which maps to SQLite `TEXT`.
- Migration `20261204210000_performance_decimal_text` rebuilds the parent table, copies the current stored values as text, recreates indexes and validation/lifecycle triggers, and preserves dependent revision and observation rows.
- The integration test checks the dependent rows, a clean foreign-key check, TEXT storage types, and byte-for-byte write/read preservation of a value with more than 16 significant digits.
- CI run `47369389106` passed this migration with `db:deploy`, zero Prisma-visible drift, typecheck, lint, test suite and production build.

This migration preserves the value SQLite currently stores. It **cannot restore precision already lost** when an earlier DECIMAL/NUMERIC value was coerced to REAL. The repository handoff says there has been no production deployment; before applying this migration to any non-CI database, confirm whether it contains records and take a verified backup.

**Input-validation foundation implemented, but not connected to a performance write API:**

`src/modules/content/performance-contracts.ts` now exports canonical, positive, and non-negative decimal-string schemas. The canonical schema rejects exponent notation, whitespace, leading plus signs, redundant leading/trailing zeros, negative zero, and non-decimal strings. Technical safety ceilings are 96 characters total and 64 fractional digits; these are parser limits, not investment-methodology or instrument precision decisions. Unit tests cover malformed values and exact string preservation, including values with more than 16 significant digits.

**Remaining exact-decimal requirements before performance ingestion:**

1. Add field-specific write contracts that apply positive/non-negative/signed validation to the correct fields and validate instrument/contract-specific precision only after supported markets and instruments are approved. The shared primitive is not yet wired to any API.
2. Parse and calculate on the server with an arbitrary-precision base-10 decimal library using string inputs. Never pass through JavaScript `number`.
3. Serialize outputs back to canonical decimal strings. Round only at a named display/reporting boundary using an explicit rounding mode; preserve the unrounded calculation result and calculation version.
4. Do not use SQLite numeric operators or lexical TEXT comparisons for monetary/price arithmetic. Perform exact arithmetic in the server calculation layer.
5. Add integration tests for field-specific sign/range rules, duplicate ingestion, approval boundaries, and public DTOs never coercing decimals to JavaScript `number`.

The existing `feesPct` field is not sufficient as the long-term source of truth. Preserve fee amount, fee currency, fee type, and conversion evidence as ledger events; any percentage is a derived display value with an explicit denominator.

## 8. Legal/standards boundary

Use the following as design references, not as a claim that MemeLand is compliant with any standard or is within the scope of any particular financial regulation:

- CFA Institute Standard III(D) says communicated investment performance should be fair, accurate, and complete. Its guidance highlights full disclosure of simulated results, gross/net/after-tax basis, terminated accounts, and records supporting the calculation.
- GIPS is a voluntary performance presentation framework with a defined scope. CFA Institute states that only investment management firms and asset owners managing assets on a discretionary basis and competing for business may claim GIPS compliance. MemeLand must not claim GIPS compliance unless applicability and every applicable requirement are independently established.
- The SEC Marketing Rule FAQ applies to investment advisers subject to the U.S. rule. Its guidance on gross/net presentation is a useful conservative reference: when both are shown, use the same time period and return methodology and make the comparison clear. Applicability to MemeLand must not be assumed.
- MiCA Article 7 applies to specified crypto-asset marketing communications relating to public offers/admission to trading and requires them to be clearly identifiable, fair, clear, not misleading, and consistent with a required white paper. It is not a blanket conclusion about every research article or editorial page.

Obtain qualified legal review for the actual operator, services, audience, jurisdictions, distribution channels, and whether any content constitutes a regulated financial promotion or crypto-asset marketing communication before production publication.

## 9. Owner decisions required before implementation

The following must be explicitly approved or changed by the owner:

1. **V1 population:** actual executions only, paper signals only, or both in separately labelled populations? Backtests remain separate.
2. **Supported instruments:** which spot/derivative/contract types and venues are in scope? Which are explicitly unsupported?
3. **Return basis:** should V1 show price movement only, realised net P&L, return on entry notional, return on allocated margin, or more than one clearly separated measure?
4. **Costs:** which commissions, funding, borrow, spread/slippage, network, and conversion costs are mandatory? Which evidence is required?
5. **Partial fills:** approve a lot-matching/cost-allocation convention and event model.
6. **Amendments:** define how published entry/stop/target changes affect the record and reader-visible history.
7. **Open/cancelled/revoked:** approve the population and public disclosure rules in Sections 3.6 and 4.
8. **Benchmark:** choose a benchmark per strategy or explicitly launch without benchmark-relative claims.
9. **Time reporting:** confirm UTC as storage basis and the public display timezone.
10. **Publication gate:** confirm whether independent OWNER approval is the public gate or a separate publication action/state is required.

Until these decisions are recorded, implementation may proceed only on non-policy foundations (exact storage, provenance, immutable events, security boundaries, validation infrastructure). Calculation formulas, aggregate metrics, and public performance reporting remain blocked.

## 10. Acceptance gates for the implementation phase

- Exact decimal TEXT storage migration has passed fresh-SQLite CI replay, foreign-key/dependent-row checks and a >16-significant-digit round-trip test. Shared canonical decimal-string validators and malformed-input tests pass; field-specific API wiring and calculation remain pending. Any non-CI database still requires a verified pre-migration backup and explicit data-preservation check.
- No use of JavaScript number, SQLite REAL, or SQLite numeric affinity occurs in the calculation path.
- Actual, paper, and backtest populations cannot be merged by query or UI.
- Fills, partial closes, fees, funding, amendments, and cancellations are represented as immutable evidence-backed events.
- Duplicate import, altered replay, approval bypass, self-approval, unauthorized correction, hidden losing/cancelled record, and revocation leakage have negative tests.
- A published figure can be reproduced from the exact approved input snapshot and methodology version.
- Draft, in-review, incomplete, and revoked data cannot inflate public totals.
- Public page discloses sample size, period, class, costs, leverage/capital basis, benchmark, and limitations.

## References

- [CFA Institute — Standard III(D): Performance Presentation](https://www.cfainstitute.org/standards/professionals/code-ethics-standards/standards-of-practice-iii-d)
- [CFA Institute — Overview of the GIPS Standards (2026)](https://www.cfainstitute.org/insights/professional-learning/refresher-readings/2026/overview-of-the-global-investment-performance-standards)
- [SEC — Marketing Compliance Frequently Asked Questions](https://www.sec.gov/rules-regulations/staff-guidance/division-investment-management-frequently-asked-questions/marketing-compliance-frequently-asked-questions)
- [ESMA — MiCA Article 7: Marketing communications](https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/mica/article-7-marketing-communications)
- [Prisma ORM v7 — SQLite type mappings](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/sqlite)
- [Prisma ORM v7 — Decimal type mapping](https://www.prisma.io/docs/orm/v7/reference/prisma-schema-reference)
- [SQLite — Datatypes and type affinity](https://www.sqlite.org/datatype3.html)
- [SQLite — Floating point numbers](https://www.sqlite.org/floatingpoint.html)
- [decimal.js — Arbitrary-precision decimal arithmetic](https://github.com/MikeMcl/decimal.js/)
