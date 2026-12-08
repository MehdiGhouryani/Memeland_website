# MemeLand — Project Control File
> Single source of truth for every AI model, developer, and future chat. Read this file before changing code. Update it with every meaningful implementation task. Keep it concise, factual, and current.

**Last updated:** 2026-12-08  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Default branch:** main  
**Product:** MemeLand — DEX opportunity intelligence and trading-community platform, with research and performance transparency.  
**Current phase:** Market-first rollout — Persian is the unprefixed default, English uses `/en`, and `/market` is the primary signal destination with URL-backed Public/Alpha Plus channels. Stable signal details remain under `/calls/:slug`. Member OTP stays invitation-only; OWNER-managed Alpha Plus entitlements gate all private signal reads.  
**Verified status:** The existing backend foundation is preserved: Next.js App Router, SQLite/Prisma, restricted Better Auth, OWNER/EDITOR/ANALYST permissions, article/project workflows, immutable revisions, sources, published-only data access and exact-decimal TEXT storage. Structured Opportunity identity and a separate multi-setup Call/Signal domain are now implemented on `main`, including immutable revisions, append-only events, role-gated review/publish, quote-asset price units and explicit invalidation rules. Full CI passed at commit `9ebba23bbafaf34443bcb72314471fa19cf09469` (run `47545312869`): dependency audit, Prisma validation/generation, all migrations, schema drift, TypeScript, ESLint, all 73 tests, production build and admin-auth smoke test. Manual browser/viewport QA has not been performed. The Research-first navigation/Updates-feed implementation passed CI on commit `ca1b2dd50776648058bf9755e78213d2be5c3427` (run `47547662870`). The article-reading refinement, Update source-reference migration/admin workflow/public citations and collapsed project/token Updates search passed CI #405. A visual smoke pipeline is now part of CI: it launches the built Next.js server, signs in temporary test admins, seeds a test Opportunity/Update, captures 13 real Chromium screenshots at 1440px desktop and 390px mobile widths, and uploads them as an artifact. Screenshot review exposed a missing Tailwind/base CSS import; the original MEMELAND design foundation was restored from the repository history and the corrected CI #412 passed, including the browser screenshot and Admin/Auth smoke steps. The latest visual regression tests also guard the Tailwind entrypoint, core design tokens and screenshot pipeline. Member access is implemented on main: separate invitation-only Member identity and OTP sessions, OWNER-only account provisioning and Alpha Plus grant/revoke, expiry-aware entitlements, audit events and server-enforced protection for private Calls. The Persian-first bilingual UI now covers Home, Research (listing and detail), Opportunities (listing and detail), Updates, Calls and member sign-in; English uses `/en`. Where a CMS translation is not published, the source-language text is displayed with its true `lang/dir` and a visible source-language note, and the sitemap indexes only translations actually published in that locale. CI run #446 passed on commit `8a948ff242d717a09a6bc611b634739c98ed5976` (run `47571181602`): dependency audit, Prisma validation/generation, migrations and schema drift, TypeScript, ESLint, the full test suite, production build and Chromium smoke tests. The browser smoke covered Persian/English routes, `lang/dir`, horizontal overflow at desktop/tablet/mobile widths, the OWNER member-management page at three widths, and a full CI-only member OTP flow (mocked Resend send, hashed OTP storage, invalid-code rejection, successful sign-in, separate session, timed VIP grant and revocation). Screenshots were uploaded as a workflow artifact. This is not a production deployment, and the CI mail transport is a mock—not proof of delivery to a real inbox. Production mail still requires `MEMBER_AUTH_SECRET`, `RESEND_API_KEY` and a verified `MEMBER_EMAIL_FROM` in the deployment secret manager, followed by a live OTP test. CI #448 passed on commit `507b519ff06e724b31fb237c83fbcbff610b7fe2` and CI #449 passed on commit `d9f41c689c4bf3e0ec9cc2034280cbdd671c8617`. The public mobile menu exposes member sign-in and locale switching in both directions, has keyboard-visible focus, and opens/closes with Enter; the bottom navigation matches its two actual destinations. The RTL smoke checks validate logical brand spacing, divider and orbit placement in Persian and English, and the stylesheet scan found no remaining physical left/right declarations. The OWNER member-management page is covered at desktop/tablet/mobile sizes with direction and horizontal-overflow assertions. CI #453 passed on commit `a4eeecd031abd6ddbc862a86b069cba7a53a513c` (run `47574852274`): Chromium exercised the full Update evidence workflow through the admin form, source selection, author submission, independent OWNER review, publication and public source disclosure. CI #456 passed on commit `c34c43f922edae89fc50c75b93b04c11bb6c2120` (run `47575737874`): the admin navigation now collapses into a role-aware keyboard-operable menu on tablet/mobile; the smoke verifies all OWNER destinations, visible focus, Enter open/close and no overflow when expanded. Its screenshot artifact was reviewed for the mobile/tablet admin menu, member management and published Update/fallback presentation. This is a targeted screenshot spot-check, not a complete page-by-page design audit. Screen-reader review, reduced-motion review, broader accessibility and Core Web Vitals QA remain outstanding. The repository has no production deployment workflow/host configuration, and the site is not deployed to Production. Live market-data integration remains pending. Performance methodology remains a draft; calculation, ingestion and public performance reporting remain blocked.

## 1. Product outcome

Build MEMELAND as a distinctive **DEX opportunity-intelligence and trading-community platform** with a deliberately simple public experience. Visitors should immediately understand that Research is the main content destination, with Articles, Opportunities and Updates as simple sub-sections. The site should feel professional, focused and uncluttered; the brand's meme-culture personality supports the product but does not compete with content clarity.

### Brand activity and product surfaces

1. **Market — the primary product destination.** Public and Alpha Plus Signals are listed at `/market`; the selected channel is encoded in `?channel=PUBLIC` or `?channel=ALPHA_PLUS`. Market cards link to stable Call detail routes under `/calls/:slug`. Private records must never be returned to a non-VIP request.
2. **Research — the editorial library.** Articles, market explainers, narrative analysis, educational content, public Opportunity profiles and frequent Updates live under Research. Its sub-sections are Articles (`/research`), Opportunities (`/projects`) and Updates (`/updates`). An Opportunity is a durable profile for a token, protocol, product or narrative being researched.
2. **Updates — a Research sub-section.** A chronological feed surfaces owner-approved, published updates tied to public Opportunities. It reuses the existing `ProjectUpdateTranslation` CMS workflow and the shared SourceReference library. New Updates must carry at least one update-specific source reference before entering review or publication; source IDs are preserved in immutable revisions. Existing updates are not automatically assigned the parent project's sources. It is not a Telegram import or a generic channel-post archive.
3. **Calls & Signals — the signal domain behind Market.** Calls remain a separate time-stamped trading-setup domain with public/Alpha Plus visibility and immutable issued terms. Keep detail URLs stable; Market is the only public listing entry point.
4. **Performance — deferred.** The methodology and evidence pipeline remain incomplete. Keep the existing route non-indexable and remove it from the public landing page and primary navigation until verified reporting is approved.
5. **About / Contact / Risk disclosure — utility content.** Keep verified information discoverable through the footer; do not make these equal-weight primary destinations.
6. **Member access / Alpha Plus.** Member account sign-in is invitation-only through email OTP. OWNER provisions accounts and controls the Alpha Plus entitlement; the public UI exposes a small member sign-in entry and reuses the existing Calls audience switch. Do not add pricing, checkout, automatic renewal or self-service upgrades until commercial decisions and payment integration are approved.

### Public product scope

- Home: a strong MEMELAND introduction, Market as the primary action, a small preview of real published updates, and a restrained entry into Research.
- Market: the primary signal destination with URL-backed Public / Alpha Plus channels, compact cards, server-side filters and stable detail routes.
- Research: the editorial library with shared Articles / Opportunities / Updates sub-navigation.
- Updates: newest-first, published-only Opportunity updates with an exact link to the related project context.
- Calls: stable signal detail routes and a separate persisted data domain; listing is handled by Market.
- About / Contact / Risk disclosure: footer utility links only.

### Admin product scope

- Manage Opportunities and their identity separately from trading setups.
- Draft, independently review, publish and archive Opportunity updates through the existing CMS workflow; attach update-specific source references and preserve the source set in immutable revisions.
- Create, review, publish, amend and close Calls; retain exact decimal values, source evidence and append-only event history.
- Retain the existing article CMS, identity controls, role checks, immutable revisions, audit history and source library.

### Product boundaries and non-goals

- No wallet custody, order execution, exchange account connection or automated trade placement.
- No live market-data claims until a provider, license/terms, update cadence, outage behavior and source attribution are approved.
- No member-only data on public pages. Admin authentication is separate from member authentication. Alpha Plus reads require a valid member session and an active, unexpired, unrevoked server-side entitlement.
- No invented token metadata, token images, contract addresses, prices, calls, authors, community links or performance numbers.
- Keep the Telegram bot and its database isolated. Any future sync requires explicit approval, a documented contract, source provenance and least-privilege integration.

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
18. Measure before optimizing; avoid speculative caching, premature services, and unnecessary client-side JavaScript.## 3. Product and design direction

**Positioning:** MEMELAND is a DEX opportunity-intelligence brand and trading community. Research, Calls, analysis and transparent performance support that core activity; they are not the brand's sole identity.

**Visual direction:** advanced dark trading technology with a playful, ownable meme-culture layer. Preserve the current near-black and mint foundations, but evolve the identity with carefully controlled accent colours, market-data visualisations, token/network motifs and expressive micro-interactions. Target roughly 80% polished product/terminal clarity and 20% playful meme personality; avoid casino, pump-and-dump and generic exchange-template aesthetics.

### Brand preservation and reference-study rules

The MEMELAND brand identity, product terminology, editorial voice, approved content and current dark trading-oriented visual tokens are authoritative. External references such as the KarbinFX screenshots are behavioral references only: learn from compact cards, segmented audience controls, collapsed filters, date grouping, honest locked-content states and mobile navigation. Do not copy another product's palette, logo, mascot, typography, imagery, wording, card composition or brand personality. Keep MEMELAND's near-black surfaces, mint accent and restrained semantic accents unless the owner explicitly approves a brand change.

The complete phased public UX rebuild plan is maintained in [docs/ux-rebuild-plan.md](./docs/ux-rebuild-plan.md). The plan is subordinate to this file's product, data, security and architecture contracts. Owner-managed site entitlements are implemented as a manual access-control feature; pricing, paid benefits, billing, checkout and automatic renewal remain blocked pending explicit commercial decisions.

### Visual identity rules

- Build a reusable token/card language for tickers, chains, contract addresses, opportunity types, setup numbers, horizon, status and visibility.
- Use emoji and meme symbols as deliberate accents, not as the only meaning-bearing icon. Use a consistent small vocabulary (for example 💎 discovery, 🐳 whale activity, 🧠 AI, ⚡ live, 🐸 meme culture) with text labels and accessible names.
- Keep the owner-approved geometric M ribbon WebP at `public/brand/memeland-emblem.webp` as the single primary MemeLand mark. Keep `public/brand/memeland-hero.webp` as decorative DEX discovery artwork in the Home Hero, with all text and calls to action in selectable, localized HTML. Supporting visual assets have deliberately narrow roles: the transparent `memeland-frog-coin.webp` belongs only to the About page's meme-culture editorial section; the transparent `memeland-market-radar.webp` is a small decorative motif in the Market filter control. Neither supporting asset replaces the M mark or becomes a global header/footer/empty-state logo. Do not use cartoon mascots or random emoji as logo substitutes.
- Use motion sparingly: subtle ticker/card feedback, live-status indicators and small coin/motif movement. Respect reduced-motion preferences and never imply live data when data is static.
- Token imagery, chain marks and market charts must come from verified/approved sources or be clearly marked as illustrative. Never fabricate logos or charts for real tokens.
- Use locally hosted Estedad Variable for Persian UI and Inter Variable for English/Latin market data. Both bundled fonts retain their SIL Open Font License 1.1 notices. Avoid tracking on Persian text and use tabular numerals for financial columns.
- Maintain excellent legibility for contract addresses, tickers, price precision, timestamps and risk labels. Mobile layouts are first-class.

### Reference studies — principles, not copies
- Stripe: disciplined typography, consistent spacing, deliberate hierarchy. https://stripe.design/
- Linear: restraint, precision, clear information hierarchy, low-noise interaction. https://linear.app/
- TradingView: clear chart annotation and precise market-data hierarchy. https://www.tradingview.com/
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

- Persian (`fa`) is the default public locale and uses unprefixed canonical routes. English (`en`) uses the stable `/en` prefix.
- The Next.js 16 `src/proxy.ts` (placed beside `src/app`) assigns a trusted locale request header, rewrites `/en/*` to existing App Router pages and redirects legacy `/fa/*` aliases to their unprefixed Persian canonical route. Admin routes stay English/LTR.
- Preserve the current path when switching language. Keep locale identifiers centralized; unknown locale prefixes fall back to the Persian default.
- Keep user-facing UI strings out of page/component logic. Use typed, namespaced translation dictionaries with a clear missing-key policy; do not scatter inline translations or duplicate page implementations per language.
- Set document `lang` and `dir` from the active locale. Persian uses semantic RTL; English uses LTR. Never simulate direction by reversing DOM order.
- Use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start/end`) instead of hard-coded left/right for directional layout.
- Handle mixed Persian/Latin content explicitly: isolate tickers, URLs, wallet addresses, symbols and numeric values with `dir="ltr"` or `<bdi>` where needed.
- Format dates, numbers, currencies, percentages and pluralized messages through locale-aware APIs (e.g. `Intl`). Do not manually concatenate localized strings or assume Persian digits everywhere.
- Content identity stays separate from translations. Articles, Opportunities and Updates retain locale-specific publication workflows. Call/Signal editorial content currently retains its authoring language; translated UI chrome does not imply a translated signal thesis.
- Localize metadata, canonical/hreflang links, sitemap entries, search labels, validation/errors, accessibility text and email/system messages—not only visible page copy.
- Persian font glyph coverage, numerals, mixed-script wrapping and responsive layouts require real viewport QA.
- Add automated locale coverage for route resolution, missing keys, correct `lang/dir`, locale switching, metadata, and RTL/LTR regressions.
- Do not add an i18n framework or restructure route groups until supported by a measured requirement; keep the existing small typed dictionary approach for now.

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

**Capability ownership:** Content (articles, taxonomy, editorial revisions and publication); Opportunities (Project-backed profiles, token identity, updates and source links); Calls (numbered setups, independent workflow, immutable revisions, append-only live events and audience visibility); Performance (future evidence, methodology versions, approvals, corrections and revocations); Identity & Access (admins, sessions, permissions); Audit (append-oriented security/business events); Platform (configuration, database, errors, logging, rate limits and provider adapters); Integrations (future isolated adapters; bot sync remains post-MVP).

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

### Current implementation facts — inspected 2026-12-06

- The application uses Next.js App Router, React, TypeScript, Tailwind CSS, Prisma 7.10.1 and a single-instance SQLite MVP via `better-sqlite3`. The current runtime is not PrismaPg.
- Restricted Better Auth sign-in, OWNER/EDITOR/ANALYST authorization, admin session controls, article/project CMS workflows, immutable revisions, source references, server-side public DAL and published-only routes are implemented.
- The public shell and stable routes are present. Market is now the primary desktop and mobile destination; `/market` uses URL-backed Public / Alpha Plus channels, reuses the existing Call DAL, and keeps private data server-side. The legacy `/calls` listing redirects to Market while `/calls/:slug` detail URLs remain stable. Research retains Articles / Opportunities / Updates. Home previews up to three real published updates and makes Market the primary action. The first Market browser smoke now covers Persian Public, English Public and a guest-locked Alpha Plus state; full visual, keyboard and accessibility review remains pending.
- **Opportunity identity is implemented additively on the legacy `Project` root.** `Project` carries `opportunityType` (UNCLASSIFIED/TOKEN/PROTOCOL/PRODUCT/NARRATIVE), optional ticker, chain ID, contract/mint address, DEX URL and official-link fields. A unique chain/address constraint and SQLite validation triggers enforce token identity. Existing Project/ProjectTranslation rows, revisions, source links and updates are preserved; legacy rows become UNCLASSIFIED rather than receiving guessed metadata. The Prisma root remains named `Project` for backward compatibility.
- The admin opportunity editor, review/detail pages, public Opportunity directory/detail DAL and token identity display are connected. Public Call creation requires a verified TOKEN opportunity with an English-published profile.
- **Calls/Signals are implemented as a separate domain.** `OpportunityCall` supports multiple numbered setups per opportunity; delivery type, trading horizon and audience visibility are independent dimensions. Entry ranges and targets use exact decimal strings, prices require a quote symbol, and each setup requires an explicit textual invalidation rule. Risk, sources, workflow timestamps and lifecycle are stored separately.
- `OpportunityCallRevision` stores immutable draft revisions; `OpportunityCallEvent` is an append-only live timeline; source links are attached separately. SQLite triggers enforce the setup lifecycle, unique setup numbers, draft-only revision/source changes, immutable issued terms, published-only event insertion and append-only event/revision records.
- The Call admin workbench supports creation, draft updates, submission, independent OWNER review, issue/publish, archive and append-only live events. The author cannot approve their own Call; the independent OWNER reviewer may also publish. Member onboarding is strictly two-step: OWNER first provisions an invitation-only account without VIP; the VIP-grant endpoint accepts only an existing, invited, active account and returns MEMBER_NOT_FOUND for an unknown email without creating a user. The admin UI displays invitation feedback separately from VIP-grant feedback. CI browser smoke verifies rejected pre-invitation grants do not create a MemberUser, then tests invitation, separate expiring VIP grant, OTP sign-in and revocation. Private Calls require a current server-side ALPHA_PLUS entitlement. Billing and self-service upgrades are not implemented.
- Public Call list/detail and Opportunity-related Call cards use a dedicated server-only DAL. It exposes only PUBLISHED + PUBLIC Calls whose parent is a published English TOKEN opportunity, whose quote/invalidation metadata is complete and whose records pass validation. Draft, ALPHA_PLUS, archived-parent and legacy placeholder records are excluded from public routes and sitemap.
- Migration `20261205130000_opportunity_identity` adds structured Opportunity identity without rewriting existing editorial content. Migration `20261205140000_opportunity_calls` creates the Call, revision, event and source models. Migration `20261205150000_call_price_context` adds quote symbol and invalidation-rule requirements; older Call rows are retained with explicit review markers and remain hidden from public output until corrected. Migration `20261207190000_call_revision_schema_v2` aligns the SQLite draft-revision guard with the V2 snapshots written by the Call service and rejects mismatched snapshot versions.
- Performance storage has exact-decimal TEXT foundations and shared decimal-string validators. The methodology proposal remains DRAFT; evidence-backed ingestion, execution/fill accounting, calculation, reviewer/correction/revocation workflows and public performance reporting are not implemented.
- The approved geometric M ribbon WebP emblem and coordinated DEX discovery artwork are adopted as the shared web identity, alongside the locally hosted Estedad + Inter typography system. Approved social destinations and the Alpha Plus destination remain unverified. No production host or persistent SQLite deployment has been configured.
- Full CI passed on commit `9ebba23bbafaf34443bcb72314471fa19cf09469` (GitHub Actions run `47545312869`): dependency install/audit, Prisma validation/generation, all migrations, schema drift, TypeScript, ESLint, 73 tests, production build and admin-auth smoke test. This is CI evidence, not manual browser QA or production deployment evidence.

### Product domain decisions — implemented boundaries and remaining approvals

**Opportunity identity**
- An opportunity is a durable subject: meme token, protocol, product, ecosystem or narrative. Token-only fields remain optional for non-token opportunities.
- Token identity is chain-aware. Ticker, canonical chain ID and contract/mint address are required for TOKEN records; uniqueness is enforced on the chain/address pair.
- The legacy Project root is retained to preserve old content and relationships. Public/admin terminology uses Opportunity; a renamed database root is not required for the MVP.
- Public profile content and related Calls are English-published only until the bilingual route strategy is implemented.

**Call / Signal identity**
- A Call is a timestamped setup linked to a verified TOKEN opportunity. One opportunity can have multiple independent setup numbers; one setup never overwrites another.
- V1 separates delivery type (community call or personal analysis), horizon (short-term or mid-term), and visibility (public or Alpha Plus).
- Entry min/max, target levels, optional invalidation price and all target values are canonical decimal strings. Every price set is denominated in a required quote-asset symbol; the editor does not guess the symbol.
- Every setup requires an explicit textual invalidation condition even when no fixed stop price is supplied.
- A submitted setup is independently reviewed. The author cannot approve their own Call. An OWNER reviewer may also issue/publish the Call; a second OWNER account is not required.
- Once issued, setup terms are immutable. Later commentary, fills, target/stop observations, amendments and close notes are append-only events; they do not rewrite the original entry/targets/invalidation.
- Legacy Calls missing quote/invalidation context are retained with explicit review markers and excluded from public reads. A reviewed correction is needed before they can become publicly visible.

**Performance classes**
- Keep maximum subsequent price movement, rule-based paper-signal outcome and actual execution/account return distinct in schema, queries, UI and copy.
- A public result requires a defined timestamp, price source, execution assumptions, costs/slippage where applicable, sample denominator, calculation version, review state and clear limitations.
- Do not use the existing generic PerformanceRecord fields as proof of realised member ROI. The existing methodology document remains the governing draft until explicit owner approval.

**Membership and visibility**
- Public and Alpha Plus are separate audiences. Member identity and sessions are separate from admin authentication. Public self-registration is disabled; OWNER provisions the approved email address and grants/revokes Alpha Plus with optional expiry.
- Alpha Plus reads require a valid member session and a current, unrevoked, unexpired `ALPHA_PLUS` entitlement. Public Calls, related-Call queries and sitemap remain PUBLIC-only; private Call detail is noindex and is never emitted as public structured data.
- This is manual access control, not a payment system. Do not add pricing, payment links, checkout, automatic renewal or self-service upgrades until the commercial scope and payment provider are approved.

**Content classification**
- Opportunities describe what an asset/project is. Calls describe individual trading setups. Call events describe subsequent live activity. Research articles teach or analyse broader topics. Performance records describe outcomes. These are related but non-interchangeable content types.

### Ownership boundary
Website SQLite owns website admins and their sessions, member identities and sessions, site Alpha Plus entitlements, articles, legacy Project/Opportunity profiles, Call/Signal setups, revisions, source references, workflow state, live Call events and audit records. Bot SQLite continues to own bot operational, Telegram, bot-side VIP and bot subscription data in its own separate file/storage. Website entitlements are manually managed by website OWNER accounts and are not synchronized with the bot. Never share, mount or copy the bot database into the website. Bot integration stays disabled until a separately reviewed adapter and contract exist.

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

- **OWNER:** full article, Opportunity, Call/Signal, performance, admin-account, audit and platform-settings access. May assign ALPHA_PLUS visibility. Authors may not approve their own content; an independent OWNER reviewer may also publish a Call.
- **EDITOR:** read private articles, Opportunity drafts and own Call drafts; create, update and submit articles, Opportunities, Calls and their draft updates for review. Cannot request changes, approve, publish, archive, manage admins, view/change performance records, or read the audit log.
- **ANALYST:** same article, Opportunity and Call draft workflow as EDITOR, plus read/create/update/submit performance records. Cannot request changes, approve, publish, archive, revoke performance records, manage admins, or read the audit log.
- **Call visibility:** only OWNER may assign ALPHA_PLUS. Public DALs exclude ALPHA_PLUS. Member-facing DALs require a valid Member session and a current, unexpired and unrevoked ALPHA_PLUS entitlement. The visibility label and the member entitlement are separate controls.
- **Approval and publication:** OWNER-only. The Call author cannot approve their own Call; the independent reviewer may publish it. The author/reviewer separation and lifecycle state are enforced inside the trusted service and by SQLite triggers.
- The permission matrix is the coarse-grained role gate. Object ownership, audience visibility, workflow transitions, parent Opportunity state, review independence and issued-term immutability are enforced separately in the trusted service/DAL and database triggers; they are never inferred from UI state.

### Security engineering baseline

- Target **OWASP ASVS 5.0 Level 2** for the public site and especially the privileged admin surface; document exceptions rather than claiming blanket compliance.
- Threat-model each new trust boundary/high-impact workflow: assets, actors, entry points, abuse cases, mitigations and security tests.
- Centralize session verification and authorization close to protected data. Enforce least privilege, default-deny and object/operation-level permissions.
- Better Auth with the Prisma SQLite adapter is implemented for restricted admin authentication. Preserve trusted first-OWNER provisioning, disabled public registration, database-backed sessions, login throttling, deactivation/revocation checks and the admin-auth smoke test. Do not treat admin authentication as member/subscriber authentication.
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
- The V1 schema is used by article/project content workflows and Call live-event writes. Admin write endpoints validate the same schemas server-side after session/role checks; publication routes enforce review and visibility gates, and public DALs validate stored documents again before returning DTOs.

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
- [x] Next.js App Router, React, TypeScript, Tailwind and public route shells.
- [x] Node 22 toolchain, committed npm lockfile, deterministic CI scripts and test suite.
- [x] Prisma 7.10.1 + SQLite `better-sqlite3` adapter, committed migrations, WAL, foreign keys, integrity triggers and encrypted backup/restore utilities.
- [x] Restricted Better Auth admin sign-in, trusted OWNER provisioning, database-backed sessions and login throttling.
- [x] Deny-by-default OWNER/EDITOR/ANALYST permissions and authenticated admin workflows.
- [x] Article CMS, categories, source library, rich-text validation/rendering, immutable revisions and independent OWNER review.
- [x] Existing Project/ProjectTranslation CMS, Project Update CMS, immutable revisions, independent OWNER review, publish/archive transitions and published-only public detail pages.
- [x] Additive Opportunity identity on the Project root, including type, optional token identity, chain-aware contract uniqueness, verified-link fields, admin editing and published-only public display.
- [x] Dedicated Call/Signal schema, exact-decimal price contracts, quote symbol, invalidation rule, multi-setup uniqueness, revision/event/source tables, SQLite lifecycle and append-only triggers.
- [x] Call admin APIs/pages, role/ownership guards, independent review, Alpha Plus label restriction, public-only Call DAL, public list/detail, related Calls on Opportunity profiles and sitemap integration.
- [x] Server-only public DALs with minimal DTOs; public pages and sitemap filter publication and audience visibility at data-access level.
- [x] Canonical metadata, Open Graph/Twitter metadata, Organization/WebSite, Article/Report JSON-LD and crawler policy foundation.
- [x] Exact-decimal TEXT storage for the existing PerformanceRecord fields and canonical decimal-string validation primitives.
- [x] Full CI passed at commit `584cd7f86989208977efa73d84a5308372e2be82`, run `47526626835`: npm audit, Prisma validation/generation, SQLite migrations/drift, typecheck, lint, test suite, production build and admin-auth smoke test.

### Implemented on main — manual visual QA pending
- [x] Replaced outdated product positioning in PROJECT.md/README and aligned the public brand shell with MEMELAND's DEX opportunity-intelligence identity.
- [x] Added responsive public header/footer, dark trading-oriented design tokens and controlled meme-culture accents.
- [x] Rebuilt the home page around discovery, trading setups, mid-term opportunities, process and performance integrity without fabricated market data.
- [x] Added structured Opportunity/token identity while preserving all legacy Project content, revisions and source relationships.
- [x] Added admin Opportunity identity forms, detail/review display and published-only public identity presentation.
- [x] Added a separate Call/Signal model supporting multiple numbered setups per opportunity, quote-denominated decimal prices, explicit invalidation rules, source evidence and risk labels.
- [x] Added Call draft creation/update, independent OWNER review, issue/publish, archive, immutable revisions and append-only live event timeline.
- [x] Added public Calls directory/detail and related public setup cards on TOKEN Opportunity profiles; Alpha Plus and incomplete legacy Calls are excluded.
- [x] Added quick Call creation from a published TOKEN Opportunity and shared published-token opportunity selection for authorized Call creators.
- [x] Added tests for token identity, Call decimal precision, lifecycle, immutable revisions/events, legacy migration markers and public/private visibility.
- [ ] Perform manual browser/viewport, keyboard and reduced-motion QA for the public and admin workflows; this has not been run from the available environment.
- [x] Standardize public empty states with the approved geometric M emblem across Home, Market, Research, Opportunities and Updates; automated contracts guard the shared component and mobile metadata legibility.
- [x] Add localized loading skeletons only to public Market and Updates listing routes; keep root/admin and detail routes outside streaming loading boundaries to preserve authentication redirects and true not-found response semantics.
- [x] Add route and global error boundaries with safe retry/Home navigation, no raw exception disclosure and reduced-motion-aware skeleton behavior.
- [x] Preserve the 307 unauthenticated Admin redirect after scoping loading boundaries; CI #47670337138 passed with 104 tests, production build and Chromium Admin/Auth + Member OTP smoke.
- [ ] Exercise forced application errors and visually review Market/Updates loading states plus error recovery at mobile/desktop sizes.
- [x] Record and implement the first brand-preserving public UX batches: shared shell, Home hierarchy, five-destination mobile navigation, Public / Alpha Plus Calls tabs, compact cards, UTC grouping, server-side filters and pagination.
- [x] Add/update public UX and filter contract tests; CI passes at commit `8a6349cc8e823f908bf6c33b0053dc3313551ecd` (run `47544688156`).

### Remaining product implementation / verification
- [x] Replace the former cartoon coin/frog symbol with the approved geometric M ribbon WebP at the shared BrandMark path; Header, Footer, Hero, Alpha Plus lock state, admin sign-in and browser favicon resolve to the same primary mark without changing route or component contracts.
- [x] Add the owner-approved DEX discovery artwork in optimized WebP for the Home Hero; keep empty states typographic and uncluttered with the primary geometric M emblem.
- [x] Add a reusable server-rendered BrandEmptyState with the geometric M emblem to Home, Market, Research, Opportunities and Updates; all displayed copy remains sourced from the existing Persian/English message dictionaries.
- [x] Improve key mobile navigation labels and Home Updates metadata from 9px to 11px without changing Estedad + Inter or financial numeral handling.
- [x] Raise functional Call, Opportunity, Research and Update metadata to 10–11px, improve small filter/admin/search labels, and resize the mobile Home brand orbit to fit above the bottom navigation.
- [x] Verify the typography/mobile Hero update in CI #47670924417: TypeScript, ESLint, all 105 tests, production build and Chromium screenshot/Admin/Auth smoke passed.
- [ ] Complete visual QA of the new identity at favicon, 36px navigation, Hero and responsive sizes; inspect every no-content/filtered state and verify compact metadata readability at narrow widths; retain Estedad + Inter and financial numeral formatting.
- [x] Add a separate invitation-only member identity with email OTP, OWNER-managed Alpha Plus grants/expiry/revocation, audit events and server-side private Call access checks. CI proves the complete OTP lifecycle against an isolated Resend mock; configure production mail secrets and complete a live inbox-to-session OTP test before release.
- [ ] Approve the performance methodology and implement evidence-backed ingestion, exact calculations, independent review, correction/revocation and public reporting. Keep all performance claims disabled until the full pipeline passes.
- [ ] Select and review DEX/token metadata and price providers; no live market feed or automated price updates are currently connected.
- [ ] Complete page-by-page visual QA, screen-reader and reduced-motion review for public and admin workflows. CI #456 screenshots have been spot-checked for the responsive admin menu, member-management page and published Update; automated tests cover keyboard access, focus visibility, OWNER-only navigation, locale direction, and horizontal overflow at desktop/tablet/mobile. Opportunity filters/cards still need detailed human review. Calls have server-side symbol, horizon and risk filters.
- [x] Implement Persian-default public routing, `/en` English routes, language switching, RTL/LTR document direction, localized Home/Calls UI, Research/Article, Opportunity and Updates list/detail UI, locale-aware metadata/sitemap, and visible source-language fallback. Automated browser QA checks Persian/English `lang/dir` and horizontal overflow at 1440px, 820px and 390px. Actual editorial body translations remain content-publishing work and must be authored/reviewed in the CMS; do not imply that English source text has been translated.
- [ ] Complete accessibility, responsive, Core Web Vitals and search-console validation.
- [ ] Add verified social preview assets, media handling and publication-triggered IndexNow if justified.
- [ ] Select single-instance production hosting with persistent disk, off-instance encrypted backup scheduling, monitoring and a provider-level restore/rollback drill.
- [ ] Publish only real, approved content and verified organizational/contact/risk disclosures.
- [ ] Bot integration; requires separate explicit approval.

## 8. Decisions and open questions

### Fixed
- MEMELAND's core positioning is DEX opportunity intelligence and trading community; research and performance transparency support that activity.
- A durable Opportunity and an individual Call/Signal are different entities. One opportunity can have multiple setups.
- The existing `Project` root is retained as the Opportunity persistence root for backward compatibility; structured opportunity and token identity fields are implemented additively.
- Token uniqueness is chain-aware and enforced on (chainId, contractAddress). Legacy research profiles stay UNCLASSIFIED until reviewed.
- Delivery type, trading horizon and audience visibility are separate Call dimensions.
- A Call requires a quote asset symbol for all exact-decimal prices and a written invalidation condition. A numeric invalidation price is optional.
- Issued Call terms are immutable. Subsequent activity is recorded through append-only events.
- Public Call reads require PUBLISHED + PUBLIC visibility, a published English TOKEN parent Opportunity, complete quote/invalidation context and valid DTO data.
- Alpha Plus is a private Call visibility label backed by a separate Member identity and server-enforced entitlement. Invitation-only Member provisioning, OTP sign-in and OWNER-managed grant/expiry/revocation are implemented; billing is not.
- Performance categories must distinguish maximum price movement, paper-signal outcome and actual execution return.
- The existing website remains a standalone application. Telegram bot storage and credentials remain isolated.
- Keep SQLite single-instance for the MVP until measured requirements justify a reviewed migration.
- Preserve Better Auth, role permissions, audit events, immutable revisions, source provenance and the current article/project CMS.
- Public performance data requires explicit methodology, evidence, independent approval and visible limitations.
- No real token, market or performance data may be fabricated.

### Open — do not silently assume
- Which DEX networks/chains are first-class in V1 and which token metadata/price providers may be used under their terms.
- Verified MEMELAND social URLs, public Telegram channel, Alpha Plus destination, membership scope and pricing. The approved geometric M ribbon WebP identity, Hero artwork and Estedad + Inter typography are now adopted.
- Site entitlement source is fixed for the initial release: the website database with OWNER-managed grants and expiry. It is intentionally not connected to bot subscriptions, an external membership provider or online payment.
- Performance methodology approval: V1 population, source evidence, price/entry/exit rules, costs, partial fills, benchmark, timezone and reporting denominator.
- Single-instance Node.js hosting provider, persistent disk, official domain, verified contact address and production retention policy.
- Persian/English URL strategy and launch sequence.
- Whether to enable GPTBot access for potential model training; currently disallowed while OAI-SearchBot remains allowed.
- Bot integration fields and event lifecycle; requires separate approval.
- The official visual identity and asset licensing, including whether the interim M mark should be replaced and which token/network marks are approved.

### SQLite MVP deployment decision — 2026-12-03

**Decision for MVP:** keep the application on one Node.js instance with one website-owned SQLite file. Prisma 7 uses `@prisma/adapter-better-sqlite3`. Production must set an absolute `DATABASE_URL` beneath persistent storage, for example `file:/var/data/memeland.db`; relative paths are development-only.

- The application enables WAL, foreign keys and a bounded busy timeout during readiness.
- Run a single application instance; SQLite file writes serialize. Do not point multiple application replicas at the same file or deploy the database on an ephemeral/serverless filesystem.
- Use the committed Online Backup API utility and AES-256-GCM format; keep the 32-byte key separate from database/backups, store artifacts off-instance, and perform provider-level restore drills.
- A future move to managed SQLite-compatible storage or PostgreSQL is a separate, reviewed migration triggered by measured capacity/availability requirements.

**Hosting provider remains open.** Evaluate a single-instance Node.js host with persistent disk, backup/export capability and EU region. Do not choose a serverless host with ephemeral function storage for a local SQLite file.

## 9. MEMELAND product-alignment and MVP delivery roadmap

A phase is complete only when its acceptance gate passes. The existing security, authentication, editorial CMS, SQLite and public-content foundation must be preserved while the product is reshaped around the real brand.

### Delivery rules
- Work on `main` as requested; inspect the current tree and relevant dependencies before each coherent change.
- Keep one complete product slice per change set: inspect → design → implement → test → review → update this file.
- Never add fake token data, market prices, performance records, member content, official URLs or brand assets.
- No live provider or Telegram integration until ownership, source contract, limits, failure behavior and terms are reviewed.
- No paid/member-only content may be exposed before entitlement enforcement exists.
- Report actual checks and commit IDs; no claim of production readiness without deployment evidence.

### Phase 0 — Brand truth and product contract
**Status: COMPLETE — documented in PROJECT.md and README.md**

Scope:
1. Replace the old research-publication positioning across project documentation with DEX opportunity-intelligence positioning.
2. Define Opportunity, Call/Signal, Live Update, Research Article and Performance as distinct product concepts.
3. Establish public vs Alpha Plus visibility boundaries and prohibit public exposure of paid content.
4. Define performance language and prevent maximum token price movement from being presented as member profit or actual execution return.
5. Record remaining approvals: verified social links, Alpha Plus access destination, price/market providers and performance methodology approval.

Acceptance:
- README and this control file describe the same real product.
- No implementation task assumes an unverified brand link, member entitlement, market feed or performance rule.
- The next code change has a file-level scope and migration compatibility plan.

**Exit artifact:** approved product contract and sequenced implementation plan.

### Phase 1 — Brand visual system and public navigation
**Status: IN PROGRESS — responsive public/admin navigation and the approved geometric M ribbon WebP identity are implemented; CI validates RTL/LTR, keyboard focus and viewport overflow; broader human visual/screen-reader QA and approved public/community destinations remain pending**

Scope:
1. [x] Create the first MEMELAND design-system pass from the existing dark/mint foundation, adding restrained meme-culture tokens and consistent market-data styling.
2. [x] Build a shared site header, responsive navigation and footer; Opportunity/token identity components are now provided by the Opportunity profile UI.
3. [x] Establish controlled emoji accents and text-supported labels; final iconography and keyboard/assistive-technology QA remain pending.
4. [x] Replace the previous cartoon identity with the geometric M ribbon WebP, used through the shared BrandMark integration in Header, Footer, Hero, Alpha Plus lock state, admin sign-in and browser favicon.
5. [x] Add the approved geometric M emblem to shared empty states without fabricating content.
6. [x] Adopt licensed, self-hosted Estedad + Inter typography and preserve the existing dark/mint/gold design foundation.
7. [x] Rebuild the homepage around discovery, calls/setups, mid-term opportunities, performance integrity and Research & Insights.
8. [x] Update public navigation, shared PageFrame and admin terminology while preserving existing admin workflows.

Acceptance:
- [x] Public page copy expresses DEX opportunity intelligence rather than generic research publishing.
- [x] Automated desktop/tablet/mobile navigation, keyboard focus, locale direction and overflow checks pass in CI; [ ] complete human review of reduced motion, screen-reader behavior and all page layouts.
- [x] No fake live tickers, token prices, calls or performance numbers appear.
- [x] Existing admin authentication smoke test passes.
- [ ] Manually inspect complete article, opportunity and Call workflows in the browser.

**Exit artifact:** coherent brand system, shared public shell and product-aligned homepage.

### Phase 2 — Opportunity domain and public discovery
**Status: CORE IMPLEMENTATION COMPLETE — additive migration, admin editing and public published-only profiles are in main; browser QA and discovery refinements remain**

Scope:
1. [x] Map current Project/ProjectTranslation fields, revisions, source links and relationships before schema changes.
2. [x] Add Opportunity type and optional token identity, chain-aware contract uniqueness, verified links and token metadata provenance fields.
3. [x] Extend the existing Project root through an additive migration; preserve all old content/history and keep legacy rows UNCLASSIFIED.
4. [x] Implement server validation, admin create/edit/review workflow, published-only DAL and Opportunity list/detail pages.
5. [ ] Add polished filters/search for persisted Opportunity fields where useful; do not invent filters for unavailable market data.
6. [ ] Add verified token/logo/network marks only through known assets or approved data sources.

Acceptance:
- [x] One opportunity can represent a token, protocol, product or narrative; token-only fields stay optional.
- [x] No duplicate token identity across the same chain/contract pair.
- [x] Old article/project data, revision history and source relationships survive migrations.
- [x] Public queries expose only approved, published opportunities and never raw drafts.

**Exit artifact:** Opportunity identity, admin workflow and published-only public discovery are implemented.

### Phase 3 — Calls, setups and live updates
**Status: CORE IMPLEMENTATION COMPLETE — multi-setup Call domain, review/issue workflow, price context, event ledger and public/private boundaries are implemented; manual QA remains**

Scope:
1. [x] Design a separate Call/Signal aggregate linked to a TOKEN Opportunity.
2. [x] Model independent axes for delivery type, horizon and visibility, with an explicit status lifecycle.
3. [x] Support multiple numbered setups per opportunity, quote-denominated decimal entry/targets, optional invalidation price, required textual invalidation rule, risk labels and source evidence.
4. [x] Preserve original terms in revision snapshots; issued entry/targets/invalidation/quote context are immutable and later changes use appended events.
5. [x] Model live-trade commentary as attributed, timestamped append-only events linked to a setup.
6. [x] Build Call creation/edit, review/request-changes, publish/archive, list/detail, related Opportunity cards and public/private authorization.
7. [x] Exclude Alpha Plus records from public list/detail, related-content queries and sitemap. [x] Enforce private Call reads through separate invitation-only Member authentication and active server-side Alpha Plus entitlements.

Acceptance:
- [x] A token can have multiple independent calls/setups without overwriting prior history.
- [x] Original issue time, entry terms, quote unit, invalidation rule and all subsequent events are auditable.
- [x] Public endpoints cannot return Alpha Plus-only data, drafts, incomplete legacy price-context records or Calls whose Opportunity profile is not English-published.
- [x] Manual creation works without a live market provider.
- [x] CI browser smoke now creates a test-only TOKEN Opportunity and Call through the real OWNER/reviewer APIs, rejects self-approval, issues the Call independently, appends a live event and captures Persian/English public Call details plus the authenticated admin Calls list, creation form and published workbench at desktop/tablet/mobile widths. Admin detail uses explicit UTC timestamps, correct revision singular/plural labels and long-value wrapping. Mobile public screenshots also capture the price-plan, timeline and source sections after scrolling into view.
- [ ] Manual human QA of Call authoring, review ergonomics, accessibility and full detail-page visual polish remains pending.

**Exit artifact:** core Call/Signal CMS, public archive/details and append-only setup timeline are implemented.

### Phase 4 — Trustworthy performance and reporting
**Status: BLOCKED ON METHODOLOGY APPROVAL**

Scope:
1. Obtain explicit owner approval/amendment of `docs/performance-methodology-v0.1.md`.
2. Define paper-signal records separately from actual executions and raw price movements.
3. Implement evidence-backed entry/exit observations, exact decimal calculations, fees/slippage policies, partial exits, cancellation, open/closed/revoked lifecycles and idempotent imports.
4. Require independent reviewer approval and visible correction/revocation history.
5. Build admin reporting and public summaries only from approved calculations.
6. Show sample size, period, record class, source timestamp, method version and limitations beside every aggregate.

Acceptance:
- Every public metric is reproducible from preserved evidence and a versioned methodology.
- Maximum price movement is never labelled as member profit or actual ROI.
- Losing, cancelled, open, incomplete and revoked records follow the approved inclusion policy.
- Alpha Plus outcomes are not exposed through public endpoints.

**Exit artifact:** auditable performance ledger and methodology-led public reporting.

### Phase 5 — Editorial, community and integration refinement
**Status: IN PROGRESS — Persian-default bilingual routing, translated public UI surfaces, invitation-only Member OTP and server-enforced VIP access are implemented; content translation, official destinations, provider selection and final QA remain**

Scope:
1. [x] Keep Research as the primary content destination and retain the existing article workflow and source library.
2. [ ] Add verified About, Contact, Risk Disclosure and Community paths only after owner-approved content and destinations exist.
3. [ ] Add an Alpha Plus CTA only with an owner-confirmed official destination and accurate description.
4. [ ] Evaluate optional Telegram publishing/import synchronization only after a separate data-contract and security review.
5. [ ] Evaluate DEX/token metadata and price providers against source reliability, licensing, rate limits, timestamp quality and outage behavior.
6. [x] Implement Persian-default routing, English `/en`, locale dictionaries, language switching and the RTL/LTR baseline. [ ] Complete translation of all remaining secondary/admin/email surfaces and editorial CMS content.
7. [ ] Complete SEO, accessibility, responsive, security and field-performance checks.

Acceptance:
- Articles remain separate from calls and opportunities.
- Every external link is official and owner-verified.
- No subscriber-only content is exposed without server-side entitlement checks.
- No integration is described as live before it is deployed and monitored.

**Exit artifact:** integrated, bilingual-ready MEMELAND public experience.

### Phase 6 — Production operations
**Status: NOT STARTED**

Scope:
1. Select a single-instance Node.js host with persistent storage and a verified EU region.
2. Configure production domain, TLS, secrets, migrations and rollback.
3. Set backup scheduling, off-instance encrypted storage, monitoring and a demonstrated restore drill.
4. Validate health/readiness, rate limits, security headers, logging, privacy and retention.
5. Verify real editorial content, official brand links, legal/risk disclosures and ownership.
6. Complete production smoke tests and incident/rollback documentation.

Acceptance:
- Production deployment is repeatable and rollback is understood.
- Backup restore is demonstrated from off-instance storage.
- Public, admin, opportunity and call journeys pass production tests.
- No unresolved critical/high security issue; all known limitations are recorded.

**Exit artifact:** deployed and operational MEMELAND platform.

### MVP completion definition
The MEMELAND MVP is accepted only when the brand identity is clear, visitors can discover real opportunities and calls, public/member visibility is enforced, performance statements are methodologically governed, the CMS is operable, admin/security controls remain intact, bilingual/accessibility needs are addressed to the agreed scope, and production backup/restore plus rollback have been demonstrated.

**Explicitly not assumed for MVP:** wallet connection, custody, automated execution, exchange integrations, paid subscriber accounts, in-site payment processing, live market feeds, guaranteed returns or automatic Telegram synchronization.

## 10. Protocol for every future AI session

1. Read this file before inspecting or editing code.
2. Inspect relevant implementation; do not assume the plan is implemented.
3. Pick only the next unchecked item unless a blocker requires a dependency fix.
4. Make the smallest coherent change; avoid broad rewrites and unnecessary comments/files.
5. Run relevant checks and record exact results, including failures.
6. Update this file: status, decisions, risks, next action.
7. Report changed files, commits, checks actually run, and anything unverified.
8. Never claim deployment, integration, or production readiness without evidence.

**Next task:** continue route-by-route QA for authenticated Member account and Admin/editorial workspaces, prioritizing responsive tables, keyboard interaction, validation recovery, permission-denied and empty states. Home, Market, Opportunity and Research directories/details, Updates, About, Contact and Track Record/Performance are covered by the recorded CI runs and screenshots. Article detail now has an isolated published fixture and browser screenshots for both locale routes at 360/390/768/1024/1440 widths. Manual screen-reader/assistive-technology and reduced-motion review still require a human pass; production deployment and real email checks remain separate release gates. Add a dedicated isolated published-Article CI fixture before claiming Article-detail browser visual acceptance. Manual screen-reader/assistive-technology testing and reduced-motion review still require a human pass; production deployment and real email checks remain separate release gates. The Home, Market, Opportunity directory, Updates, Research directory, Opportunity detail and public Call detail changes are verified by the recorded CI runs and screenshots. Focus on reading hierarchy, source provenance, long text and financial-value wrapping at mobile/tablet widths. The Home mobile Hero stack (CI #634), Market single-result layout (CI #635), Opportunity directory (CI #637), Updates archive (CI #638) and Research directory (CI #639) are verified on `main` with real-browser screenshots. CI verification is not a production deployment or a manual screen-reader audit. The Market single-result layout and functional text sizing are now verified in desktop/mobile Persian and English screenshots (CI #635, artifact 16198292622). The Home mobile Hero stack is also verified (CI #634). The repository-wide runtime/import and dependency review has been completed across the 144 TS/TSX source files and route, Next.js entrypoint, CLI, configuration, backup/restore, test and asset references; do not remove unresolved modules or packages based only on zero-result search. The Priority 2 CSS selector-to-markup review is closed: all 230 unique global class selectors were checked against 68 TSX files; 223 had direct literal references, the four dynamically composed Call risk variants were retained, and only three confirmed dead selectors were removed (.font-latin, .site-nav__action and .runtime-loading__line--short). Thirty-five selectors with multiple route/responsive blocks were retained because their contexts differ; no exact duplicate selector/context/body blocks, duplicate declarations or empty rules remained. The brand wordmark uses the locally bundled Space Grotesk variable font; Estedad remains the Persian reading font and Inter remains the Latin UI/data font. The OWNER-only Audit Log remains read-only and exposes only allowlisted metadata. Manual screen-reader/assistive-technology review and production deployment checks remain separate release gates. Live market prices and Performance reporting remain blocked until providers and methodology are approved; payments and bot synchronization remain deferred.

## Brand strategy and implementation roadmap (2026-12-07)

The owner-supplied brand/product brief has been consolidated into:
- [`docs/brand-product-strategy.md`](./docs/brand-product-strategy.md) — brand identity, product promise, target pages, content contracts, Calls, Track Record, Hall of Fame, Community/Rewards, admin scope and explicit non-goals.
- [`docs/implementation-roadmap.md`](./docs/implementation-roadmap.md) — phased implementation sequence, priorities, dependencies, acceptance gates and first implementation task.

These documents supplement rather than replace this control file and the existing [`docs/ux-rebuild-plan.md`](./docs/ux-rebuild-plan.md). Keep the current Market-first navigation, Persian-default/English-`/en` locale contract, existing Opportunity/Call domains, immutable issued Call history, invitation-only Alpha Plus access and server-side publication boundaries unless the owner explicitly approves a change.

The proposed 25% contributor reward pool, subscription billing, public self-registration, live market-data integration and public performance calculations are not implemented or approved for implementation. Performance methodology remains a draft. Do not expose unsupported statistics, Hall of Fame multipliers or reward promises. Implement in small phases on `main`, preserving data and routes; update these documents with evidence after each completed phase.


## 2026-12-07 — UX implementation started

The first shared design-system batch is on `main`: centralized responsive layout/spacing/typography/radius tokens, a 1200px public content measure, 740px article reading measure, consistent public header rhythm, refined Home/Research spacing, touch-target sizing and explicit Persian/mobile typography rules. A regression test protects the shared sizing and responsive contract. See `docs/ux-rebuild-plan.md` Phase 11 and `docs/implementation-roadmap.md` implementation log. CI and real-browser viewport review are pending; this is not yet a completed UX phase.


## 2026-12-08 — Approved M ribbon identity and Opportunity workspace

The owner approved the generated geometric M ribbon emblem and the DEX discovery artwork. Both are optimized as WebP files and used in the shared BrandMark, favicon, Home Hero and common empty states. The former frog/coin SVG identity and standalone cartoon mascot are removed from the runtime assets. The Home Hero keeps its selectable, locale-aware copy in HTML; only the artwork is an image.

The admin Opportunity directory now consumes the service's existing pagination contract at 20 records per page, with safe page parsing and functional Previous / Next navigation. Its row timestamps are explicitly UTC. Public Opportunity data, publication gates, token identity constraints and independent reviewer workflow are unchanged.


## 2026-12-08 — Canonical EVM opportunity identity

A follow-up Opportunity integrity pass canonicalizes EVM (`eip155:*`) contract addresses to lowercase in the application schema and enforces that form with SQLite triggers. The additive migration normalizes existing EVM records in place; if two historical records collide after normalization, the unique index makes migration fail closed instead of silently merging or deleting either record. Case-sensitive Base58 identities such as Solana addresses remain unchanged. The database integration tests cover legacy normalization, rejected mixed-case EVM writes, duplicate detection and distinct case-sensitive Solana addresses.


## 2026-12-08 — Complementary MEMELAND brand asset family (verified)

The existing geometric M ribbon and Home Hero artwork remain unchanged. Two original transparent WebP supporting assets are now in their approved, narrowly scoped placements:

- `memeland-frog-coin.webp`: 288×288, 7,316 bytes, transparent. Used only in the About page's meme-culture editorial section. It is not a token identity, endorsement or trading signal, and it is not present in the global header, footer, shared BrandMark or generic empty states.
- `memeland-market-radar.webp`: 128×128, 3,264 bytes, transparent. Used only as a 22px decorative motif in the Market filter summary. The repository blob was replaced with the exact validated local WebP bytes after Chromium exposed a decode failure in the earlier stored blob; the source file is served directly without Next.js optimization.

About text remains in the bilingual message catalog: Persian is the default and English remains under `/en`. No copy, logos or CTAs are baked into images.

**Verification passed:** GitHub Actions run `47939696040` on commit `3020ad2dbf12c0fdda487d34ff70ed8139849af6` completed successfully. The run passed `npm ci`, `npm audit`, Prisma validation/generation, migrations and drift check, TypeScript, ESLint, all tests, production build, Chromium installation, and Admin/Auth browser smoke. The screenshot artifact contains 131 PNGs covering 360px, 390px, 768px, 1024px and 1440px viewports. Persian and English About/Market screens were inspected; the M mark remains primary and the supporting assets stay route-scoped. Automated CI and screenshot QA do not equal production deployment or a full manual accessibility audit.

No data model, migration, access rule, URL or Opportunity workflow was changed in this identity phase.


## 2026-12-08 — Priority 2 audit, first safe cleanup

The first read-only dependency/reference pass checked the Better Auth configuration and CLI adapter, signed locale flow, public/admin route boundaries, decimal and Opportunity/Call contracts, loading/error boundaries, SQLite backup/restore scripts, CI mail mock and SQLite trigger extras. These all have live runtime, test, CLI or documented integrity uses; none was removed.

The global stylesheet contains many repeated selectors because its current rules layer shared tokens over earlier component styling and responsive breakpoints. Those differing declarations were retained. Two exact duplicate declarations inside the same media queries were removed only after verifying identical selector, context and value: one redundant `.site-mobile-menu { display: block; }` and one redundant mobile `.home-update-row { padding-block: 14px; }`. Regression assertions now enforce a single declaration for each. No file was deleted, no package was removed, and no DOM/style behavior was intentionally changed.


### Priority 2 — stylesheet deduplication follow-up

A declaration-level CSS pass identified 19 repeated same-value properties after the first two exact duplicate rules were removed. The repeated properties were checked for matching selector + media context and for any intervening conflicting declaration. The second occurrence was removed only where the earlier declaration still supplies the same value and no later conflicting value is bypassed. Responsive values with different breakpoints and selectors remain untouched. Tests now guard the two exact duplicate rules and two representative late-layer duplicates. No component, DOM structure, route or data contract changed.


### Priority 2 — verified duplicate removal

The unreferenced `src/app/admin/sign-out-button.tsx` was an almost byte-for-byte duplicate of the shared `src/components/admin-sign-out-button.tsx`. Repository code search found no importer for the app-local copy; the only consumer is `src/components/admin-header.tsx`, which imports the shared component by its explicit relative path. The app-local file is not a Next.js route entrypoint. The duplicate was removed, and a contract test now asserts that AdminHeader continues to use the shared component and the duplicate path stays absent.


### Priority 2 — verified dead exports removed

The repository-wide usage search found no consumers for `formatNumber`, `formatCurrency` or `formatPercent`; each symbol existed only in `src/lib/i18n/format.ts`. They accepted JavaScript `number` values and were not used by the current UI or domain code. Removed these unused exports while retaining the actively used `formatDate` (which normalizes to UTC). No call-price or performance decimal handling was changed; those continue to use canonical decimal strings and the dedicated performance contract.


### Priority 3 — Opportunity authoring UX improvement, first batch

The current Opportunity workflow, reviewer independence, publish gate, audit trail and data contracts remain unchanged. The first UX pass adds:
- Field-level validation rendering from existing Zod API issue paths, including token ticker, chain identifier, contract/mint address, content fields, URLs, source references and update title/body.
- Accessible invalid-state metadata via `aria-invalid` and `aria-describedby`; errors are cleared as their corresponding fields are corrected.
- A paginated “Load more sources” control in the existing Opportunity and Update evidence picker.
- Edit pages merge already-attached source references into the initial list, so an attachment outside the first 50 remains visible and selected.
- The admin Source Library now uses its existing page/pageSize API contract for previous/next navigation.

No additional evidence requirement, role, workflow state or commercial behavior has been introduced.


### Priority 3 — Opportunity UX browser verification expansion

The previous CI run confirmed the existing update workflow and its desktop/mobile evidence form. The next browser pass additionally opens the authenticated Opportunities directory, New Opportunity form and both pages of the Source Library at desktop/tablet/mobile widths. It submits a browser-only TOKEN draft with a deliberately credential-bearing official website URL, verifies the server Zod issue is attached to the website field through `aria-invalid`/`aria-describedby`, corrects the URL and verifies the field error clears. The invalid draft is never persisted.


The validation fixture uses stable kebab-case error IDs (including camelCase API field names such as `websiteUrl`) so every `aria-describedby` target remains deterministic and selector-friendly.


### Priority 3 — source pagination end-to-end coverage

The browser smoke now seeds more than one 50-item source page in its disposable SQLite database, verifies the initial Opportunity picker shows exactly 50 sources, clicks “Load More Sources”, and waits for additional source checkboxes returned by the authenticated API. The Source Library smoke also asserts the first page exposes a Next link. These fixtures are local to CI and are never applied to a deployed database.


### Priority 3 — Phase 14 acceptance evidence (2026-12-08)

- **Verified commit:** `adf18fed31a504fbab42756ffefeff86ffa7ff47`.
- **CI:** [run 48040879450](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48040879450) completed successfully: npm audit, TypeScript, ESLint, full tests, production build, Chromium install, Admin/Auth browser smoke and screenshot upload.
- **Evidence pagination:** the disposable CI SQLite fixture contains more than 50 source references. Chromium asserted exactly 50 initially, clicked the real Load More button and verified the next API page appended additional checkboxes. No fixture rows are written to a deployed database.
- **Field validation:** a credential-bearing public URL was rejected by the existing Zod contract; its issue rendered under the matching field with `aria-invalid` and `aria-describedby`; correcting the URL cleared the message and invalid state. The intentionally invalid draft was not saved.
- **Responsive routes:** authenticated Opportunities, New Opportunity and Source Library (pages 1 and 2) passed desktop (1440px), tablet (820px) and mobile (390px) browser assertions. Public route checks continue to cover the existing 360/390/768/1024/1440 sizes.
- **Screenshots:** artifact `16159310704`, 145 PNGs. Desktop/mobile Opportunity form and Source Library pages were reviewed; the 50+ source list is long by design but scrolls without horizontal overflow.
- **Policy preserved:** no schema migration, data contract, role, source requirement, author ownership, independent-review gate, publish gate, revision model or audit behavior was changed in this UX phase.

Phase 14 is complete. Screen-reader and reduced-motion review, a broader page-by-page visual audit and production deployment checks remain separate follow-up work.


### Priority 2 — remove unimplemented bot environment placeholders

The website explicitly remains independent from the Telegram bot until a separately reviewed adapter and data contract exist. `BOT_INTEGRATION_ENABLED`, `BOT_INTEGRATION_BASE_URL` and `BOT_INTEGRATION_TOKEN` had no runtime consumer; their only occurrences were the environment schema, `.env.example` and a test asserting the default `false`. Removed these dormant settings and their validation so operators are not invited to configure a non-existent integration. The future integration contract and isolation requirements remain documented in this file. No bot database or credential is accessed.


### Priority 3 — reviewer feedback visibility

The review service writes every `PROJECT_CHANGES_REQUESTED` and `PROJECT_UPDATE_CHANGES_REQUESTED` reason to immutable AuditEvent metadata. The admin detail DTO returns the latest reason, requesting OWNER display name (or “Former admin”), and UTC timestamp directly from that audit record. Opportunity and Update detail pages show a shared “Latest review feedback” section while the item is Draft or In Review; the section is hidden after Approval/Publish/Archive. The author can edit and resubmit while retaining the historical reason. No mutable review-comment field or schema migration was added.


### Priority 3 — reviewer feedback browser review

The successful run `48045622668` on commit `604b6aa697826eb5f937483cf3b34eeb692e1775` exercised the reviewer-to-author return flow, rendered the exact reason on the author's Draft detail, and verified edit/resubmit followed by independent OWNER approval and publication. The 148-image artifact `16160138755` was reviewed: the reviewer panel is clear on desktop, and the author's reason card wraps legibly on the 390px mobile layout. A final smoke assertion now also checks the reason card disappears after publication. No workflow rules or schema changed.


### Priority 3 — Phase 15 acceptance evidence (2026-12-08)

- **Verified commit:** `09da8185f47c7ce8c15fa9b25d32fad4e68da857`.
- **CI:** [run 48046527208](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48046527208) completed successfully: npm audit, TypeScript, ESLint, full tests, production build, Chromium install, Admin/Auth smoke and screenshot upload.
- **Review lifecycle:** an independent OWNER returned an Update with a meaningful reason; the author saw the exact reason, reviewer display name and UTC time on the Draft detail; edited and saved a new revision; re-submitted; the independent OWNER approved; the author published. The smoke also verifies the feedback panel disappears after Publish.
- **Visual review:** artifact `16162105261`, 148 PNGs. Reviewer In Review desktop, author Draft feedback desktop and mobile were inspected. The reason wraps legibly on the 390px mobile layout; no clipping or horizontal overflow was observed in the inspected screens.
- **Data/security:** feedback is read from the latest matching immutable AuditEvent, scoped to the private target and existing author/OWNER access check. Only the reason, reviewer display name and UTC timestamp are returned; no new DB field, migration, role or permission was added.
- **Phase 15 is complete.** The broader Priority 2 import/export/CSS/dependency audit remains open and is the next task. Screen-reader/reduced-motion QA and production deployment checks remain separate follow-ups.
