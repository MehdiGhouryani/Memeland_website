# MEMELAND — Project Control File
> Single source of truth for every AI model, developer, and future chat. Read this file before changing code. Update it with every meaningful implementation task. Keep it concise, factual, and current.

**Last updated:** 2026-12-04  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Default branch:** main  
**Product:** Independent, English-first digital-asset research website  
**Current phase:** Phase 1 — architecture, data model and discoverability foundation  
**Verified status:** PR #15 merged as `5f4271b`, switching the active MVP database to SQLite. The merged baseline is `prisma/migrations/20261203220000_sqlite_mvp/migration.sql`, with the Prisma 7 `better-sqlite3` adapter, WAL, foreign keys, busy timeout and SQLite-specific integrity triggers. The generated `package-lock.json` is committed. Final PR CI run `47196457267` passed clean install/audit, Prisma validation/generation, committed migration replay on a fresh SQLite file, zero Prisma-visible drift, TypeScript, lint, all 23 tests and production build. Historical PostgreSQL migrations remain in Git history only; they are not the active migration provider. No production SQLite host or persistent disk is provisioned. Authentication/RBAC, write-side validation, CMS and deployment remain unimplemented.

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

### SEO, GEO and AEO contract

Treat discoverability as a product and architecture concern from the first route and content model. SEO fundamentals also support eligibility for AI search and answer engines. No ranking or citation guarantees: no implementation can guarantee ranking, indexing, grounding or citations.

**Technical discovery and index control**
- Render the primary page content as meaningful server HTML. Use semantic landmarks, one clear page purpose, descriptive headings, crawlable internal `<a>` links, stable human-readable URLs, mobile-friendly layouts and HTTPS.
- Give every indexable route a unique title and useful description, a single self-referencing canonical URL, correct language metadata and appropriate Open Graph/social metadata. Do not invent preview images, authors, addresses or social profiles.
- Maintain one canonical URL per resource. Redirect retired/changed URLs deliberately; do not rely on robots.txt for canonicalization or privacy.
- Keep crawl permission separate from index permission. Use `noindex` for drafts, previews, empty/thin placeholder sections and future private surfaces; robots.txt controls crawler requests, not access control. Never expose private data on the assumption that a path is disallowed.
- Generate XML sitemap entries only for canonical, public, approved and indexable URLs. Add `lastmod` only from a real content modification timestamp. Exclude drafts, query variants, redirects, errors, admin and API routes.
- Structured data must be valid JSON-LD, match the visible content on each page, and describe only verified facts. Use Organization/WebSite globally and Article/Report/Person/BreadcrumbList only on matching pages. Do not add fake reviews, ratings, authors, FAQs or unsupported rich-result properties.
- Keep important content and links accessible without requiring client-side JavaScript. Ensure images have meaningful alt text when informative, stable crawlable URLs, suitable dimensions and optimized formats.
- Monitor Core Web Vitals against Google's good thresholds: LCP ≤ 2.5s, INP < 200ms, CLS < 0.1. Measure field data and real pages; do not add caching or dependencies without evidence.

**GEO/AEO content quality**
- Lead with a clear, direct explanation of the page's actual subject; make the scope, timeframe, definitions, assumptions and key limitations easy to identify.
- Separate verifiable facts, source data, analysis, opinion and forecasts. Link primary sources near the claims they support; preserve source date/access context and disclose methodology, conflicts and uncertainty.
- Give every substantive research item stable attribution, qualified author/reviewer identity where verified, first publication date, meaningful modification date and a transparent correction/update history.
- Prefer original analysis, reproducible methodology, useful comparisons and specific evidence over generic summaries or keyword-driven filler. Use concise headings, useful tables and definitions where they help readers—not mechanical "chunking".
- AI-assisted drafts and metadata require human fact-checking and editorial approval before publication. Structured data, metadata and image alt text are also factual claims and must be reviewed.
- Do not create mass-produced low-value pages, fake FAQs, fabricated consensus, keyword stuffing, inauthentic mentions or special AI-only versions of content. Do not add `llms.txt` or similar files as a claimed ranking/citation requirement; follow current platform documentation instead.

**Crawler and distribution policy**
- Keep Google and Bing discovery available through the general crawler policy. Allow `OAI-SearchBot` for potential ChatGPT Search discovery. Keep `GPTBot` training access as a separate policy decision; the initial implementation blocks it pending explicit owner approval. These controls are not interchangeable.
- Keep `ChatGPT-User` distinct from automatic search crawlers; do not treat it as an indexing control. Verify that hosting/CDN/WAF rules do not accidentally block legitimate search crawlers.
- Add Bing IndexNow only when the CMS and publication lifecycle exist. Notify it for genuinely published, updated or deleted canonical URLs; never submit drafts or every page on every deploy. Use a verified domain key and bounded, observable delivery.
- After domain ownership is verified, configure Google Search Console and Bing Webmaster Tools. Monitor indexing/crawl errors, canonical selection, sitemap processing, structured-data validation, search impressions/clicks, referral sources and editorial content health. Treat AI citation monitoring as observational, not a ranking score.

**Localization**
- When Persian is launched, each translation must have its own stable locale URL, correct `lang`/`dir`, locale-specific canonical and reciprocal `hreflang` only for real equivalent translations. Never point a Persian canonical to English or advertise a translation that does not exist.

**Configuration and primary references**
- Production `APP_URL` must be the verified public HTTPS origin (not a local URL or a path); CI uses a reserved `.test` origin only for build verification.
- Google Search Essentials: https://developers.google.com/search/docs/essentials
- Google AI search guidance: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google SEO Starter Guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide
- Google Article structured data: https://developers.google.com/search/docs/appearance/structured-data/article
- Bing Webmaster Guidelines: https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a
- Bing IndexNow: https://www.bing.com/indexnow/getstarted
- OpenAI crawler controls: https://developers.openai.com/api/docs/bots
- Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals

## 4. Architecture

- Application: Next.js App Router, React, TypeScript.
- UI: Tailwind CSS, shared tokens, small reusable component set.
- Validation: Zod at trust boundaries.
- Database: one website-owned SQLite file for the single-instance MVP; bot storage remains separate.
- ORM: Prisma; SQL migrations committed to Git.
- Runtime: Node.js 22.
- Shape: modular monolith, not microservices.
- Hosting: choose after operational requirements and cost are validated.

### Extensibility and module boundaries

**Decision:** use a feature-first modular monolith: one deployable application and one website-owned SQLite file for the MVP. Keep the application single-instance until measured traffic justifies a managed multi-writer database. Do not introduce microservices, a plugin framework, an event bus or empty scaffolding for hypothetical features.

**Capability ownership (create modules only when implemented):** Content (articles, taxonomy, revisions and publication); Projects (profiles, updates and sources); Performance (raw observations, methodology versions, approvals, corrections and revocations); Identity & Access (admins, sessions, permissions); Audit (append-oriented security/business events); Platform (configuration, database, errors, logging, rate limits and provider adapters); Integrations (future isolated adapters; bot sync remains post-MVP).

**Dependency rules:**
1. `src/app` routes are thin adapters: validate route context, call an application use case and render. No business rules or direct Prisma queries in route/UI files.
2. Put real capability code in `src/modules/<capability>/`. Add domain/application/infrastructure/UI subfolders only when needed; no empty layers.
3. Domain rules do not import Next.js, Prisma, HTTP, UI, environment variables or provider SDKs.
4. Application use cases coordinate domain behavior and define required ports; infrastructure implements persistence/provider adapters; a small composition boundary wires them.
5. Each module exposes a small public API. Other modules cannot import private files or write its tables directly. Cross-capability work uses explicit contracts.
6. Keep shared primitives small and stable; never turn `shared` into a dumping ground.
7. One database initially, with clear table ownership. Cross-module relations require explicit ownership and deletion rules.

**Data access and trust boundaries:**
- A server-only Data Access Layer (DAL) owns Prisma access, authorization and minimal typed DTOs.
- Public queries select only published/approved fields. Admin queries verify session and object-level permission before returning protected data.
- Never pass Prisma records, password hashes, session tokens, internal notes or unfiltered JSON to Client Components. Never import database/config modules into client code.
- Validate all untrusted boundaries: forms, Server Actions, Route Handlers, URL params, headers, webhooks and imported records. TypeScript types do not validate runtime input.
- Treat every Server Action and Route Handler as independently callable HTTP entry points. Proxy/layout/UI checks are convenience only, never the sole authorization control.

**Safe change strategy:**
- Adding a capability: define owner, data classification, use cases, public contract, permissions, failure modes and acceptance tests; then add the smallest coherent schema/UI/API slice.
- Changing data: prefer additive expand → backfill → switch → verify → contract migrations. Separate destructive changes and require backup/restore and rollback plans.
- Removing a capability: stop new writes/exposure, identify dependent modules/routes/SEO/webhooks/retention duties, preserve required data, then remove code/schema through a reviewed migration. Removing a screen is not permission to delete its data.
- Keep public IDs/URLs stable. Version external contracts, not internal functions without a real consumer.
- Add abstractions only for a concrete second implementation or a rule that must be enforced consistently.

**Reliability and failure handling:**
- Use a small typed error vocabulary: validation, unauthenticated, forbidden, not found, conflict, rate limited, dependency unavailable and unexpected. Map errors at boundaries to safe responses; never swallow errors or expose stack traces.
- Add request/correlation IDs. Logs are structured, access-controlled and exclude passwords, tokens, cookies, secrets and unnecessary personal data.
- Use explicit external-call timeouts. Retry transient failures with bounded backoff/jitter; retry writes only when idempotent. Enforce invariants with DB constraints and transactions.
- Make future imports/webhooks idempotent, trace provenance, deduplicate stable external IDs and support safe replay/reconciliation.
- Separate liveness from readiness; health responses reveal no secrets or sensitive topology.
- Define caching explicitly: approved public content may be cached with deliberate invalidation; admin, drafts, sessions and personalized responses are private/no-store. Cache is never an authorization control.

**Structural quality gates:** domain unit tests; SQLite integration tests for constraints/triggers/migrations/DAL filtering; end-to-end visitor/editor journeys; negative security tests that call actions/handlers/DAL directly; failure-path tests for malformed input, expired sessions, denied roles, stale writes, duplicate imports, DB/provider outage, revocation and cache leakage. Add architecture-boundary tests when modules exist (no Prisma in UI/routes, no cross-module private imports), without building a custom dependency framework prematurely. CI retains deterministic install, full audit, schema validation/generation, lint, typecheck, tests and build; add migration/browser E2E jobs as those capabilities arrive.

### Phase 1 audit findings — 2026-12-03

**Verified implementation facts (not assumptions):**
- The runtime environment parser previously allowed optional values but was not marked server-only; the root layout independently read `NEXT_PUBLIC_SITE_URL`. The current change centralizes site metadata on validated `APP_URL`, marks the config module server-only, and adds a regression test against direct `process.env` reads in `src/`.
- The merged MVP uses the same 21-model domain on SQLite with a local file, the `better-sqlite3` adapter, WAL mode, a 5-second busy timeout and explicit enum/locale/lifecycle/JSON/slug/immutability triggers. The active migration chain is SQLite-only. CI replays the committed baseline on an empty file and requires zero Prisma-visible drift.
- `/api/health` is dependency-independent liveness. `/api/health/ready` performs a bounded database query and returns 503 when database access is unavailable; neither endpoint exposes internal errors.
- Public routes are editorial shells; research, project and track-record content is intentionally empty. The home page is a large single component and should receive a later focused UX refactor, not be mixed into this data/security task.

### Phase 1 domain-model decisions — 2026-12-03

The logical model remains in `prisma/schema.prisma`. Prisma provider and committed migration baseline are SQLite. PostgreSQL-era migrations remain historical Git commits only. Schema validity, clean replay and zero Prisma-visible drift are verified against a fresh SQLite file in PR CI.

**Content identity and localization**
- `Article` and `Project` are stable, language-neutral identities. `ArticleTranslation`, `ProjectTranslation`, and `ProjectUpdateTranslation` own locale-specific copy, slug, SEO metadata, review/publication state, and timestamps.
- Store locale as a canonical BCP 47 string validated against one centralized allow-list (initially `en`; Persian `fa` is planned), not a database enum. Enforce one translation per identity/locale and unique slugs per locale. Every translation is reviewed and published independently; never silently fall back to another language.
- Localized categories have stable identities and translated labels. Start with one category per article; defer tags and category hierarchies until actual editorial needs justify them.

**Editorial workflow and history**
- Translation lifecycle: `DRAFT → IN_REVIEW → APPROVED → PUBLISHED → ARCHIVED`. A request for changes returns the translation to draft and is retained in the audit history. Approval and publication are distinct actions with reviewer/publisher identity and timestamps.
- Each content translation has immutable, sequential revisions containing a versioned snapshot, actor, and creation time. A normal edit creates a new revision; it never overwrites the only historical copy.
- Project research status is separate from editorial publication status. Project updates are individually attributed and revisioned. Projects are archived rather than hard-deleted; historical updates and audit records must not disappear through cascading deletion.

**Research sources and performance integrity**
- Use normalized, reusable source references with canonical URL, publisher/title, source publication time where known, and retrieval time. Attach them explicitly to article/project translations; no unsupported source or author data is fabricated.
- Performance records remain private until approved. Keep record workflow state separate from outcome: approval/revocation is not the same thing as win/loss/open/cancelled. Preserve source evidence and revision history; every material correction to an approved record requires renewed review. Public queries include approved records only.
- Store source observations separately from normalized performance records. Do not define aggregate-return formulas or publish summary metrics until Phase 4 locks rules for fees, leverage, partial exits, stop changes, cancellations, open positions, and benchmarks.

**Identity, sessions, and audit**
- Admin email is normalized (trimmed and lowercase) before persistence and is unique in canonical form. Deactivate accounts instead of deleting identities referenced by content or audit history.
- An admin session stores only a cryptographic hash of its opaque token, plus expiry, revocation, and activity timestamps; raw session tokens are never persisted.
- Audit events are append-only and use stable namespaced action names, actor type/identity, target identity, correlation ID, timestamp, and schema-versioned safe metadata. Never store passwords, session tokens, raw secrets, or unnecessary personal data in audit metadata.

**Database enforcement and migration policy**
- Enforce referential integrity, uniqueness and core business invariants with SQLite foreign keys and supplemental triggers. SQLite stores Prisma enums as text, so keep enum allow-lists in triggers and Zod. Validate JSON document shapes at runtime with versioned Zod schemas; TypeScript types alone are not validation.
- Use restrictive delete behavior for authors, projects, revisions, source evidence, and audit history. Cascade only disposable join/association rows where deleting the parent must remove the association and not the historical record.
- Index only actual public/admin query paths (for example status + publication time, locale + slug, and parent + creation time); review query plans after real query shapes exist.
- Generate migrations as reviewable SQL, test replay from an empty SQLite file, and run `prisma migrate deploy` in CI. Never use `db push` as a production migration strategy.

### Verified Phase 1 implementation — 2026-12-03

- Stable `Article`/`Project` identities have locale-specific translations; category labels/slugs are localized independently. The centralized supported-locale list contains `en` and `fa`; Persian routes/content are not launched.
- Article, project, project-update and performance revisions have schema versions and sequential revision numbers. SQLite triggers reject UPDATE/DELETE on revision history and audit events.
- Editorial states separate draft, review, approval, publication and archival. Reviewer/publisher identities and timestamps are modeled; database CHECK constraints reject incomplete approval/publication states.
- Performance outcome is separate from review status. Records are private by default, approval/revocation metadata is explicit, source references are traceable, and raw observations are stored separately with payload hashes.
- Admin sessions store a SHA-256 token hash, expiry and revocation timestamps. Email is required to be lowercase/trimmed by a database CHECK.
- SQLite MVP migration `20261203220000_sqlite_mvp` replaces the PostgreSQL migration chain. PR CI run `47196457267` applies it to a new file and runs `prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script --exit-code`; zero Prisma-visible drift was verified.
- `src/lib/prisma.ts` creates a server-only PrismaPg client with bounded pool size and explicit connection/idle timeouts. Liveness and readiness are separate.

### Remaining boundaries — schema is not completed product behavior

1. No application DAL/use cases yet: no code currently guarantees that every content edit creates a revision or that only an authorized reviewer can transition states. Those rules must be enforced in the application layer and tested through direct server-action/DAL calls.
2. Hashed session storage exists in the schema, but login, token generation/verification, secure cookies, rotation, expiry enforcement, revocation workflows and RBAC are not implemented.
3. Rich-content, risks/catalysts and observation payloads still require versioned Zod validators at write boundaries.
4. Database triggers protect against ordinary UPDATE/DELETE statements; they are not a substitute for restricted database roles, backups, retention policy or privileged-access controls.
5. No production storage host or persistent-disk target has been selected. Backup/restore runbook, seed strategy and restore rehearsal remain pending.
6. No editorial UI/CMS, approved public content, performance calculation policy, media storage or publication-triggered IndexNow workflow exists.

**Next priority:** select a single-instance Node.js host with a persistent disk, define encrypted SQLite backup/export and restore procedures, then test a real non-production deployment. Upgrade to managed SQLite-compatible storage or PostgreSQL only when concurrency, availability or operational requirements exceed the MVP model.

### Ownership boundary
Website SQLite owns website admins, articles, projects, revisions, approval state and audit events. Bot SQLite continues to own bot operational, Telegram, VIP and subscription data in its own separate file/storage. Never share, mount or copy the bot database into the website. Bot integration stays disabled until a separately reviewed adapter and contract exist.

### Future bot integration contract
Dedicated authenticated, versioned HTTPS API; allowlisted read-only fields; explicit public approval; stable event IDs; idempotent ingestion; cursor pagination; retries/backoff; tombstones/revocation; provenance; schema validation; timeouts/rate limits; kill switch. Never import Telegram identifiers, private messages, VIP/payment data, credentials, or internal notes. Bot outage must not take down the website.

## 5. Data and security

- Roles: OWNER, EDITOR, ANALYST. A deny-by-default permission matrix and server guard are implemented; wire them into every route, server action, DAL operation and object/workflow check before enabling writes.
- Admin sessions: secure HttpOnly/SameSite cookies, rotation/revocation, strong password hashing, login throttling.
- Audit authentication, role changes, edits, publication, approvals, and imports.
- Public content queries filter published/approved records at the data-access layer.
- Performance records are private by default; approval is explicit and revocable.
- Sanitize rich content before rendering.
- Keep secrets out of Git and browser bundles. No secret uses a NEXT_PUBLIC_ name.
- Before production: CSP, rate limits, CSRF defenses, off-instance backup scheduling, provider-level restore drills, dependency review, monitoring.
- SQLite exports use the Online Backup API, AES-256-GCM authentication/encryption, a separately stored 32-byte key, no-overwrite publication, and restore-to-new-file verification. The local utility does not itself schedule or upload off-instance backups.
- Security verification baseline: OWASP ASVS 5.0 — https://asvs.owasp.org/

### Initial server-side role policy

- **OWNER:** full editorial, project, performance, admin-account, audit and platform-settings access.
- **EDITOR:** read private article/project drafts; create, update and submit them for review. Cannot approve, publish, archive, view/change performance records, manage admins, or read the audit log.
- **ANALYST:** same draft/review-submission access for articles/projects, plus read/create/update/submit performance records. Cannot approve, publish, revoke performance records, manage admins, or read the audit log.
- **Approval/publishing:** OWNER-only at this stage. A future multi-person editorial policy may narrow this further; authorship must not be treated as approval.
- The current src/modules/identity/permissions.ts guard is coarse-grained only. It does not prove record ownership, editorial state transitions, or reviewer/author separation. Those checks must be enforced inside the trusted service/DAL after session verification, not inferred from UI state.

### Security engineering baseline

- Target **OWASP ASVS 5.0 Level 2** for the public site and especially the privileged admin surface; document exceptions rather than claiming blanket compliance.
- Threat-model each new trust boundary/high-impact workflow: assets, actors, entry points, abuse cases, mitigations and security tests.
- Centralize session verification and authorization close to protected data. Enforce least privilege, default-deny and object/operation-level permissions.
- Use a maintained password-hashing algorithm and reviewed parameters; prefer a maintained authentication/session library over custom cryptography. Better Auth 1.7.29 is the current candidate: official docs show Prisma 7 and SQLite adapter support, but exact model mapping, first-owner provisioning, account deactivation and revocation behavior must pass repository integration tests before adoption.
- Use HttpOnly, Secure-in-production, SameSite cookies; rotate/revoke sessions; throttle login and sensitive actions; consider MFA/re-authentication for high-impact actions.
- Prevent injection with parameterized queries; sanitize rich content; apply restrictive CSP and secure headers; validate upload type/size/storage policy if uploads are introduced.
- Protect state-changing endpoints against CSRF and origin/host confusion; keep allowed origins narrow. Verify webhook signatures and replay windows if introduced.
- Keep secrets in deployment secret storage or untracked environment files; validate required production configuration at startup. Never expose secrets through `NEXT_PUBLIC_*`, logs, errors or client DTOs. Use least-privilege service/database accounts and rotate credentials.
- Rate-limit login, contact, search, import and expensive public endpoints. Bound request sizes, pagination, query complexity and external-call duration.
- Keep dependencies patched; run lockfile-backed full audits and review transitive overrides. A clean scanner is necessary, not proof of security.
- Record security events (authentication, denied access, permission changes, publication, approval, revocation and imports) separately from diagnostics. Protect audit integrity/retention; never log secrets.
- Verify backups with restore drills, migrations with recovery plans and incident response with a runbook before launch.

**Security references:** OWASP ASVS 5.0 — https://asvs.owasp.org/ ; OWASP Next.js Security Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Nextjs_Security_Cheat_Sheet.html ; Next.js Data Security — https://nextjs.org/docs/app/guides/data-security ; Next.js Authentication — https://nextjs.org/docs/app/guides/authentication ; Better Auth database — https://better-auth.com/docs/concepts/database ; Better Auth Prisma adapter — https://better-auth.com/docs/adapters/prisma ; NIST SSDF — https://csrc.nist.gov/pubs/sp/800/218/final .

### Rich-text document contract — V1

- Persist article and project-update bodies as a versioned JSON document with `schemaVersion: 1`; revision snapshot versioning remains a separate concern.
- Allow only paragraphs, H2/H3 headings, ordered/unordered lists, blockquotes, bounded code blocks and dividers. Inline nodes are plain text with allow-listed marks or validated links.
- Reject unknown properties/nodes, raw HTML, embedded scripts, images, iframes, unsupported versions, duplicate marks, credential-bearing URLs and non-HTTP(S)/non-local links.
- Bound individual text, node counts and total serialized document size to 256 KiB before structural validation.
- Render through React text nodes and fixed semantic elements only. No `dangerouslySetInnerHTML`; invalid or unsupported documents render nothing until corrected.
- V1 is a foundation contract, not an admin API. Write endpoints, publication transitions and public detail routes must call the same schema and remain unavailable until authentication/authorization and review gates are implemented.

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
- [x] Next.js App Router, React, TypeScript, Tailwind and responsive public route shells.
- [x] Node 22 toolchain, committed npm lockfile v3, deterministic `npm ci`, CI quality gates.
- [x] Prisma 7.10.1 + SQLite `better-sqlite3` driver adapter; schema validation and client generation.
- [x] SQLite MVP CI: deterministic `npm ci`, dependency audit, Prisma validation/generation, committed SQLite baseline replay, SQLite trigger tests, zero Prisma-visible drift, TypeScript, lint, 23 tests and production build (PR CI `47196457267`).
- [x] Feature-first modular-monolith and OWASP ASVS 5.0 Level 2 security contracts documented.
- [x] Versioned V1 rich-text JSON contract and fail-closed React renderer; strict allow-list, validated URL targets, raw HTML exclusion and payload bounds are tested and wired to article/project-update write APIs and published public detail routes.
- [x] Server-only environment validation; canonical site origin comes from validated `APP_URL`.
- [x] SQLite MVP baseline migration generated, committed and reviewed; fresh-file replay and zero Prisma-visible drift verified in PR CI (`47196457267`).
- [x] Local SQLite file, ignored database/WAL/SHM files, WAL mode, foreign-key enforcement, busy timeout and single-file local runbook configured.
- [x] SEO/GEO/AEO technical baseline: canonical metadata, Open Graph/Twitter, Organization/WebSite JSON-LD, robots policy, curated sitemap, placeholder noindex, production APP_URL validation; merged as `ccd7233` and CI-verified.

### Remaining implementation / verification
- [x] Encrypted SQLite backup/export and non-destructive restore-to-new-file utilities, with migration-backed restore and failure tests added to CI. Off-instance scheduling and provider-level recovery drills remain pending.
- [x] Server-only public DAL for published article/project summaries, explicit minimal DTOs, locale and pagination validation, and source URL validation.
- [x] Admin authentication foundation: restricted Better Auth sign-in, disabled public registration, database-backed sessions, login throttling, inactive/ban checks, trusted OWNER provisioning and audit coverage.
- [x] Deny-by-default OWNER/EDITOR/ANALYST permission policy and authenticated article workflow with immutable revisions, independent OWNER review, publish/archive transitions and audit events.
- [x] Article CMS workbench: article list/create/edit/review UI, OWNER category setup, source-reference management, published-only research list/detail routes, Article JSON-LD and publication-aware sitemap.
- [x] Project and project-update workflows: validated drafts, authenticated role/ownership checks, immutable revisions, independent OWNER review, publish/archive transitions, append-only audit events, admin authoring/review UI, published-only public pages and publication-aware sitemap. Verified by HTTP smoke tests.
- [x] Exact decimal storage foundation: the five `PerformanceRecord` price/return/fee fields now map to Prisma `String` / SQLite `TEXT`. Migration `20261204210000_performance_decimal_text` preserves linked revisions and source observations; integration tests verify foreign-key integrity and exact round-trip of values with more than 16 significant digits.
- [x] Shared canonical decimal-string validation primitives: reject exponent/whitespace/plus signs/redundant zeros, bound technical input length/scale, and expose positive/non-negative variants; unit tests cover precise round trips and malformed values. This primitive is not yet wired to a performance write API.
- [ ] Performance-record domain/write contracts, evidence-backed fills/events, ingestion/idempotency, methodology calculation, reviewer authorization, correction/revocation operations and public reporting. Keep publication blocked until methodology decisions and the full pipeline are approved and implemented.
- [x] Dynamic article/project metadata, Article/Report structured data, canonical URLs and publication-aware article/project sitemap entries.
- [ ] Verified author/reviewer profile pages, media/OG assets and publication-triggered IndexNow.
- [ ] Full accessibility, responsive, Core Web Vitals and search-console validation.
- [ ] Single-instance production hosting/domain with persistent disk, off-instance encrypted backup scheduling, monitoring and provider-level restore/rollback drill.
- [ ] Real approved editorial content, verified organizational/contact details and legal review.
- [ ] Bot integration; requires separate explicit approval.

## 8. Decisions and open questions

### Fixed
- Standalone public website; bot is not part of this repository.
- English first, Persian later.
- Dark Premium visual language.
- Custom CMS is part of MVP.
- Separate SQLite file for website MVP; never share bot storage.
- Public performance data requires explicit review/approval.

### Open — do not silently assume
- Single-instance Node.js hosting provider and persistent-disk location. No account or production resource has been created.
- Official domain and verified contact address.
- Whether to enable GPTBot access for potential model training; currently disallowed while OAI-SearchBot remains allowed.
- Actual editorial owners/authors and publication categories.
- Exact bot-side public data fields and event lifecycle.
- Performance methodology: owner approval is pending for the design proposal at `docs/performance-methodology-v0.1.md`; V1 population, supported instruments, return/capital basis, costs, partial fills, amendments, lifecycle disclosure, benchmark, timezone and publication gate remain explicit decisions. Do not implement calculation or public reporting by assumption.

### SQLite MVP deployment decision — 2026-12-03

**Decision for MVP:** keep the application on one Node.js instance with one website-owned SQLite file. Prisma 7 uses `@prisma/adapter-better-sqlite3`. Production must set an absolute `DATABASE_URL` beneath persistent storage, for example `file:/var/data/memeland.db`; relative paths are development-only.

- The application enables WAL, foreign keys and a 5-second busy timeout during readiness.
- Run a single application instance; SQLite file writes serialize. Do not point multiple application replicas at the same file or deploy the database on an ephemeral/serverless filesystem.
- Use the committed Online Backup API utility and AES-256-GCM format; keep the 32-byte key separate from database/backups, store artifacts off-instance, and perform provider-level restore drills.
- A future move to Turso/libSQL or PostgreSQL is a separate, reviewed migration triggered by measured capacity/availability requirements.

**Hosting provider remains open.** Evaluate a single-instance Node.js host with a paid persistent disk, backup/export capability and EU region. Do not choose a serverless host with ephemeral function storage for a local SQLite file.

## 9. MVP delivery roadmap

The MVP is complete only when a real visitor can discover trustworthy research and a permitted editor can safely create, review, publish, update, and revoke it. A green build alone is not product completion. Foundational SEO/GEO/AEO rules apply from Phase 1; Phase 7 completes content-aware SEO, accessibility and performance verification.

### Delivery rules
- Execute phases in order. A phase is not complete because its code exists; its acceptance gate must pass.
- Each mission is a substantial, coherent delivery: inspect → design → implement → test → review → update this file.
- Keep changes focused, but do not split one mission into premature micro-tasks or stop at a superficial UI shell.
- Never fabricate editorial content, performance figures, authors, credentials, legal claims, or contact details.
- Use real provider documentation and current cost/operational facts before selecting hosting, database, email, or storage vendors.
- Bot integration remains excluded from MVP and requires a separately approved project.

### Phase 0 — Deterministic engineering foundation
**Status: COMPLETE — final CI run `47114934986` passed.**

**Goal:** make every later change reproducible and verifiable.

Scope:
1. Generate a genuine `package-lock.json` using the declared Node/npm toolchain; commit it.
2. Switch CI to `npm ci`; verify clean install, Prisma generation, lint, typecheck, tests, and production build; classify and gate any known dependency advisories.
3. Review Node/npm versions, `.npmrc`, environment validation, scripts, ignore rules, and CI permissions.
4. Add only high-value repository checks; avoid dependency churn and speculative tooling.

Acceptance:
- Clean checkout installs deterministically with `npm ci`.
- CI passes all build, type, lint, test, and Prisma generation checks.
- Known dependency advisories are classified and explicitly gated before database work; do not claim the full audit is clean.
- No secrets or generated local artifacts are tracked.
- Lockfile and toolchain are consistent.

**Exit artifact:** reproducible repository and verified CI baseline.

### Phase 1 — Architecture, product model, data contracts, and database readiness
**Goal:** establish safe extension boundaries and the correct domain before building CMS screens.

Scope:
1. [x] Upgrade the unsupported Prisma 6 toolchain to maintained Prisma 7.10.1; use the official SQLite driver adapter, Prisma config and ESM generated client. Do not adopt Prisma 8 release candidates for production.
2. [x] Complete the initial configuration, route, data-access, health-check and client/server boundary audit; record remaining implementation gaps above.
3. [x] Define feature-first module ownership, dependency rules and the security baseline before adding real capabilities.
4. [x] Define the logical entities and ownership: AdminUser/Session, stable Article and Project identities with locale-specific translations, immutable revisions, category/source references, ProjectUpdate history, PerformanceRecord/evidence/approval, and append-only AuditEvent.
5. [x] Define editorial and performance state machines, independent review/publication decisions, approval/revocation attribution, and public visibility rules.
6. [x] Define stable content identity, per-locale slug uniqueness, BCP 47 locale values, revision numbering/schema versions, timestamps, author/reviewer attribution, source provenance, and publication metadata.
7. [x] Audit and implement `prisma/schema.prisma`; add reviewed constraints, indexes, restrictive deletion behavior, and ownership boundaries.
8. Use a single-instance SQLite file for MVP. Select Node.js hosting only after verifying persistent disk, EU region, backup/export and recovery support.
9. Create and review the SQLite baseline migration; verify clean replay and schema drift against a new SQLite file in CI. A production seed strategy remains pending.
10. [x] Document local SQLite file, migration commands, ignored DB/WAL/SHM files, safe local reset, encrypted backup export and restore-to-new-file verification. Off-instance scheduling and production recovery drills remain pending.
11. [x] Implement and verify the foundational SEO/GEO/AEO contract: canonical origin validation, crawl/index policy, sitemap, truthful site structured data, and noindex for empty placeholder routes.

Acceptance:
- Domain rules are documented and reflected in schema constraints.
- Migration is committed and reproducible from an empty database.
- No production schema push; no bot database access.
- Database connection and migration behavior are verified against a real SQLite file before claiming DB readiness.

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
- Public pages read approved content through the server-only DAL from SQLite, not hardcoded/mock arrays.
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
1. Extend the initial SEO baseline to database-backed articles/projects: unique editorial metadata, canonical URLs, Article/Report and BreadcrumbList JSON-LD where accurate, OG image handling, stable redirects, and publication-aware sitemap updates.
2. Enforce draft/preview/private exclusion from indexing and sitemap at the DAL, route metadata and publication lifecycle boundaries.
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
1. Select and configure single-instance Node.js hosting with persistent SQLite storage, domain, TLS, environment secrets and media storage.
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

**Current execution position:** Phase 5 identity and Phase 6 article/project editorial foundations are implemented on `main`. PR #15 (`5f4271b`) established SQLite; PR #16 (`621e881`) added encrypted online backup and safe restore-to-new-file; PR #17 (`9b0d3e9`) added V1 rich-text validation and rendering; PR #18 (`7d95c40`) added deny-by-default OWNER/EDITOR/ANALYST permissions; PR #19 (`861575d`) added restricted Better Auth sign-in and trusted OWNER provisioning; PR #20 (`6f2b82b`) added authenticated article workflow, immutable revisions and independent OWNER review; PR #21 (`516d845`) added the article CMS, source/category management, published-only research pages and Article JSON-LD. Project and Project Update services, API routes, admin editing/review pages, published-only public pages, Report JSON-LD and sitemap integration were then committed directly to `main`; the implementation is covered by contract tests and a two-OWNER HTTP smoke test. CI run `47355483872` passed for Commit `aa25ab3f51baa862d9e3b113d54faa5f1559e9ac`. A performance methodology proposal is recorded in `docs/performance-methodology-v0.1.md` and remains DRAFT pending owner approval. The existing five `PerformanceRecord` decimal fields have been migrated from SQLite `DECIMAL`/`NUMERIC` affinity to `TEXT` through `20261204210000_performance_decimal_text`; the migration preserves dependent revision/observation rows and its test verifies precise string round-trips and foreign-key integrity. Shared canonical decimal-string schemas and negative tests are now present in `src/modules/content/performance-contracts.ts` and `tests/performance-decimal-contracts.test.mjs`; they are not yet wired to a performance write API. CI run `47369389106` passed for the decimal-storage migration Commit `9621055b96e304045d70f48062dec475f3fe7525`. CI run `47370100324` passed for Commit `eb691cf0ca9d4b10d00844438cc8b142cc7e29cd` with the canonical decimal contract tests included (Prisma validation/generation, SQLite migration replay and zero drift, TypeScript, lint, all tests, production build and admin/auth smoke test). Performance domain/write contracts, evidence-backed ingestion, methodology calculations, reviewer/correction/revocation workflows and public reporting remain unimplemented and blocked on owner methodology decisions. Production hosting/persistent disk, off-instance backup scheduling and a provider-level recovery drill remain pending. No production deployment, PostgreSQL migration or bot integration has occurred.

**Next task:** obtain explicit OWNER review/approval or amendments to `docs/performance-methodology-v0.1.md`. Exact TEXT-backed decimal storage and shared canonical decimal validation primitives are complete; the primitives are not yet exposed through performance write endpoints. After the methodology decisions are recorded, wire field-specific positive/non-negative/signed decimal contracts into a private draft/ingestion API, then implement the evidence-backed fill/event model, idempotent imports, independent review/revocation workflow and calculation engine. Keep public performance reporting disabled until replay, approval-bypass, correction and revocation tests pass and every public figure is reproducible from approved evidence. In parallel, research a single-instance Node.js host with persistent EU storage and verifiable backup/export/recovery support, but do not provision production resources without an approved provider and budget. Keep media/OG, IndexNow, accessibility and field performance QA on the remaining Phase 7 list.

## 10. Protocol for every future AI session

1. Read this file before inspecting or editing code.
2. Inspect relevant implementation; do not assume the plan is implemented.
3. Pick only the next unchecked item unless a blocker requires a dependency fix.
4. Make the smallest coherent change; avoid broad rewrites and unnecessary comments/files.
5. Run relevant checks and record exact results, including failures.
6. Update this file: status, decisions, risks, next action.
7. Report changed files, commits, checks actually run, and anything unverified.
8. Never claim deployment, integration, or production readiness without evidence.

**Next task:** review and explicitly approve or amend `docs/performance-methodology-v0.1.md`. Then implement the non-policy foundation: migrate performance decimals to exact TEXT storage with a data-preserving SQLite migration, strict string validation and round-trip precision tests. Only after the methodology decisions are recorded should the performance event/fill model, ingestion, independent review/revocation workflow, calculation engine and public Track Record be implemented. Keep public performance reporting disabled until the entire pipeline passes evidence, replay, approval-bypass, correction, and revocation tests. In parallel, research—but do not provision—single-instance Node.js hosting with persistent EU storage and off-instance encrypted backup/recovery. Finish media/OG assets, IndexNow delivery, accessibility, responsive and field Core Web Vitals validation before production launch. Preserve i18n/RTL and never expose drafts or unapproved records.
