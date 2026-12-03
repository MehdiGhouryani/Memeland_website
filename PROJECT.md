# MEMELAND — Project Control File
> Single source of truth for every AI model, developer, and future chat. Read this file before changing code. Update it with every meaningful implementation task. Keep it concise, factual, and current.

**Last updated:** 2026-12-03  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Default branch:** main  
**Product:** Independent, English-first digital-asset research website  
**Current phase:** Foundation hardening  
**Verified status:** Initial Next.js app and public page shells exist. GitHub Actions run 47111999220 passed on commit `accc4e8` (install, Prisma generate, typecheck, lint, tests, production build). No production deployment, live database, admin authentication, or bot integration exists.

## 1. Product outcome

Build a credible research publication and content platform for MEMELAND. Earn trust through useful research, transparent methodology, careful risk disclosure, and verifiable records—not aggressive VIP or signal sales.

**MVP public:** Home, Research, Article, Projects, Project detail, Track Record, Methodology, About, Contact, legal/risk disclosures.  
**MVP admin:** Secure sign-in, editorial workflow, project updates, performance review/approval, roles, audit trail.  
**Language:** English first; Persian later.  
**Out of scope:** Telegram bot rewrite, trading/execution, exchange connections, public accounts, subscriptions/payments, wallet connection, live market data.

## 2. Non-negotiable engineering rules

1. Small surface area: no document sprawl, speculative abstractions, unnecessary packages, or duplicate sources of truth.
2. This file governs the project. Every model must read it first and update status, decisions, risks, and next task after meaningful changes.
3. One task per change set: implement, verify, summarize. Avoid unrelated edits and mass rewrites.
4. No fake content: never invent people, credentials, testimonials, project coverage, contact details, or performance results. Label previews clearly.
5. No silent claims: report only checks actually run. Distinguish implemented, verified, and pending.
6. Comments are rare and short. Explain why only when it is not obvious; never narrate what code does.
7. Strict TypeScript; validate all external/admin input at trust boundaries.
8. Server by default: React Server Components; add client JavaScript only for real interaction.
9. Security by default: least privilege, server-only secrets, deny-by-default authorization, explicit publication approval, audit sensitive admin actions.
10. Database changes use committed, reviewed migrations; never use schema push in production.
11. Bot isolation: website never reads bot SQLite, mounts bot storage, or shares bot credentials.
12. No premature complexity: start as a modular monolith; add queues/services only for measured needs.
13. Prefer explicit, boring, well-supported patterns over clever abstractions; every abstraction must remove real duplication or enforce a rule.
14. Keep dependencies minimal, pinned by a committed lockfile, and justify every new runtime dependency.
15. CI is the quality gate: deterministic install, formatting/lint, typecheck, unit/integration tests, production build, and security/dependency checks as appropriate.
16. Test behavior and trust boundaries, not implementation details; critical authorization and publication rules require negative tests.
17. Fail safely: validate configuration and external input at boundaries, return non-sensitive errors, and never leak secrets or internal stack traces.
18. Measure before optimizing; avoid speculative caching, premature services, and unnecessary client-side JavaScript.

## 3. Product and design direction

**Positioning:** independent digital-asset research and market intelligence.  
**Visual direction:** dark premium, restrained, editorial, high-trust. Avoid casino/crypto-hype aesthetics.

### Reference studies — principles, not copies
- Stripe: disciplined typography, consistent spacing, deliberate hierarchy. https://stripe.design/
- Linear: restraint, precision, clear information hierarchy, low-noise interaction. https://linear.app/
- Coinbase Institutional: research taxonomy, publication cadence, institutional credibility, context around market data. https://www.coinbase.com/institutional/research-insights
- Next.js / Vercel: performance, accessibility, security, observability and release discipline. https://nextjs.org/docs/app/guides/production-checklist and https://vercel.com/docs/production-checklist

Adapt the principles; keep MEMELAND's own identity. Do not copy layouts, text, assets, or proprietary systems.

### UX quality contract
- Quiet hierarchy: one clear page purpose, concise copy, one dominant action, and only supporting secondary actions.
- Progressive disclosure: show essential context first; move detail behind clear links or expandable sections only when it genuinely reduces cognitive load.
- Consistency: shared navigation, spacing, typography, controls, content widths, and feedback patterns across routes.
- Responsive by default: mobile navigation and layouts must be deliberately designed, never merely squeezed desktop layouts.
- Accessible by default: semantic HTML, keyboard operation, visible focus, meaningful labels, sufficient contrast, reduced-motion support, and WCAG 2.2 AA as the target.
- Every route needs intentional loading, empty, error, and success states; no fake data or dead controls.
- Keep client JavaScript and visual effects minimal; motion and decoration must never compete with reading or comprehension.
- Validate UX with real viewport checks and keyboard/screen-reader-oriented review before calling a page complete.

### Internationalization and localization contract

- English is the initial default locale; Persian (`fa`) is a planned first-class locale, not an afterthought. Keep locale identifiers centralized and extensible.
- Use locale-aware URL routing (prefer stable locale-prefixed paths such as `/en` and `/fa` when i18n is implemented); preserve the current route when switching language and provide a deliberate fallback for unknown locales.
- Keep user-facing UI strings out of page/component logic. Use typed, namespaced translation dictionaries with a clear missing-key policy; do not scatter inline translations or duplicate page implementations per language.
- Set document `lang` and `dir` from the active locale. Persian must use semantic RTL direction; English must use LTR. Never simulate direction by reversing DOM order.
- Use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start/end`) instead of hard-coded left/right for directional layout.
- Handle mixed Persian/Latin content explicitly: isolate tickers, URLs, wallet addresses, symbols, and numeric values with appropriate bidi-safe markup such as `dir="ltr"` or `<bdi>` where needed.
- Format dates, numbers, currencies, percentages, and pluralized messages through locale-aware APIs (e.g. `Intl`); do not manually concatenate localized strings or assume Persian digits everywhere.
- Keep content identity separate from translations. Articles/projects need stable IDs and locale-specific variants, with an explicit policy for untranslated, draft, reviewed, and published translations. Never silently show one language while labeling it as another.
- Localize metadata, canonical/hreflang links, sitemap entries, search labels, validation/errors, accessibility text, and email/system messages—not only visible page copy.
- Select fonts with Persian glyph coverage and deliberate typography metrics; verify line wrapping, numerals, mixed-script text, and responsive layouts in both directions.
- Add automated locale coverage: route resolution, missing translations, correct `lang`/`dir`, locale switching, metadata, and RTL/LTR visual regression checks.
- Do not add an i18n framework or restructure routes until the implementation phase is approved. First compare maintained options against current Next.js App Router guidance, bundle cost, server-component support, and project needs.

### Content integrity
Every research item needs author/reviewer, publication/update date, source references, scope, and risk/limitation language. Track-record reporting must define methodology before showing aggregate results and state rules for open, closed, cancelled, losing, and revised records.

## 4. Architecture

- Application: Next.js App Router, React, TypeScript.
- UI: Tailwind CSS, shared tokens, small reusable component set.
- Validation: Zod at trust boundaries.
- Database: dedicated managed PostgreSQL for website-owned data.
- ORM: Prisma; SQL migrations committed to Git.
- Runtime: Node.js 22.
- Shape: modular monolith, not microservices.
- Hosting: choose after operational requirements and cost are validated.

### Ownership boundary
Website PostgreSQL owns website admins, articles, projects, revisions, approval state, and audit events. Existing bot SQLite owns bot operational, Telegram, VIP, and subscription data. The systems remain independent. Bot integration is disabled until a separately reviewed adapter and contract exist.

### Future bot integration contract
Dedicated authenticated, versioned HTTPS API; allowlisted read-only fields; explicit public approval; stable event IDs; idempotent ingestion; cursor pagination; retries/backoff; tombstones/revocation; provenance; schema validation; timeouts/rate limits; kill switch. Never import Telegram identifiers, private messages, VIP/payment data, credentials, or internal notes. Bot outage must not take down the website.

## 5. Data and security

- Roles: OWNER, EDITOR, ANALYST. Enforce authorization on every server action/route, not just UI visibility.
- Admin sessions: secure HttpOnly/SameSite cookies, rotation/revocation, strong password hashing, login throttling.
- Audit authentication, role changes, edits, publication, approvals, and imports.
- Public content queries filter published/approved records at the data-access layer.
- Performance records are private by default; approval is explicit and revocable.
- Sanitize rich content before rendering.
- Keep secrets out of Git and browser bundles. No secret uses a NEXT_PUBLIC_ name.
- Before production: CSP, rate limits, CSRF defenses, backups/restore tests, dependency review, monitoring.
- Security verification baseline: OWASP ASVS 5.0 — https://asvs.owasp.org/

## 6. Repository rules

Keep the root readable. Intended layout:

.
├── PROJECT.md                 # only living project plan / handoff
├── README.md                  # short entry point to PROJECT.md
├── .github/workflows/ci.yml   # automated quality gate
├── prisma/schema.prisma       # database schema
└── src/
    ├── app/                   # routes and global styles
    ├── components/            # shared UI
    └── lib/                   # server/shared utilities

Add folders only when real code needs them. Do not create planning documents unless an operational artifact genuinely needs independent ownership.

## 7. Current implementation status

### Verified
- [x] Next.js App Router, React, TypeScript, Tailwind foundation.
- [x] Initial dark visual direction and homepage shell.
- [x] Public route shells: Research, Projects, Track Record, About, Contact.
- [x] Initial Prisma domain schema.
- [x] Health endpoint and environment example.
- [x] Baseline security headers.
- [x] Genuine npm lockfile v3 generated on GitHub Actions and committed as `a7a53f5`; lockfile root dependencies and devDependencies match `package.json`.
- [x] CI uses deterministic `npm ci`; lockfile/manifest consistency is covered by a Node-native contract test.
- [x] GitHub Actions runs dependency install, Prisma generate, typecheck, lint, contract tests, production build; run 47111999220 passed on `accc4e8`.
- [x] Latest baseline CI passed for 1fdd161 (2026-12-03).
- [x] Genuine npm lockfile v3 generated on GitHub Actions (Node 22.23.5 / npm 10.9.9) and committed as `a7a53f5`; lockfile root dependencies and devDependencies match `package.json`.
- [x] Final deterministic CI passed on `fa05d75` (run `47114934986`): `npm ci`, Prisma generate, typecheck, lint, 4 contract tests, and production build. Node `22.23.5` / npm `10.9.9`; 407 packages installed and 414 audited.

### Not implemented / not verified
- [ ] Real PostgreSQL provisioned; migrations generated, reviewed, and applied.
- [ ] Expand automated tests from repository contracts to domain behavior, data-access rules, publication visibility, and authorization (current four Node-native contract tests pass in CI).
- [ ] Production-ready error handling, logging, CSP, rate limiting, CSRF.
- [ ] Full dependency audit clean. Four high-severity findings remain in Prisma 6 CLI's `devOptional` dependency chain (`deepmerge-ts` and `effect`); even `npm audit --omit=dev` reports them. Do not call the audit clean. Prisma 6 is unsupported and must be replaced with maintained Prisma 7 in Phase 1; full audit must pass before database migration.
- [ ] Real CMS and secure admin authentication/RBAC.
- [ ] Real database-backed content; remove all mock editorial content.
- [ ] Track-record methodology and audited import/approval pipeline.
- [ ] Per-route SEO, sitemap, robots, structured data, OG images.
- [ ] Accessibility and responsive visual QA.
- [ ] Bot adapter and data reconciliation (requires separate approval).
- [ ] Deployment, domain, backups, restore drill, monitoring, legal review.

## 8. Decisions and open questions

### Fixed
- Standalone public website; bot is not part of this repository.
- English first, Persian later.
- Dark Premium visual language.
- Custom CMS is part of MVP.
- Separate PostgreSQL database for website.
- Public performance data requires explicit review/approval.

### Open — do not silently assume
- Managed PostgreSQL provider and hosting provider.
- Official domain and verified contact address.
- Actual editorial owners/authors and publication categories.
- Exact bot-side public data fields and event lifecycle.
- Performance calculation policy: fees, leverage, partial exits, stop changes, cancellations, open positions, benchmark.

## 9. MVP delivery roadmap

The MVP is complete only when a real visitor can discover trustworthy research and a permitted editor can safely create, review, publish, update, and revoke it. A green build alone is not product completion.

### Delivery rules
- Execute phases in order. A phase is not complete because its code exists; its acceptance gate must pass.
- Each mission is a substantial, coherent delivery: inspect → design → implement → test → review → update this file.
- Keep changes focused, but do not split one mission into premature micro-tasks or stop at a superficial UI shell.
- Never fabricate editorial content, performance figures, authors, credentials, legal claims, or contact details.
- Use real provider documentation and current cost/operational facts before selecting hosting, database, email, or storage vendors.
- Bot integration remains excluded from MVP and requires a separately approved project.

### Phase 0 — Deterministic engineering foundation
<badge>COMPLETE — CI run 47114934986 passed</badge>

**Goal:** make every later change reproducible and verifiable.

Scope:
1. Generate a genuine `package-lock.json` using the declared Node/npm toolchain; commit it.
2. Switch CI to `npm ci`; verify clean install, production dependency audit, Prisma generation, lint, typecheck, tests, and production build.
3. Review Node/npm versions, `.npmrc`, environment validation, scripts, ignore rules, and CI permissions.
4. Add only high-value repository checks; avoid dependency churn and speculative tooling.

Acceptance:
- Clean checkout installs deterministically with `npm ci`.
- CI passes all build, type, lint, test, and Prisma generation checks.
- Known dependency advisories are classified and explicitly gated before database work; do not claim the full audit is clean.
- No secrets or generated local artifacts are tracked.
- Lockfile and toolchain are consistent.

**Exit artifact:** reproducible repository and verified CI baseline.

### Phase 1 — Product model, data contracts, and database readiness
**Goal:** establish the correct domain before building CMS screens.

Scope:
1. Upgrade the unsupported Prisma 6 toolchain to a maintained stable Prisma 7 release; follow the official migration guide for ESM, Prisma config, generator output, PostgreSQL driver adapter, and connection-pool behavior. Do not adopt Prisma 8 release candidates for production.
2. Define and review entities/relations for AdminUser, Session, Article, ArticleRevision, Category/Tag, Project, ProjectUpdate, PerformanceRecord, Review/Approval, and AuditEvent where justified.
3. Define content lifecycle and invariants: draft, in review, approved/published, archived; explicit approval and revocation.
4. Define stable public slugs/IDs, timestamps, author/reviewer attribution, source references, and publication metadata.
5. Audit `prisma/schema.prisma`; add constraints, indexes, deletion behavior, and ownership boundaries.
6. Choose PostgreSQL and hosting only after comparing current official provider documentation, pricing, region, backups, pooling, limits, and operational needs.
7. Create the first reviewed Prisma migration and a safe seed strategy containing no fake public claims.
8. Document backup/restore expectations and local development setup.

Acceptance:
- Domain rules are documented and reflected in schema constraints.
- Migration is committed and reproducible from an empty database.
- No production schema push; no bot database access.
- Database connection and migration behavior are verified against a real PostgreSQL instance before claiming DB readiness.

**Exit artifact:** reviewed domain model, migrations, and verified database workflow.

### Phase 2 — Visual system and public experience foundation
**Goal:** turn the current page shells into a coherent, high-trust product.

Scope:
1. Study selected editorial/research references and translate principles into MEMELAND's own visual language.
2. Define restrained dark-premium tokens: color, typography, spacing, widths, borders, elevation, focus, motion.
3. Build a small shared set of semantic components: site header/navigation, footer, page container, buttons, links, cards, badges, metadata, form controls, empty/error states.
4. Implement responsive navigation and layouts for mobile, tablet, and desktop.
5. Establish accessible keyboard/focus behavior, contrast, reduced motion, semantic landmarks, and clear interaction states.
6. Preserve RTL-safe CSS logical properties and the future English/Persian locale contract; do not prematurely implement translations.

Acceptance:
- All existing public routes share one consistent visual system.
- No dead links, fake metrics, placeholder claims, or decorative controls pretending to work.
- Responsive and keyboard checks pass on representative viewports.
- Components remain small and reusable; no unnecessary client-side state.

**Exit artifact:** production-quality public shell and reusable design primitives.

### Phase 3 — Public research and project publishing
**Goal:** deliver the core editorial product using database-backed content.

Scope:
1. Implement Research listing, filtering/pagination where justified, and article detail pages.
2. Implement Projects listing and project detail pages with update history.
3. Build server-side data access that exposes only published/approved content.
4. Add content validation, safe rich-text rendering, stable URLs, related content, author/reviewer and source metadata.
5. Implement loading, empty, not-found, and error states.
6. Remove mock editorial data; show honest empty states until real approved content exists.

Acceptance:
- Public pages read from PostgreSQL, not hardcoded/mock arrays.
- Draft, review, archived, and revoked content never leaks through public routes or metadata.
- Slugs, pagination/filtering, invalid input, and missing content behave predictably.
- Content remains readable and responsive on mobile.

**Exit artifact:** functioning public research and project publication experience.

### Phase 4 — Methodology and trustworthy track record
**Goal:** make performance reporting defensible, auditable, and resistant to selective presentation.

Scope:
1. Define the reporting policy before implementing aggregate figures: inclusion rules, fees, leverage, partial exits, stop changes, cancellations, open positions, revisions, benchmark, time zone, and calculation windows.
2. Define the source/provenance and evidence required for each record.
3. Implement private-by-default records and a review/approval/revocation lifecycle.
4. Separate raw imported observations from normalized and publicly approved records.
5. Prevent duplicate imports and preserve immutable history of material corrections.
6. Publish methodology, limitations, and clear risk disclosures beside relevant reporting.
7. If verified performance data is unavailable, show methodology and an honest unavailable state—not invented results.

Acceptance:
- Every public figure can be traced to approved source records and a documented calculation.
- Open, closed, cancelled, losing, revised, and revoked records follow explicit rules.
- Unauthorized or unapproved records cannot affect public totals.
- Negative tests cover leakage, duplicate ingestion, approval bypass, and revocation.

**Exit artifact:** transparent methodology and controlled track-record publication.

### Phase 5 — Admin identity, sessions, authorization, and audit
**Goal:** secure the administrative boundary before exposing content management.

Scope:
1. Implement secure admin sign-in and session lifecycle using a maintained, reviewed approach.
2. Define OWNER, EDITOR, and ANALYST permissions as server-enforced policies.
3. Add secure HttpOnly/SameSite cookies, session rotation/revocation, password hashing, login throttling, and safe error responses.
4. Protect every admin route, server action, and data mutation; UI hiding is not authorization.
5. Add audit events for sign-in failures/success, role changes, edits, approvals, publication, imports, and revocations.
6. Define initial owner provisioning without hardcoded credentials or public self-registration.

Acceptance:
- Anonymous users cannot access admin data or mutations.
- Role checks are enforced at every server trust boundary.
- Session expiry/revocation and login throttling are tested.
- Audit events are attributable and do not store passwords, tokens, or unnecessary sensitive data.
- Critical authorization paths have positive and negative tests.

**Exit artifact:** verified admin security foundation.

### Phase 6 — CMS and editorial operations
**Goal:** enable the team to operate the publication without direct database edits.

Scope:
1. Build admin dashboard with useful status summaries, not vanity metrics.
2. Implement article/category/tag authoring, editing, preview, review, publish, archive, and revision history.
3. Implement project management and project update history.
4. Implement reviewer assignment/approval and clear validation feedback.
5. Implement controlled media handling only if needed: file type/size validation, safe storage, access policy, and metadata.
6. Add performance-record import, validation, duplicate detection, review, approval, correction, and revocation workflows.
7. Make every consequential action auditable and provide recoverable failure states.

Acceptance:
- An authorized editor can complete the editorial lifecycle end-to-end.
- An unauthorized role cannot perform restricted actions, even by direct requests.
- Preview and public publication are separate; drafts are never indexed or publicly accessible.
- Revision history and audit trail explain who changed/approved what and when.
- Forms are usable, validated, accessible, and resilient to errors.

**Exit artifact:** operational custom CMS for the MVP content types.

### Phase 7 — SEO, localization readiness, accessibility, and performance
**Goal:** make the public product discoverable, usable, and technically polished.

Scope:
1. Add per-route metadata, canonical URLs, robots policy, sitemap, structured data where accurate, and social preview metadata.
2. Ensure drafts/private records are excluded from indexing and sitemap.
3. Verify semantic HTML, keyboard-only flows, visible focus, contrast, reduced motion, and screen-reader labels.
4. Run responsive visual QA across representative mobile/tablet/desktop sizes.
5. Audit bundle size, server/client boundaries, image handling, caching, and Core Web Vitals; optimize measured bottlenecks only.
6. Validate the planned i18n architecture: centralized locale identifiers, route strategy, translation boundaries, locale metadata, and RTL-safe layout. Actual Persian launch can follow MVP unless explicitly brought into scope.

Acceptance:
- SEO output is correct and contains no private/draft content.
- Accessibility review has no known critical blockers; WCAG 2.2 AA is the target.
- No major responsive defects or broken keyboard flows.
- Performance decisions are based on measurements, not speculative caching.

**Exit artifact:** discoverable, accessible, responsive, performance-reviewed public site.

### Phase 8 — Production launch and operational readiness
**Goal:** launch safely and prove the system can be operated and recovered.

Scope:
1. Select and configure hosting, PostgreSQL, domain, TLS, environment secrets, and media storage.
2. Set production migrations and release/rollback procedure.
3. Configure security headers/CSP, rate limits, CSRF defenses where applicable, logging, monitoring, and alerting.
4. Configure automated backups and perform a restore drill.
5. Verify health checks, error handling, dependency/security review, and least-privilege provider access.
6. Complete content, legal/risk disclosure, contact-channel, and ownership verification.
7. Run end-to-end smoke tests on production and document incident/rollback steps.

Acceptance:
- Production deployment is repeatable and rollback is understood.
- Backup restore is demonstrated, not merely configured.
- Admin and public journeys pass production smoke tests.
- No unresolved critical/high security issue; all known limitations are recorded.
- Real contact/legal/editorial details are verified before public launch.

**Exit artifact:** launched and operational MVP with documented recovery.

### MVP completion definition
MVP is accepted only when Phases 0–8 meet their exit criteria, public content is real and approved, CMS operations are usable, track-record claims are governed by a documented methodology, security and accessibility reviews have no critical blockers, and production backup/restore plus rollback have been demonstrated.

**Explicitly post-MVP:** Persian content launch (architecture readiness is required now), public user accounts, subscriptions/payments, live market feeds, exchange/trading features, and all bot synchronization. Bot work requires a separate approval and security/data-contract review.

**Current execution position:** Phase 0. A genuine npm lockfile v3 is committed (`a7a53f5`) and the CI uses `npm ci`. The CI uses the Node 22 LTS line and read-only repository permissions. The full npm audit reports four high-severity issues in Prisma 6 CLI's optional-peer dependency chain (`deepmerge-ts` and `effect`). Even `npm audit --omit=dev` still reports them, so they are not falsely classified as clean production results. npm's suggested `--force` path performs a major Prisma upgrade and is deliberately rejected. Prisma's official support policy says Prisma 6 has been unsupported since 19 November 2026; Phase 1 begins with a controlled Prisma 7 migration and a clean full audit before database work. ESLint 9.39.5 emits an upstream deprecation warning; its major upgrade is deferred until the Next.js lint integration is separately validated.

## 10. Protocol for every future AI session

1. Read this file before inspecting or editing code.
2. Inspect relevant implementation; do not assume the plan is implemented.
3. Pick only the next unchecked item unless a blocker requires a dependency fix.
4. Make the smallest coherent change; avoid broad rewrites and unnecessary comments/files.
5. Run relevant checks and record exact results, including failures.
6. Update this file: status, decisions, risks, next action.
7. Report changed files, commits, checks actually run, and anything unverified.
8. Never claim deployment, integration, or production readiness without evidence.

**Next task:** Phase 1 begins with a controlled migration from unsupported Prisma 6 to a maintained stable Prisma 7 release, including ESM/config/generator/driver-adapter changes and resolution of the full npm audit findings. Validate Prisma generation, schema validation, lint, typecheck, tests, and production build; do not provision PostgreSQL or create migrations until the full audit is clean. Preserve the i18n/RTL contract. Do not start CMS/database feature implementation yet.
