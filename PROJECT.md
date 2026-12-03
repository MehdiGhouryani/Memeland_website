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
- [x] GitHub Actions runs dependency install, Prisma generate, typecheck, lint, contract tests, production build; run 47111999220 passed on `accc4e8`.
- [x] Latest CI passed for 1fdd161 (2026-12-03).

### Not implemented / not verified
- [ ] Lockfile committed and CI switched to deterministic npm ci.
- [ ] Real PostgreSQL provisioned; migrations generated, reviewed, and applied.
- [ ] Expand automated tests from repository contracts to domain behavior, data-access rules, publication visibility, and authorization (current three Node-native contract tests pass in CI).
- [ ] Production-ready error handling, logging, CSP, rate limiting, CSRF.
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

## 9. Ordered roadmap

**P0 — Stabilize foundation (current)**
1. [x] Consolidate governance here and remove duplicate planning docs.
2. [x] Remove fictional research cards and unverified contact details from public UI.
3. [x] Remove unused dependencies. [ ] Generate/commit lockfile and switch CI to npm ci.
4. [x] Confirm contract tests and full CI pass on `accc4e8` (run 47111999220).
5. [x] Add Node-native project contract tests and include them in CI; verified passing in run 47111999220.
6. Validate database schema and introduce first reviewed migration when DB workflow is ready.

**P1 — Public research product**
1. Finalize design tokens, navigation, responsive shell, typography, accessible primitives.
2. Implement database-backed research and article pages.
3. Implement project profiles and update history.
4. Implement methodology and approved-only track record.
5. Complete legal, contact, SEO, sitemap, metadata, structured data and editorial review.

**P2 — Admin CMS**
1. Authentication and session lifecycle.
2. RBAC and audit log.
3. Draft → review → preview → publish/archive workflow.
4. Project management and update history.
5. Performance import → validation → review → approval/revocation.
6. Authorization, validation, and audit tests.

**P3 — Bot integration (separate gated project)**
1. Re-audit actual bot implementation and data lifecycle.
2. Agree exact public data contract with owner.
3. Build read-only adapter and idempotent sync.
4. Test failure modes, privacy boundaries, reconciliation and revocation.
5. Enable only after explicit approval.

**P4 — Production**
Security review, accessibility, performance, backups/restore, monitoring, deployment rollback, domain/TLS, legal and content verification.

## 10. Protocol for every future AI session

1. Read this file before inspecting or editing code.
2. Inspect relevant implementation; do not assume the plan is implemented.
3. Pick only the next unchecked item unless a blocker requires a dependency fix.
4. Make the smallest coherent change; avoid broad rewrites and unnecessary comments/files.
5. Run relevant checks and record exact results, including failures.
6. Update this file: status, decisions, risks, next action.
7. Report changed files, commits, checks actually run, and anything unverified.
8. Never claim deployment, integration, or production readiness without evidence.

**Next task:** generate and commit a genuine `package-lock.json`, switch CI to `npm ci`, then verify a clean full CI run. Preserve the new i18n/RTL contract when designing shared UI primitives; implement locale routing only in its planned phase. Do not start CMS/database features before deterministic dependency installation is established.
