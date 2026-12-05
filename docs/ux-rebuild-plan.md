# MEMELAND Public UX Rebuild Plan

**Status:** Active execution plan  
**Branch:** `main` only  
**Plan owner:** MEMELAND project owner  
**Reference:** KarbinFX public Market screenshots supplied on 2026-12-05  
**Source of truth:** `PROJECT.md`, the current database/domain contracts, and verified MEMELAND content

## 1. Purpose

Rebuild the public MEMELAND experience so it feels like a coherent, focused product rather than a collection of introductory pages. Improve information hierarchy, discovery, mobile navigation, content scanning, and the path from public content to a clearly explained Alpha Plus membership.

This is a UX and presentation rebuild first. It must preserve the existing MEMELAND identity, editorial voice, product meaning, routes, data, and security boundaries. It is not a rebrand and not a visual copy of KarbinFX.

## 2. Non-negotiable design and product rules

1. **MEMELAND owns its identity.** Keep the existing near-black / dark-surface foundation, mint accent, restrained gold/violet/danger semantics, MEMELAND wordmark, current product terminology, and its own copy. Do not replace these with KarbinFX's cream/forest-green palette, owl imagery, banner, typography, icons, wording, or card designs.
2. **Reference behavior, not appearance.** The KarbinFX reference is useful for compact content cards, segmented audience tabs, a collapsed filter affordance, date grouping, clear locked-content explanations, one dominant action, and persistent mobile navigation. Translate those patterns into MEMELAND's own component language.
3. **No invented product truth.** Never invent Alpha Plus price, plan duration, benefits, discounts, renewal policy, payment provider, official URLs, support channel, market prices, live status, token data, calls, performance metrics, or member counts.
4. **No fake functionality.** Every visible control must work. If a capability is not implemented or its policy is unknown, explain its current state and do not imply that a purchase/access action is available.
5. **Preserve content and records.** Retain existing Opportunity, Call, article, source, revision, event, and audit records. Prefer additive changes and stable public URLs.
6. **Keep privacy server-side.** Public pages, metadata, sitemaps, related-content queries, and HTML must never reveal Alpha Plus-only content or its identifying private metadata. A locked teaser can only contain explicitly public, owner-approved copy.
7. **Preserve the current technical boundary.** Admin auth is not member auth. Bot VIP data remains in its own system. No direct database sharing, Telegram sync, or cross-system entitlement assumption.
8. **Keep the interface calm.** One page purpose, one primary action, low card density, clear typography, concise labels, meaningful whitespace, progressive disclosure, and restrained motion. Avoid dashboard clutter and excessive visual effects.
9. **Do not assume Persian routes/content are ready.** Keep current English public content intact. Persian/RTL is a planned workstream and must be implemented as a complete localization contract, not by mechanically translating labels or reversing layout.
10. **Accessibility and responsive quality are release criteria.** Keyboard navigation, visible focus, semantic controls, reduced motion, contrast, safe-area spacing, and small-screen behavior must be checked.

## 3. Behavioral patterns extracted from the reference

| Reference pattern | MEMELAND adaptation | Boundary |
|---|---|---|
| Public / premium segmented tabs | Clear Public / Alpha Plus audience switch on Calls | Alpha Plus tab shows only an honest, public-safe access explanation until membership entitlements exist |
| Compact analysis cards | Call cards show symbol, setup, horizon/risk, issue date, short summary and one detail action | No fabricated token logos, live prices, or private metadata |
| Filter icon and expandable panel | Filters stay collapsed until requested | Only persisted fields supported by real public queries may be filterable |
| Date separators | Group content by its real publication/issue date where useful | Dates must use a consistent, explicit timezone/locale policy |
| Locked-content card | Explain that a section is restricted and why membership information is not yet actionable | Never expose the private Call title, thesis, assets, price plan, author notes, or timestamps |
| Fixed mobile bottom navigation | Provide compact mobile access to the actual public destinations | Do not add a dead Profile/Membership tab before those routes work |
| Banner/hero | Keep MEMELAND's existing radar/trading identity and original approved copy/assets | Do not copy the competitor banner, tagline, mascot, or art direction |

## 4. Target public information architecture

Keep existing stable URLs and domain meaning. Improve their navigation and presentation:

- **Home** (`/`): concise brand promise, primary route into Opportunities/Calls, current published content where available, clear trust/risk context.
- **Opportunities** (`/projects`): searchable/scannable directory of published Opportunity profiles; filters only for supported persisted fields.
- **Calls** (`/calls`): audience tabs, optional filters, date-aware compact cards, honest empty states, clear public/private distinction.
- **Call detail** (`/calls/:slug`): original timestamped terms, quote unit, entry/targets/invalidation, risk, source evidence, append-only updates, and links to the related Opportunity.
- **Research & Insights** (`/research`): editorial library with useful category/date/featured hierarchy and low-noise article cards.
- **Research detail** (`/research/:slug`): readable article layout, publication metadata and visible source references.
- **Performance** (`/track-record`): remain non-promotional and non-numeric until methodology and evidence-backed reporting are approved.
- **About / Contact**: retain verified brand truth; do not invent team, contact, social or community details.
- **Membership / Account**: future product surfaces. Build only after the owner confirms the membership source of truth, member identity, plan catalog, checkout, payment verification, renewal/expiry/refund policy, and bot/external integration boundary.

## 5. Workstreams and implementation phases

### Phase 0 — Baseline and product guardrails
**Status: COMPLETE**

- [x] Inspect current `main`, public routes, global styles, page shell, Call/Opportunity DALs, auth boundary, and project control file.
- [x] Inspect the two supplied KarbinFX screenshots as interaction references.
- [x] Confirm that MEMELAND's own identity and content remain authoritative.
- [x] Record this plan before implementation.

**Acceptance:** the plan identifies reusable patterns without transferring the competitor's brand or inventing membership functionality.

### Phase 1 — MEMELAND design system and public shell
**Status: IN PROGRESS — first shared-shell batch implemented; manual viewport, keyboard and admin-style QA remain**

- [x] Add the first shared public styling layer using MEMELAND's existing near-black, dark-surface, mint and semantic accent tokens without rebranding.
- [x] Improve the shared public header and desktop navigation hierarchy while preserving the M mark and wordmark.
- [x] Add a five-destination mobile bottom navigation based only on real public routes, with active-route state.
- [x] Establish the first responsive Home/Calls card layouts and mobile bottom safe-area spacing.
- [ ] Consolidate remaining shared interaction, form, loading, empty, not-found and unavailable states across all public routes.
- [ ] Check that admin screens do not inherit public-only navigation or styles accidentally.
- [ ] Standardize loading, empty, not-found, and unavailable states where existing routes need them.
- [ ] Check that admin screens do not inherit public-only navigation or styles accidentally.

**Acceptance:** existing brand remains recognizable; public routes share a consistent responsive shell; every navigation item resolves to a real route; reduced-motion and focus states remain usable.

### Phase 2 — Home and first-visit journey
**Status: IN PROGRESS — first-visit hierarchy and content destinations implemented; dynamic published-content sections remain**

- [x] Restore a distinct, product-specific Home hierarchy without adding fake live market elements.
- [x] Explain Opportunities, Calls, Research and Performance with the existing MEMELAND positioning and concise copy.
- [ ] Surface recent published Opportunities/Calls only when real records exist.
- [ ] Review empty/loading/unavailable states after the dynamic content sections are introduced.
- [x] Keep two clear discovery actions, with one dominant primary action and a restrained secondary action.

**Acceptance:** a new visitor understands MEMELAND's purpose and can reach the relevant public content in one or two actions.

### Phase 3 — Calls discovery and content UX
**Status: IN PROGRESS — audience tabs, compact cards, UTC date grouping, server-side filters and pagination implemented; filter/viewport QA remains**

- [x] Implement a clear Public / Alpha Plus segmented audience control; Alpha Plus currently displays only generic public-safe copy.
- [x] Keep Public Calls results sourced only from the current public DAL.
- [x] For Alpha Plus, show only a generic public-safe locked/access explanation until server-side member entitlements are implemented.
- [x] Improve compact Call cards using existing summary fields only.
- [x] Group cards by their real issue date, explicitly formatted in UTC.
- [x] Add collapsed filters for symbol, horizon and risk; validate them with Zod and apply them in the server-side public DAL.
- [x] Preserve the existing Call detail context, exact decimal strings, quote symbols, original issue time, invalidation rule, sources and append-only event timeline.
- [x] Add query-preserving pagination and filtered empty/no-match states.

**Acceptance:** public queries never reveal private data; filters are real server-side filters; cards are scannable; details preserve all original trading and audit context.

### Phase 4 — Opportunities and Research content UX
**Status: IN PROGRESS — Opportunities compact cards and server-side filters implemented; Research UX remains**

- [x] Improve Opportunity list hierarchy, card scanning and pagination.
- [x] Add real persisted-field filters for opportunity type and token symbol; filters are Zod-validated and applied in the server-side published-only DAL.
- [x] Keep token identity, chain, contract, thesis, risks, catalysts, sources, updates and related public Calls on details.
- [ ] Improve Research list and article reading experience without changing editorial workflow or source provenance.
- [x] Keep filtered and subsequent Opportunity pages out of indexing; canonical route remains stable.

**Acceptance:** published-only boundaries and stable URLs remain intact; all source/context information remains available and legible.

### Phase 5 — Membership product definition and design
**Status: BLOCKED ON OWNER DECISIONS**

Required decisions before implementation:
- [ ] Confirm which system is authoritative for member identity and subscription entitlement (website, existing VIP bot, or verified external provider).
- [ ] Confirm whether the website needs its own member account and how it safely maps to an existing Telegram/VIP identity, if at all.
- [ ] Confirm actual benefits, audience, plans, prices, currencies, terms, and whether access is time-based.
- [ ] Confirm payment provider, callback/signature verification, idempotency, refunds, cancellation, renewals, grace periods, and failed/duplicate payment handling.
- [ ] Confirm how expiry/revocation is synchronized and how reconciliation works when an external provider is unavailable.
- [ ] Confirm public-safe Alpha Plus preview content and the official membership/support destinations.

After decisions:
- [ ] Design the Membership page and pricing comparison using only approved plans and truthful benefits.
- [ ] Design account, order history, active/expired/pending states, and post-purchase confirmation.
- [ ] Implement a dedicated membership/entitlement module with explicit ownership and audit trail.
- [ ] Implement payment order creation and server-verified payment completion; never activate on a browser redirect alone.
- [ ] Gate private content inside server-side DAL/use cases, not only in UI.
- [ ] Test cross-account, expired, pending, duplicate callback, forged callback, refund, revocation and public data leakage cases.

**Acceptance:** a verified payment produces one auditable entitlement; access changes correctly across active/pending/expired/revoked states; no private content leaks through any public endpoint, metadata, sitemap, cache or HTML.

### Phase 6 — Responsive, accessibility and product QA
**Status: NOT STARTED**

- [ ] Test public routes at narrow mobile, standard mobile, tablet, laptop and wide desktop viewports.
- [ ] Test keyboard-only navigation, focus order, semantic labels, screen-reader landmarks and reduced motion.
- [ ] Verify contrast, long tickers/contracts, text wrapping, empty states and content overflow.
- [ ] Test public/editor/reviewer/owner journeys without weakening current authorization.
- [ ] Run typecheck, lint, unit/integration tests, Prisma migration/drift checks, production build and admin-auth smoke tests.
- [ ] Capture before/after screenshots and record unresolved issues.
- [ ] Verify production headers, analytics/privacy decisions, persistent storage, backup scheduling and restore drill before deployment.

**Acceptance:** all critical journeys work on target viewports; no high-severity accessibility/security regression; CI is green; unresolved launch blockers are explicitly recorded.

## 6. Implementation rules

- Work on `main` only, as requested by the project owner.
- Re-read this plan and `PROJECT.md` before each coherent implementation batch.
- Keep each change set focused: inspect → implement → test → review → update this plan and `PROJECT.md`.
- Never overwrite unrelated changes or use force-push.
- Prefer small shared components and existing server components; add client JavaScript only for real interaction.
- Preserve all current database records, published URLs, content, source links, revisions and workflow behavior.
- Do not begin payment or entitlement schema changes until Phase 5 decisions are recorded.
- Report exact files, commit SHA, CI run and any checks not performed. Do not call a phase complete based only on a successful build.

## 7. Progress log

| Date | Phase | Change | Evidence |
|---|---|---|---|
| 2026-12-05 | 0 | Baseline and reference behavior reviewed; this implementation plan recorded | Repository main inspected; supplied screenshots reviewed |
| 2026-12-05 | 1 | Added a focused Home hierarchy, responsive shared public shell, and real-route mobile bottom navigation while preserving MEMELAND's dark/mint identity | Commits `0c376eb5f4de29cad4a812aa43d30175c31d7702`; CI run `47543934348` passed |
| 2026-12-05 | 3 | Added Public / Alpha Plus audience switch, public-safe generic Alpha Plus panel, compact public Call cards and UTC issue-date grouping | Commit `074e27d8d445c4b27a28ad09992efaf3c5eca90a`; follow-up fix commit `530a73693f93afdb2f1b18288856645192f5fd90`; CI run `47544228667` passed |
| 2026-12-05 | 3 | Added validated server-side filters for symbol, horizon and risk plus query-preserving pagination and filtered empty state | Commits `7082cfd16802593d76969b905a8b2d83567b373c` and `8a6349cc8e823f908bf6c33b0053dc3313551ecd`; CI run `47544688156` passed |
| 2026-12-05 | 4 | Reworked Opportunity cards and added server-side opportunity-type/symbol filters, query-preserving pagination and filtered empty states | Commits `46771e971fa64d61859c6108bf6f8cd79680522a` and `9ebba23bbafaf34443bcb72314471fa19cf09469`; CI run `47545312869` passed (73 tests) |
