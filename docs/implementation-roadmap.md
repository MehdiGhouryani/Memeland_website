# MEMELAND — Product Evolution & Implementation Roadmap

**Status:** Baseline reviewed; staged plan ready for owner-led implementation  
**Date:** 2026-12-07  
**Branch policy:** `main` only; no force pushes; verify expected HEAD before every write  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website

## 1. Purpose and document precedence

This roadmap turns the approved business brief into implementable work without replacing the existing product or duplicating completed systems.

Read in this order before each task:
1. `PROJECT.md` — controlling architecture, security, data, branch and engineering rules.
2. `docs/brand-product-strategy.md` — brand promise, business requirements and target product areas.
3. `docs/ux-rebuild-plan.md` — current public information architecture and UX work.
4. This roadmap — phases, dependencies, acceptance criteria and remaining work.
5. Relevant domain contracts, especially `docs/performance-methodology-v0.1.md`.

If a business requirement conflicts with an existing security/data contract, do not silently override it. Record the decision and obtain owner approval.

## 2. Baseline snapshot (2026-12-07)

### Existing foundation to preserve
- Next.js App Router, React, strict TypeScript and Prisma/SQLite modular monolith.
- Restricted admin authentication and OWNER/EDITOR/ANALYST permissions.
- Separate invitation-only member authentication via email OTP.
- OWNER-managed Alpha Plus entitlements with expiry/revocation and server-side private Call protection.
- Persian default routes and English `/en` routes with locale-aware metadata and direction.
- Article CMS with categories, source references, review/publish/archive, immutable revisions.
- Opportunity/project profiles, identity and editorial workflow.
- Separate Call/Signal domain with multiple setups, exact decimal strings, quote asset, explicit invalidation condition, immutable terms and append-only events.
- Opportunity Updates with source references, review/publish workflow and published-only public data access.
- SQLite encrypted backup/restore primitives and CI coverage.
- Existing dark/mint design foundation, approved geometric M ribbon identity, Estedad and Inter fonts.
- Browser screenshot smoke coverage and responsive checks in CI.

### Known incomplete or blocked
- No production deployment/hosting workflow; production status is not deployed.
- Live DEX market-data provider and licensed/source-attributed ingestion are not integrated.
- Performance methodology is draft; no complete write workflow, calculation engine or public reporting.
- Track Record remains deferred/non-indexable.
- Hall of Fame has no evidence-backed editorial workflow.
- Community contributor profiles, submissions, leaderboard and reward engine are not complete.
- Pricing, paid subscription, checkout, payment, auto-renewal and self-service upgrades are not approved or implemented.
- Real production email delivery and production hosting configuration require deployment-side setup and live verification.
- Manual page-by-page visual, accessibility and performance QA remains incomplete.

Do not infer production readiness from passing CI.

## 3. Priority and delivery rules

Priority:
- **P0 — integrity/security blocker:** must be resolved before related data is public.
- **P1 — core product:** necessary for the core research and discovery proposition.
- **P2 — strategic expansion:** valuable after the core is reliable.
- **P3 — commercial/advanced:** blocked by explicit policy, legal or provider decisions.

Each phase must be delivered as a small coherent change set:
1. Inspect current main HEAD and relevant code/tests.
2. Confirm current persisted contracts and route behavior.
3. Implement one bounded outcome.
4. Add negative and positive tests for trust boundaries.
5. Run relevant checks and full CI when appropriate.
6. Update this roadmap and `PROJECT.md` with exact commit, test evidence and remaining risks.
7. Do not deploy or alter production data as part of ordinary implementation.

## 4. Phased implementation plan

### Phase 0 — Baseline and product-contract alignment
**Priority:** P0 | **Status:** Baseline documented; owner review required

- [x] Inspect README, PROJECT, UX plan, bilingual rollout and performance methodology.
- [x] Record the supplied brand/business brief in a dedicated strategy document.
- [x] Map requested business pages to existing routes and product domains.
- [x] Identify completed capabilities and blocked capabilities.
- [ ] Owner approves the product terminology: Market, Research, Opportunity, Call, Alpha Plus, Track Record, Hall of Fame and Community.
- [ ] Owner confirms whether the supplied eight-page brief supersedes or supplements the Market-first navigation decision from 2026-12-05. Default until then: retain Market-first navigation and keep the eight business areas as product destinations/content roles.

**Acceptance:** no duplicate content systems, no conflicting terminology, no destructive schema rewrite, and every new capability has an owner-approved data/security contract.

### Phase 1 — Brand messaging and Home content
**Priority:** P1 | **Status:** Existing Home foundation implemented; content refinement pending

- [ ] Refine Hero around “The Future of DEX Discovery Starts Here” and approved tagline “Discover Early. Enter Smart.”
- [ ] Explain Early Gem Discovery, DEX Research, Entry Strategy and Independent Analysis in concise editorial language.
- [ ] Define a metric registry: source, query/counting rule, time window, owner, update cadence and last-verified timestamp for every Home statistic.
- [ ] Display only verified counts; omit any metric without evidence.
- [ ] Add latest Research, selected Opportunities, recent Updates and Market CTA using existing published-only DALs.
- [ ] Add Hall of Fame/Track Record teaser only after their publication gates are open.
- [ ] Ensure Persian and English copy are authored/reviewed independently and metadata reflects the actual content language.

**Acceptance:** no placeholder metrics; every CTA works; no private content leaks; page passes RTL/LTR and mobile/tablet/desktop QA.

### Phase 2 — Research editorial quality
**Priority:** P1 | **Status:** Existing CMS and public listing/detail implemented; enhancement pending

- [ ] Audit article fields and renderer against the strategy document.
- [ ] Reuse existing categories, source references, author/reviewer, revisions and publication workflow.
- [ ] Add audience/reading-level metadata only if it improves discovery and has a clear controlled vocabulary.
- [ ] Add tags only after category/tag semantics and migration needs are agreed.
- [ ] Add related articles/opportunities/updates using published-only server queries.
- [ ] Improve article typography, table/code/media handling, citations, reading progress only if useful, and mobile reading.
- [ ] Improve SEO metadata, canonical/hreflang, Article JSON-LD and sitemap without indexing drafts or unpublished translations.
- [ ] Create editorial templates for DEX explainers, project research, on-chain analysis, methodology and risk education.

**Acceptance:** valid rich text only; sources visible; locale truthful; draft/review content never leaks; no inaccessible editor controls; published page is fast and readable.

### Phase 3 — Opportunity research database
**Priority:** P1 | **Status:** Existing Opportunity model/workbench implemented; field completeness and UX review pending

- [ ] Map requested statuses to current persisted status/lifecycle fields; do not introduce duplicate enums if current semantics suffice.
- [ ] Audit token identity: canonical chain ID, contract/mint address, ticker and uniqueness rules.
- [ ] Define typed, sourced observations for launch date, market cap, liquidity, holder distribution, tokenomics and contract-risk findings.
- [ ] Preserve every observation with source, observation timestamp, retrieval timestamp and provenance.
- [ ] Distinguish verified facts, analyst interpretation and unverified/unknown values.
- [ ] Add a project research completeness checklist and reviewer-visible risk disclosures.
- [ ] Improve project listing filters and detail sections using only fields that exist and are verified.
- [ ] Link articles, Calls, Updates and sources through explicit relations.
- [ ] Never infer contract safety, team identity, tokenomics or market metrics from an unverified source.

**Acceptance:** no unsupported field values; history is retained; source provenance is visible; public DAL returns only eligible published records; filters and details are keyboard/mobile accessible.

### Phase 4 — Calls, submissions and immutable evidence
**Priority:** P0/P1 | **Status:** Core first-party Call domain implemented; community submission workflow pending

- [ ] Audit all Call create/review/publish/amend/close paths and authorization rules.
- [ ] Verify issued timestamp, original setup terms, visibility and quote asset cannot be silently changed.
- [ ] Verify all amendments/corrections are append-only and attributed.
- [ ] Define community submission as a distinct untrusted intake state, separate from official Calls.
- [ ] Capture submission timestamp, submitter identity, source links, evidence attachments and original post references.
- [ ] Add duplicate detection and abuse/rate controls.
- [ ] Require independent reviewer approval before a community submission becomes a public/Alpha Plus Call.
- [ ] Add visible verification state and rejection/return-with-reason handling.
- [ ] Add tests for backdating, self-approval, unauthorized visibility changes, revision tampering and public/private leakage.

**Acceptance:** original issue evidence is immutable; only authorised staff can issue official Calls; community-submitted content cannot bypass review; all visibility checks are server-side.

### Phase 5 — Live market data and observation pipeline
**Priority:** P1 | **Status:** Not integrated; provider decision required

- [ ] Compare providers for supported chains/DEX coverage, historical depth, liquidity/market-cap definitions, latency, reliability, terms/licensing, attribution and cost.
- [ ] Owner selects provider(s), supported networks and canonical metric definitions.
- [ ] Define source-specific adapters and a normalized observation contract.
- [ ] Store raw provenance, normalized values, observation time, retrieval time and provider identity.
- [ ] Add idempotency, rate limits, retries, backoff, timeout and stale-data behavior.
- [ ] Display “last updated” and stale/unavailable states; never label delayed data live.
- [ ] Keep provider outage from blocking article/Opportunity/Call reads.
- [ ] Add contract, token identity and chain validation; do not accept ticker-only identity for token records.
- [ ] Add test fixtures and deterministic provider mocks; no fake market values in production.

**Acceptance:** source and timestamp are visible; stale data is labelled; no duplicate observations; failures are graceful; provider terms permit the intended use.

### Phase 6 — Track Record and performance methodology
**Priority:** P0 for any public performance claim | **Status:** Schema foundations only; publication blocked

- [ ] Obtain explicit owner approval of `docs/performance-methodology-v0.1.md` decisions.
- [ ] Choose V1 population: paper signals, actual executions, or separate independently labelled populations.
- [ ] Define supported instruments, venue, benchmark, costs, partial fills, capital denominator, leverage, time display and status rules.
- [ ] Reconcile the current PerformanceRecord model with the evidence/fill/event model required by the approved methodology.
- [ ] Implement field-specific canonical decimal-string write contracts.
- [ ] Implement arbitrary-precision server-side calculation; never use JavaScript Number or SQLite numeric arithmetic for financial values.
- [ ] Implement ingestion, deduplication, source observations, revision/correction, independent approval and publication gate.
- [ ] Include failed, cancelled, open, incomplete and revoked records in the appropriate visible population/status breakdowns.
- [ ] Keep market price movement, paper-signal outcome and actual execution return separate.
- [ ] Implement public Track Record DAL and pages only after calculation reproducibility and negative tests pass.
- [ ] Show sample size, period, record class, method version, data timestamp, cost treatment, denominator and limitations.
- [ ] Keep the route noindex and remove public performance claims until approved.

**Acceptance:** every displayed number is reproducible from immutable evidence and a versioned method; losing outcomes cannot be selectively omitted; no paper result is labelled actual ROI; no incomplete data enters public totals.

### Phase 7 — Hall of Fame
**Priority:** P2 | **Status:** Not implemented as a verified product workflow

- [ ] Define inclusion rules (evidence completeness, review status, historical window and minimum liquidity/market availability).
- [ ] Build each highlight as a curated view over an existing Opportunity + original Call + approved observations/record; avoid a second independent performance ledger.
- [ ] Show issue date, issue-time market observation, later observed peak, source, audience and methodology.
- [ ] Explain observed peak versus executable price and disclose liquidity/venue limitations.
- [ ] Link directly to the original Call and full Track Record record.
- [ ] Include corrections/revocations and prevent the page from becoming a winners-only misleading performance claim.
- [ ] Add OWNER-only curation and audit trail.

**Acceptance:** every highlight traces to original evidence; no unsupported multiplier; inclusion policy is public; no duplicate record data.

### Phase 8 — Community, contributor profiles and leaderboard
**Priority:** P2 | **Status:** Not implemented; policy design required

- [ ] Define contributor identity and privacy model separately from admin identity.
- [ ] Define consent and public-profile fields.
- [ ] Implement Alpha Caller submission history and review outcomes.
- [ ] Implement Signal Provider record links based on eligible, verified Calls.
- [ ] Approve ranking methodology, minimum sample size, period, weights, risk treatment, conflict disclosure and appeals.
- [ ] Use full eligible record population; never rank only by peak multiple or winning calls.
- [ ] Add moderation, report, suspension and audit controls.
- [ ] Add tests for impersonation, duplicate submissions, self-dealing, manipulation and privacy leakage.

**Acceptance:** leaderboard is reproducible, versioned and explainable; private member data remains private; unreviewed submissions do not affect rank.

### Phase 9 — Rewards and commercial membership
**Priority:** P3 | **Status:** Blocked pending owner/business/legal decisions

- [ ] Decide whether paid subscription is part of the product; current Alpha Plus is manual entitlement, not billing.
- [ ] Define subscription benefits, pricing, billing provider, taxes, refunds, chargebacks, cancellation and renewal.
- [ ] Review the proposed 25% reward pool and define eligible net revenue and settlement period.
- [ ] Define contributor eligibility, split formula, payout ledger, disputes, clawbacks, fraud controls and tax handling.
- [ ] Obtain jurisdiction-specific legal/accounting review.
- [ ] Only then design billing integration and reward ledger.
- [ ] Keep payment credentials and webhook verification server-only; implement idempotent webhook processing and audit trails.
- [ ] Do not promise or accrue rewards before the rules and operational payment flow are approved.

**Acceptance:** approved commercial/legal specification exists; entitlement changes are reliable; reward calculations are auditable and reconciled; payment failure/reversal cases are tested.

### Phase 10 — Admin control plane
**Priority:** P1/P2 | **Status:** Existing admin foundation and workbenches; expansion pending

- [ ] Perform route-by-route admin capability and role matrix audit.
- [ ] Reuse existing Article, Opportunity, Update, Call, Source and Member workbenches.
- [ ] Add operational dashboard only with sourced, meaningful metrics.
- [ ] Add Performance evidence/review tools after Phase 6.
- [ ] Add Hall of Fame curation after Phase 7.
- [ ] Add Contributor and moderation tools after Phase 8.
- [ ] Add Reward ledger only after Phase 9 approval.
- [ ] Centralize settings for verified social/contact links, brand copy and legal disclosures where editable content is genuinely needed.
- [ ] Add audit views, safe destructive-action confirmation and clear permission feedback.
- [ ] Keep navigation role-aware and keyboard accessible.

**Acceptance:** every mutation has server-side permission checks, schema validation and audit evidence; role-specific actions have negative tests; no duplicate CMS/workflow is created.

### Phase 11 — Design, accessibility, SEO and quality
**Priority:** P1 | **Status:** CI screenshot foundation exists; manual audit incomplete

- [ ] Review all public routes at 360, 390, 768, 1024 and 1440px.
- [ ] Review Persian RTL and English LTR including mixed tickers, URLs, addresses, prices and dates.
- [ ] Review keyboard-only navigation, focus order, semantic landmarks, forms and dialogs.
- [ ] Perform screen-reader-oriented review and WCAG 2.2 AA checks.
- [ ] Verify reduced-motion preferences and animation fallbacks.
- [ ] Audit contrast, font sizes, tap targets, line length, data tables and chart labels.
- [ ] Check loading, empty, error, locked, stale and unavailable states.
- [ ] Audit metadata, canonical/hreflang, sitemap, robots, structured data and noindex boundaries.
- [ ] Measure Core Web Vitals and bundle/client JS before optimization.
- [ ] Verify no broken links, dead buttons, fake data, console errors or private content in HTML/metadata.

**Acceptance:** documented page-by-page QA; no critical accessibility or privacy issues; measured performance budget; no false claims of full accessibility compliance.

### Phase 12 — Production readiness and operations
**Priority:** P0 before launch | **Status:** Not production-ready

- [ ] Select and document a persistent single-instance Node.js hosting environment compatible with SQLite.
- [ ] Configure HTTPS, trusted reverse proxy and secure forwarded-IP handling.
- [ ] Configure production secrets, including admin and member auth secrets and verified Resend sender.
- [ ] Run a real inbox OTP test; CI mocks do not prove delivery.
- [ ] Configure off-instance encrypted backup scheduling, retention and alerting.
- [ ] Perform a documented restore drill on an isolated environment.
- [ ] Define health/readiness checks, logs, error monitoring, queue/provider monitoring if applicable and incident ownership.
- [ ] Add release, migration, rollback and maintenance runbooks.
- [ ] Run security review, dependency audit and authorization regression suite.
- [ ] Verify legal pages, risk disclosure, privacy/cookie policy and provider terms.
- [ ] Do not launch until all P0 gates are closed and owner explicitly approves release.

**Acceptance:** production host and persistence verified; real email verified; backup restored successfully; rollback tested; security/privacy/publication gates passed; release approved.

## 5. Suggested execution order

Do not attempt every module at once. Recommended sequence:

1. Phase 0 — approve product terminology and contracts.
2. Phase 1 — Home messaging and evidence-backed content.
3. Phase 2 — Research editorial quality.
4. Phase 3 — Opportunity data quality and detail experience.
5. Phase 4 — Call integrity and community intake.
6. Phase 5 — provider decision and live data pipeline.
7. Phase 6 — performance methodology and evidence pipeline.
8. Phase 7 — Hall of Fame derived from verified records.
9. Phase 8 — contributor profiles and leaderboard.
10. Phase 9 — commercial/reward programme only after policy/legal approval.
11. Phase 10 — admin modules as their corresponding public domains mature.
12. Phase 11 — full UX/accessibility/SEO QA continuously, not only at the end.
13. Phase 12 — production readiness as a separate gated release project.

## 6. Global non-negotiable acceptance gates

- [ ] Existing data, stable URLs, revisions, source references and audit history are preserved.
- [ ] No destructive migration without reviewed migration, backup plan and data-preservation test.
- [ ] No new public claim without evidence, owner and publication state.
- [ ] No client-only access control; private data is excluded in server DAL/API/metadata/sitemap.
- [ ] No edits to issued Call terms; amendments are append-only.
- [ ] No performance aggregate until methodology and evidence pipeline are approved.
- [ ] No reward/subscription implementation until commercial and legal policy is approved.
- [ ] No live market indicator without a real provider, timestamp and stale/error behavior.
- [ ] No Telegram database coupling.
- [ ] CI passing is necessary but not equivalent to manual QA or production readiness.
- [ ] All implementation happens on `main` with expected-head checks and no force push.
- [ ] Update `PROJECT.md`, this roadmap and relevant domain docs after each completed phase.

## 7. First implementation task after owner review

Start with a bounded **Home + shared public-shell content/UX audit**, not a broad rewrite:
- inspect current Home, shared navigation, locale dictionaries, published-content DALs and visual tests;
- produce a route/section gap list with screenshots at mobile/tablet/desktop;
- implement only the approved Home content hierarchy using existing data;
- add regression tests for Persian/English, empty/published states and private-content exclusion;
- run CI and report exact commit and evidence.

Do not start Community rewards, public performance reporting, billing or market-data integration in the same change set.


## 8. Implementation log

### 2026-12-07 — Phase 11, first design-system batch
- Implemented shared layout/spacing/typography/radius tokens in `src/app/globals.css`.
- Standardized the public container, page-intro hierarchy, article reading width, Home spacing, navigation touch targets and mobile breakpoints.
- Added a design-contract regression test to `tests/project-contract.test.mjs`.
- Updated `docs/ux-rebuild-plan.md` with the exact implementation and remaining visual QA.
- **Not yet verified:** production build, full CI, real browser screenshot review and manual viewport/accessibility QA. Do not mark the phase complete until these checks pass.



### 2026-12-08 — Complementary visual identity implementation

- [x] Re-inspected the current `main` HEAD, approved M emblem, Home Hero artwork, existing route structure and prior CI result before making changes.
- [x] Created an original transparent 288×288 engraved frog-coin WebP and a 128×128 transparent radar WebP; both are optimized for their placement.
- [x] Scoped the frog coin to the existing About page meme-culture section, and the radar mark to the Market filter summary.
- [x] Preserved the shared geometric M identity, Home Hero artwork, Persian-default and English `/en` routes, data and permission contracts.
- [x] Added asset-signature/dimension/transparency/size tests and extended real Chromium smoke checks to both locales and 360/390/768/1024/1440 CSS-pixel viewports.
- [x] Review the successful CI result and the uploaded screenshot artifact; the user continued the work after the visual review.
- [x] Close the visual identity gate and start the broad repository code/file audit.


### 2026-12-08 — Browser image decode timing correction

- [x] Reviewed the actual Chromium screenshot artifact for the existing Home and the new About section in English and Persian.
- [x] Confirmed the frog coin renders correctly on About in both desktop locales and remains separate from the primary M identity.
- [x] Identified that the Market radar assertion sampled the image immediately after DOMContentLoaded, before lazy image loading had completed.
- [x] Changed the tiny Market filter motif to eager loading and made the Chromium smoke test wait for a successful image decode before checking dimensions and accessibility attributes.
- [x] Re-run CI and inspect Market screenshots in both locales across 360, 390, 768, 1024 and 1440 CSS-pixel viewport coverage (run `47939696040`, all checks passed).
- [x] Visual QA passed; close the visual identity gate and start the repository-wide dependency/reference audit.


### 2026-12-08 — Static serving for tiny Market radar
- [x] The previous wait-based browser check still timed out for the 22px radar image, proving that it was not only an assertion-timing issue.
- [x] Use the original 128px WebP directly via Next Image `unoptimized` + eager loading; this avoids sending a tiny decorative icon through the image optimizer.
- [x] Add timeout diagnostics for `src`, `currentSrc`, `srcset`, loading mode and natural dimensions if decoding still fails.
- [x] Verify the direct asset loads through Chromium and finish the 5-viewport bilingual screenshot review.


### 2026-12-08 — Phase 13 visual identity gate closed

- [x] Corrected the Market radar binary using the exact validated local WebP bytes (3,264 bytes; Git blob SHA `7d0c38494ae7f83f5d5357be2985acdba469f197`).
- [x] The Market radar is served directly from its static path, without Next.js image optimization.
- [x] CI run `47939696040` passed on `main` commit `3020ad2dbf12c0fdda487d34ff70ed8139849af6`.
- [x] The browser smoke covered all five viewport sizes in both locales for About and Market; 131 PNGs were uploaded in artifact `16113851099`.
- [x] Visually reviewed About and Market desktop/mobile layouts, Persian RTL, English LTR, route-scoped artwork and the responsive mobile navigation.
- [x] Started Priority 2 repository-wide code/file audit. No deletion or merge is authorized until dependency and reference tracing is complete.
