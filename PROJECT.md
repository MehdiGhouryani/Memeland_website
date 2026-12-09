# MemeLand — AI Implementation Contract

> **Single source of truth** for ChatGPT, AI coding agents, developers, and future implementation sessions.
> Read this file before changing the repository. Follow it as an executable project brief, not as optional background reading. Keep it current after every meaningful implementation batch.

**Last verified:** 2026-12-09  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Default branch:** main  
**Product:** MemeLand — a DEX opportunity-intelligence and trading-community platform.

---

## 0. Instruction priority and working role

Act as the senior product engineer, UX engineer, and QA owner for this repository.

Follow this priority order:

1. The repository owner's latest explicit instruction.
2. This file: the authoritative implementation contract and current plan.
3. The existing code, database schema, tests, CI behavior, and verified product decisions.
4. The brand/product brief in [docs/brand-product-strategy.md](./docs/brand-product-strategy.md), as a reference for business and brand intent.
5. The performance proposal in [docs/performance-methodology-v0.1.md](./docs/performance-methodology-v0.1.md), only as a draft requiring explicit owner approval.

When two sources conflict, do not silently invent a compromise. Preserve current security/data behavior and ask for approval only when a genuine owner decision is required. Never treat an old chat summary, an old commit note, or an unverified assumption as stronger evidence than the current repository.

**Do not create another project-control file, AI prompt, implementation roadmap, UX plan, handoff document, or parallel progress log.** Put implementation instructions, priority order, current status, decisions, and the next task in this file. Keep the README as a user/developer entry point, not a second project plan.

## 1. Required protocol for every implementation session

Before editing:

1. Read this entire file and the relevant README sections.
2. Inspect the current branch, working tree, latest commit, and latest relevant CI result. Never assume the repository is still at the last-mentioned commit.
3. Inspect the actual source, tests, route, styles, data contracts, and callers affected by the requested change. Search references before renaming or deleting files.
4. Identify the smallest coherent change that satisfies the owner's request. Do not bundle unrelated cleanup, refactoring, product changes, and visual redesign.
5. State important risks or scope boundaries briefly when useful; then execute the task rather than repeatedly asking for already-provided information.

While editing:

- Preserve working functionality and public URLs unless the owner explicitly approves a change.
- Prefer small, reversible changes. Do not mass-rewrite stable files or introduce abstractions without a demonstrated need.
- Keep server-side authorization and data filtering authoritative. A hidden button, disabled control, client-side filter, or URL convention is never a security boundary.
- Keep user-facing copy in the existing typed message dictionaries. Do not add scattered hard-coded Persian/English strings.
- Do not add packages, database models, environment variables, migrations, integrations, or deployment services without a concrete requirement.
- Never fabricate content, data, people, authors, token details, prices, sources, social links, performance numbers, or live status.
- Treat external input and admin writes as untrusted. Validate at the trust boundary and return safe, non-sensitive errors.
- Preserve exact decimal strings for financial values. Do not convert price/quantity values to JavaScript floating-point numbers for business calculations.
- Never connect the website to the Telegram bot database or reuse bot credentials.

After editing:

1. Run the narrowest relevant tests first, then the required repository checks.
2. For UI work, capture and inspect real browser screenshots at the affected locales and viewport sizes. A successful build or a screenshot test alone is not visual acceptance.
3. Report exactly what changed, what checks actually passed, what remains unverified, and any owner decision still needed.
4. Update this file's current status and next task. Remove stale status rather than appending another long dated history.
5. Commit one coherent, verified batch. Do not claim production deployment or real email delivery from CI mocks.

## 2. Product truth and scope

MemeLand is an evidence-led DEX opportunity-intelligence platform and trading community. Research and analysis support the Market product; they are not substitutes for it.

### Public experience

- **Market — primary product destination:** /market is the only public listing entry point for Calls. It exposes URL-backed Public and Alpha Plus channels. Market cards link to stable Call detail routes at /calls/[slug].
- **Research — editorial library:** /research contains Articles. Opportunities live at /projects; their profiles live at /projects/[slug]. The chronological Updates feed lives at /updates. These are related Research destinations, not competing primary navigation items.
- **Home:** explain the product clearly, make Market the dominant action, show only real published content, and provide a restrained route into Research.
- **Utility pages:** About, Contact, and risk disclosures are supporting destinations. Show only owner-verified details.
- **Performance:** remains non-indexable and must not make numerical or outcome claims until the methodology, evidence pipeline, calculation rules, and review process are approved and implemented.

### Distinct product concepts

- An **Opportunity** is a durable profile for a token, protocol, product, ecosystem, or narrative.
- A **Call/Signal** is a separate, time-stamped trading setup linked to a verified TOKEN Opportunity. One Opportunity may have multiple independent setups.
- An **Update** is later, attributed commentary connected to an Opportunity. It is not a silent edit to an issued Call.
- A **Research Article** is educational or analytical editorial content.
- **Performance** distinguishes observed market movement, a rule-based paper-signal outcome, and actual execution/account return. Never conflate them.

### Hard product boundaries

- No wallet custody, exchange connection, order execution, or automated trade placement.
- No live market-data claims until provider, licensing, attribution, timestamp cadence, and outage behavior are approved.
- No public self-registration, pricing, checkout, payment processing, automatic renewal, or self-service upgrade without an explicit commercial decision.
- No private Alpha Plus data in public HTML, APIs, metadata, structured data, search results, or sitemap.
- No fabricated token facts, contract addresses, prices, signals, authors, testimonials, contributors, communities, or performance.
- Keep Telegram bot code, database, storage, and credentials isolated. Bot integration stays disabled until a separately reviewed adapter and contract exist.

## 3. Product and engineering invariants

### Opportunity identity

- The Prisma persistence root remains named Project for backward compatibility. Public and admin language may say Opportunity.
- Opportunity types include UNCLASSIFIED, TOKEN, PROTOCOL, PRODUCT, and NARRATIVE.
- Token-specific fields remain optional for non-token Opportunities.
- TOKEN identity is chain-aware. Ticker, canonical chain ID, and contract/mint address must be validated; uniqueness is enforced on the chain/address pair.
- Never infer missing legacy metadata. Existing legacy records remain UNCLASSIFIED until reviewed.
- Preserve existing Project translations, revisions, source links, and update relationships.

### Calls and issued terms

- Calls use a separate domain and can contain multiple numbered setups per Opportunity.
- Delivery type, trading horizon, and audience visibility are separate dimensions.
- All entry, target, and optional invalidation prices are canonical decimal strings and require an explicit quote-asset symbol.
- Every setup requires a written invalidation condition, even when there is no numeric invalidation price.
- A submitted Call requires independent OWNER review. An author cannot approve their own Call.
- Once issued, setup terms are immutable. Later activity is recorded as append-only events; never rewrite original entry/target/invalidation terms.
- Public Call reads require PUBLISHED + PUBLIC visibility, a valid English-published TOKEN parent Opportunity, complete price context, and validated data. Draft, archived, incomplete legacy, and Alpha Plus records stay out of public reads and the public sitemap.
- Keep source evidence, revision snapshots, events, and lifecycle transitions intact.

### Member access and Alpha Plus

- Member identity and sessions are separate from admin authentication.
- Member access is invitation-only through email OTP. OWNER provisions the account first, then separately grants or revokes Alpha Plus with optional expiry.
- Private Call reads require a valid Member session and a current, unexpired, unrevoked server-side ALPHA_PLUS entitlement.
- Do not weaken OTP throttling, hashed OTP storage, session separation, expiry, revocation, non-enumerating responses, or server-side entitlement checks.
- CI uses a mocked email transport. It is not proof of delivery to a real inbox. Production mail requires verified deployment secrets and a live inbox-to-session test.

### CMS, sources, revisions, and audit

- Preserve the existing Article and Opportunity/Update CMS workflows, SourceReference library, immutable revision history, independent review, publication/archive transitions, and published-only public data access.
- New Opportunity Updates require their own source evidence before review/publication; do not silently inherit parent Opportunity sources.
- Sensitive actions must remain attributable and auditable. Preserve append-only audit/event behavior.
- Do not introduce a second mutable store for review feedback when the existing audit/revision history already provides the authoritative record.

## 4. Architecture and implementation rules

### Stack and topology

- Next.js App Router, React, TypeScript, Tailwind CSS, Prisma 7.10.1, SQLite through better-sqlite3, and the committed npm lockfile.
- Node.js requirement: >=22.12 <23.
- The MVP is one modular-monolith application and one website-owned SQLite database on a single application instance.
- Production SQLite requires persistent storage and an absolute database file path. Do not use ephemeral/serverless function storage or multiple application replicas sharing the same SQLite file.
- A move to a managed database or a multi-instance topology is a separate, measured, reviewed migration.

### Feature-first modular monolith

Use a **feature-first modular monolith**. Keep Next.js routes thin and put capability behavior in src/modules/[capability]/.

- Route files validate route context, invoke the application boundary, and render. They must not become business-rule or direct-Prisma-query layers.
- Keep the **Data Access Layer (DAL)** server-only. Public and Member DTOs must be minimal and filtered before they leave the trusted server boundary.
- Domain rules must not depend on Next.js, Prisma, HTTP, UI, environment variables, or vendor SDKs.
- Use explicit module APIs and clear data ownership. Do not import another module's private internals or write another module's tables directly.
- Add domain/application/infrastructure layers only when they solve real complexity. Do not create empty scaffolding.
- Use React Server Components by default. Add client components only for necessary interaction.
- Keep environment reads behind the validated server-only configuration boundary. Never read secrets in client code or expose them through NEXT_PUBLIC_*.
- Prefer boring, explicit, documented patterns. Every abstraction must remove actual duplication or enforce a real invariant.

### Database and persistence

- All schema changes require a reviewed, committed Prisma migration.
- Never use schema push as a production migration strategy.
- Preserve SQLite foreign keys, integrity triggers, append-only constraints, WAL/readiness behavior, and migration history.
- Use parameterized database access and validate writes on the server.
- Financial values use exact decimal strings and TEXT storage; no floating-point financial arithmetic.
- Cache policy must be explicit. Public approved content may be cached only with deliberate invalidation. Admin, drafts, sessions, entitlement checks, and personalized responses are private/no-store. Cache is never an authorization control.

### Safe change strategy

- Trace callers, route references, imports, tests, scripts, assets, and configuration before deleting or renaming anything.
- Delete a file only after proving it is unused, superseded, or intentionally retired. Do not infer dead code from a filename or lack of obvious imports.
- Do not repeat broad CSS cleanup or formatting changes. A previous sweeping CSS cleanup broke UI contracts and was reverted; preserve the active Tailwind entrypoint, semantic tokens, selectors, and responsive overrides.
- Keep one coherent concern per commit. Avoid drive-by edits.

## 5. Security and authorization contract

Target **OWASP ASVS 5.0 Level 2** for the public site and especially the privileged admin surface. This is a target, not a blanket compliance claim.

### Roles and trust boundaries

Roles are OWNER, EDITOR, and ANALYST. Use deny-by-default authorization and enforce it in trusted services, server actions, route handlers, and DAL operations.

- **OWNER:** full management of content, Opportunities, Calls, performance, admin accounts, audit, and platform settings. Only OWNER may assign Alpha Plus visibility or independently approve/publish.
- **EDITOR:** may create/update/submit permitted editorial and Opportunity/Call drafts. Cannot independently approve, publish, archive, manage admins, or access the audit log.
- **ANALYST:** permitted draft and analysis work under the existing permission matrix. Cannot independently approve/publish, manage admins, or access the audit log.
- Role checks do not replace object ownership, workflow-state, audience-visibility, parent-publication, review-independence, or issued-term checks.
- The Call author cannot approve their own Call. Enforce this in trusted logic and database constraints, not only in the interface.
- Admin auth is not Member auth. Never reuse an admin session as proof of Alpha Plus entitlement.

### Security baseline

- Preserve restricted Better Auth admin authentication, trusted first-OWNER provisioning, disabled public registration, database-backed sessions, throttling, deactivation/revocation checks, and the existing authentication smoke coverage.
- Use secure HttpOnly cookies, SameSite protections, Secure in production, session rotation/revocation, and rate limits for authentication and sensitive operations.
- Protect state-changing routes against CSRF and origin/host confusion.
- Validate and bound external/admin input; sanitize rich content; use safe, non-sensitive errors.
- Keep secrets out of Git, logs, client DTOs, error messages, and browser bundles. Validate required production configuration at startup.
- Preserve auditability for authentication, denied access, permission changes, edits, review, publication, revocation, and imports.
- Include negative security tests that call trusted handlers/services/DAL directly, not just hide or disable interface controls.
- Verify backup restoration, migration recovery, rate limiting, and operational incident procedures before production.

### Rich-text safety

- Persist the established versioned JSON document format.
- Allow only the existing schema's supported semantic blocks, inline marks, and validated links.
- Reject raw HTML, scripts, iframes, unsupported nodes/properties, credential-bearing URLs, unsupported schemes, and oversized documents.
- Render through React text nodes and fixed semantic elements. Never add dangerouslySetInnerHTML for CMS content.
- Reuse the same schema validation on admin writes and public reads.

## 6. Internationalization and localization

- Persian (fa) is the default public locale and uses unprefixed canonical routes.
- English (en) uses the /en prefix.
- Legacy /fa/* aliases redirect to the unprefixed Persian canonical route.
- Locale is derived from the canonical request path. The proxy must overwrite the internal locale header; an incoming client header must never select or override locale.
- Preserve the current path when switching language if an equivalent localized route exists.
- Admin routes remain English/LTR.
- Set document lang and dir correctly. Persian is semantic RTL; English is LTR. Never simulate direction by reversing DOM order.
- Use CSS logical properties rather than physical left/right declarations.
- Isolate tickers, URLs, wallet/contract addresses, symbols, and numeric values with dir="ltr" or a bidi-isolation element where needed.
- Keep strings in typed, namespaced Persian/English message dictionaries. Do not duplicate page implementations by locale.
- UI translation is not editorial translation. If CMS content has no published translation, display source-language content only with its true lang/dir and an explicit source-language notice. Never imply that an unpublished translation exists.
- Index only genuinely published locale versions. Preserve canonical and hreflang integrity.

## 7. Visual system and UX acceptance contract

### Brand and visual direction

The target is a clean, minimal, professional product experience: calm hierarchy, precise data presentation, clear actions, restrained decoration, and a distinct MemeLand identity. The interface should feel like a mature research/market product, not a casino, generic exchange template, or ornamental dashboard.

Preserve the approved brand assets and roles:

- Primary mark: public/brand/memeland-emblem.webp (geometric M ribbon).
- Home artwork: public/brand/memeland-hero.webp (decorative DEX discovery artwork; never bake copy or calls to action into the image).
- About-page accent only: public/brand/memeland-frog-coin.webp.
- Market-filter accent only: public/brand/memeland-market-radar.webp.
- Persian typography: locally hosted Estedad Variable.
- Latin/UI/market-data typography: locally hosted Inter Variable.
- Space Grotesk remains limited to the approved wordmark/brand treatment.

Do not turn supporting artwork into another logo, use random emoji as the brand mark, fabricate token/network logos, invert or CSS-filter images to force a theme, or copy another product's distinctive brand.

### Design principles

- One clear purpose and one dominant action per page.
- Establish hierarchy with typography, spacing, alignment, and content order before adding cards, borders, shadows, or decoration.
- Avoid card-on-card composition, repeated eyebrow labels, unnecessary dividers, excessive badges, and tiny functional text.
- Put essential information first. Use progressive disclosure only when it reduces cognitive load.
- Use consistent typography, responsive spacing, content widths, navigation, controls, tables, feedback, and status language.
- Make mobile layouts deliberate. Do not merely squeeze desktop grids into a phone.
- Every interactive element must work. No dead controls or visual-only buttons.
- Provide meaningful loading, empty, error, success, locked, disabled, and permission-denied states.
- Validation errors must be associated with fields, understandable, and recoverable without losing valid form input.
- Status meaning must not rely on color alone. Use text/icon/semantics as well as color.
- Provide visible keyboard focus, logical tab order, semantic labels, sufficient touch targets, and screen-reader names.
- Respect prefers-reduced-motion. Never use motion to imply live market data when content is static.
- Target WCAG 2.2 AA: normal text contrast at least 4.5:1, large text at least 3:1, pointer targets at least 24×24 CSS px or a documented exception, visible focus, and no focused control fully obscured by sticky UI. Verify computed colors and actual behavior in both themes. Do not claim conformance from CSS inspection alone.

### Quiet UX — research-backed design rules

This section is a desk-research synthesis of established usability and accessibility guidance. It is not a substitute for testing MemeLand tasks with actual visitors, members, editors, and owners.

**Minimal UX means removing competition, not removing useful information.** A quieter interface should make the next useful action and the important information easier to find. Do not hide risk, status, evidence, financial context, required form fields, or permission feedback merely to make a screen look sparse.

Apply these rules page by page:

1. **One task, one hierarchy.** State the purpose of the page clearly, give it one dominant action, and make secondary actions visually quieter. Keep the active navigation, page title, relevant context, and action feedback easy to recognize.
2. **Remove visual noise before information.** Remove repeated eyebrow labels, redundant icons, duplicate metadata, unnecessary card shells, ornamental lines, and decoration that does not aid scanning. Do not remove information needed to decide, compare, verify, or recover.
3. **Use staged disclosure for infrequent complexity.** Keep the default view focused. Put advanced filters, optional settings, long evidence details, and rarely used actions behind a clearly named disclosure. Show active filter state and make it easy to clear or change. Never hide a required field, access limitation, risk warning, or critical workflow state.
4. **Preserve system status.** After submit, save, review, publish, resend, grant, or revoke, give prompt visible feedback. Prevent accidental double-submit while pending. A quiet screen must not become a silent screen.
5. **Make errors recoverable.** Associate field errors with their labels and inputs; explain what happened and how to fix it; preserve values that were already entered. Use a page-level summary when multiple fields fail. Distinguish user-correctable validation errors from service failure and permission denial.
6. **Design tables for scanning and decision-making.** Keep only columns needed for the current task; use semantic headers; align comparable financial values consistently; keep numbers readable with tabular numerals. Prefer pagination or separated task-specific views over shrinking dense tables. On narrow screens, use labelled stacked records or a deliberately scrollable table only when column comparison is genuinely essential.
7. **Use progressive density.** Public Market and Research pages should lead with summary, identity, status, and a clear next step. Detailed evidence, full histories, and advanced analysis belong in their relevant detail context—not repeated on every card.
8. **Respect expert workflows without burdening everyone.** Admin tasks may need precise metadata and keyboard efficiency, but keep advanced details contextual and avoid turning every list into a dense control panel.
9. **Keep visual semantics consistent.** The same status, action, field, spacing, and feedback pattern should mean the same thing across public, Member, and Admin surfaces. Do not make color the only carrier of status.
10. **Measure before removing.** For each page, list the user's main task, success condition, essential information, distracting elements, failure path, and responsive behavior. Validate with browser tasks and, when feasible, short usability sessions before and after the change.

**MemeLand-specific application**

- **Market cards:** prioritize Opportunity identity, Call/setup state, audience visibility, entry/target context, risk/invalidation, and issue/update time. Do not turn every field into an equally prominent badge. Preserve any information necessary to understand the setup and its limitations.
- **Research / Opportunity / Update:** prioritize title, content type, author/source context, publication state/date, and the next relevant destination. Do not repeat the same parent Opportunity information in every nested component.
- **Member:** make the OTP task a short, focused flow. Keep the email visible while entering the code; provide clear resend/back/pending/error/expiry feedback without exposing whether an uninvited address has an account.
- **Admin lists:** prioritize record identity, workflow state, owner/reviewer-relevant metadata, and the single next permitted action. Keep filters discoverable and applied state visible. Preserve OWNER-only controls and never imply that hiding an action changes authorization.
- **Editorial and Call forms:** group fields by the actual writing/review task. Keep source evidence, risk, exact financial terms, quote unit, and invalidation requirements visible at the point where they affect the decision. Use disclosure only for genuinely optional/advanced controls.

**Desk-research sources**

- Nielsen Norman Group, [10 Usability Heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) — reviewed 30 January 2024. The minimalist-design heuristic focuses attention on relevant content; it is not a mandate for flat or empty interfaces.
- Nielsen Norman Group, [10 Usability Heuristics Applied to Complex Applications](https://www.nngroup.com/articles/usability-heuristics-complex-applications/) — applies staged disclosure and error recovery to dense, expert workflows.
- GOV.UK Design System, [Error message](https://design-system.service.gov.uk/components/error-message/) — field association, specific recovery instructions, and preserving entered values.
- GOV.UK Design System, [Table](https://design-system.service.gov.uk/components/table/) — reduce unnecessary columns/data and avoid shrinking text unless the table is genuinely dense.
- W3C, [WCAG 2.2](https://www.w3.org/TR/wcag/) and the [Contrast Minimum explanation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — at least 4.5:1 for normal text and 3:1 for large text under SC 1.4.3 AA; also assess keyboard focus visibility/not obscured and target size (SC 2.5.8).

### Light and dark themes — approved direction, not yet implemented

**Dark remains the default theme** to preserve the established MemeLand identity. Add a complete explicit Light theme; do not replace the dark brand or ship a partial light palette.

The current verified implementation is dark-only. Do not claim that a theme toggle, Light theme, theme cookie, or theme provider already exists.

Implementation contract:

1. Use semantic CSS variables for page background, surface levels, border, primary/secondary text, accent, accent-on-color, focus, success, warning, danger, info, and overlays.
2. Support root data-theme="dark" and data-theme="light" selectors. Keep component styles token-driven; do not rely on changing only the body background while form controls, tables, dialogs, badges, and hover states remain dark.
   Before implementation, account for the dark-only global-error fallback and the existing hard-coded surfaces in Member/Admin login, member management, editors, Source forms, Audit filters, and Admin list states. Migrate them in focused slices; do not mass-rewrite globals.css.
3. Dark is the default and the fallback for invalid/missing preference.
4. Persist the explicit choice in a non-sensitive memeland-theme cookie with path /, SameSite=Lax, and a one-year lifetime. Add Secure on HTTPS.
5. Read the cookie on the server in the root layout and render the correct initial theme on the HTML element to avoid a wrong-theme flash. Do not use localStorage as the sole persistence mechanism.
6. Add one shared, keyboard-operable, accessible theme control to the public shell, Member sign-in/account surfaces, Admin shell, and standalone sign-in surfaces. Localize public labels in Persian and English; admin remains English/LTR.
7. Update the HTML color-scheme and native form-control appearance consistently with the active theme.
8. Check foreground/background, muted text, borders, focus rings, controls, validation states, tables, dialogs, dropdowns, and disabled states in both themes. Aim for WCAG 2.2 AA; test real computed/rendered combinations.
9. Do not invert logos, photographs, charts, token artwork, or other media. Supply appropriate theme-specific surfaces around unchanged approved assets.
10. Test SSR/hydration, direct navigation, refresh, locale switching, cookie persistence, keyboard access, mobile menus, and reduced motion.

Do not add a system/automatic mode unless the owner explicitly asks for it. The approved first release is a clear Dark/Light choice with Dark as the default.

### Page-by-page execution order

Complete one group at a time. Do not start a later phase while the shared foundation or required trust-boundary tests are failing.

| Order | Surface | Required work |
|---|---|---|
| 0 | Shared theme foundation | Semantic tokens, server-rendered preference, cookie persistence, shared toggle, bilingual labels, control-state coverage, theme tests. |
| 1 | Member | /member/login and /member: OTP steps, resend/back behavior, expiry/empty/error/success states, responsive layout, theme parity. Preserve all Member auth and entitlement contracts. |
| 2 | Admin shell and login | Admin login, shared header/navigation, mobile/tablet menu, dashboard shell, sign-out, focus and permission-aware navigation. |
| 3 | OWNER controls | Members/Alpha Plus grants, Audit log, permission-denied and empty states, responsive data tables, confirmation and error recovery. |
| 4 | Editorial workspace | Articles, categories, Sources, create/edit/detail, rich-text editor, source selection, author/reviewer feedback, review/publish/archive states. |
| 5 | Opportunities and Updates | Directory, create/edit/detail, token identity, filters, source references, Update author/reviewer lifecycle and pagination. |
| 6 | Calls and Setups | Directory/workbench, create/edit/detail, multi-setup data, exact prices, risk/status, source evidence, append-only timeline, Public/Alpha Plus states. |
| 7 | Public regression | Home, Market, Research, Article, Opportunity, Updates, Calls, About, Contact, and Track Record in both themes and supported locales. |

### Per-page acceptance checklist

A page is not complete until all applicable items are verified:

- Correct Persian/English route, content language, document lang/dir, and localized labels.
- Light and Dark screenshots at 1440px and 390px. Forms/tables also checked at 1024px, 768px, and 360px.
- No horizontal overflow, clipped controls, unreadable long URLs/addresses, broken tables, or content hidden behind fixed navigation.
- Clear heading hierarchy, restrained cards, consistent spacing, readable financial data, and one obvious primary action.
- Real loading, empty, success, failure, locked, and permission-denied states as applicable.
- Correct labels, field-level error semantics, keyboard focus/order, Enter/Space behavior, and recoverable submission errors.
- WCAG 2.2 AA contrast target in both themes; status is not color-only; reduced-motion behavior is verified.
- No change to routes, publication gates, role checks, Member entitlements, workflow transitions, source provenance, revisions, audit history, or exact financial values unless explicitly scoped and tested.
- Automated tests and real-browser checks pass. Inspect the actual screenshots; do not treat screenshot generation as screenshot review.
- Record any manual screen-reader test that remains outstanding. Do not claim full accessibility certification from automated checks.

## 8. SEO, GEO and AEO contract

Treat discoverability as part of product and architecture quality. **No ranking or citation guarantees:** no implementation can guarantee ranking, indexing, grounding, or citations.

- Render meaningful primary page content as server HTML with semantic landmarks, useful headings, crawlable internal links, stable URLs, HTTPS, and mobile-friendly layouts.
- Give every indexable route a unique title, useful description, self-referencing canonical URL, correct locale metadata, and appropriate Open Graph metadata. Never invent authors, locations, social URLs, preview assets, or claims.
- Keep crawl permission separate from index permission. Use noindex for drafts, previews, empty/thin placeholders, and private surfaces. Robots rules are not access control.
- Sitemap entries must be canonical, public, approved, indexable URLs only. Exclude drafts, query variants, redirects, errors, admin, API, and private routes. Use lastmod only from a real modification timestamp.
- Structured data must match visible content and verified facts. Do not fabricate reviews, ratings, people, FAQs, or unsupported rich-result properties.
- Make important content and links available without requiring client-side JavaScript.
- Distinguish facts, source data, analysis, opinion, and forecasts. Link primary evidence close to claims; preserve source date/context, methodology, limitations, and corrections.
- AI-assisted copy and metadata require human fact-checking and editorial approval. Metadata, structured data, and alt text are factual claims too.
- Keep Google and Bing discovery available. Allow OAI-SearchBot for potential ChatGPT Search discovery. Keep GPTBot training access as a separate owner decision and blocked by default. These crawler policies are not interchangeable.
- Treat ChatGPT-User separately from automatic search crawlers. Do not claim that crawler permission is an index or privacy guarantee.
- Add Bing IndexNow only for real publish/update/delete events on canonical public URLs, with a verified domain key and observable bounded delivery. Never submit drafts or every route on every deploy.
- Configure Search Console and Bing Webmaster Tools only after domain ownership is verified. Monitor indexing, canonical, sitemap, structured-data, and Core Web Vitals health.
- Use the actual visible content as the source for metadata and page summaries. Do not generate mass-produced low-value pages or an AI-only version of the site.
- Respect genuine translated routes and only emit reciprocal hreflang for real equivalent published translations.

## 9. Operations, configuration, and release safety

- Production APP_URL must be the verified public HTTPS origin.
- SQLite production requires one Node.js instance, persistent disk, an absolute database path, off-instance encrypted backups, and a tested restore procedure.
- The existing backup utility uses SQLite Online Backup API and authenticated AES-256-GCM encryption. The encryption key must be stored separately from database and backup artifacts. The utility does not itself schedule or upload off-instance backups.
- Production Member email requires MEMBER_AUTH_SECRET, RESEND_API_KEY, and a verified MEMBER_EMAIL_FROM in the deployment secret manager. Do not commit secrets.
- The repository currently has no verified production host/deployment configuration. Do not describe CI as a deployment.
- No live market-data provider is connected.
- Performance ingestion, calculation, reviewer/correction/revocation workflow, and public performance reporting are blocked pending approval of the methodology proposal and implementation of its evidence pipeline.
- Do not claim regulatory approval, licenses, GIPS compliance, guaranteed outcomes, or security certification without verified evidence and appropriate approval.

## 10. Verification commands and quality gates

Use the repository's existing package scripts; do not invent commands.

Core local checks:

- npm ci
- npm run db:validate
- npm run db:generate
- npm run db:deploy only against the intended isolated/local test database
- npm run db:check-drift
- npm run typecheck
- npm run lint
- npm test
- npm run build
- npm run test:admin-auth when changing Admin, Member, authentication, or browser-smoke behavior

CI is the quality gate. Preserve deterministic dependency installation, dependency/security audit, Prisma validation/generation, migrations and drift checks, TypeScript, ESLint, all tests, production build, and the Chromium Admin/Auth/Member smoke pipeline.

For trust-boundary changes, add negative tests for unauthorized roles, wrong ownership, self-approval, expired/revoked sessions, missing entitlements, private/public leakage, invalid workflow transitions, malformed input, stale writes, and database/provider failures as applicable.

For visual changes, use the actual browser at desktop, tablet, and narrow/mobile widths. Capture both Persian RTL and English LTR where the surface is localized. Inspect image loading/cropping, focus states, validation, long values, responsive tables, and no-content states. Build success is not visual QA.

## 11. MVP delivery roadmap — the authoritative implementation sequence

1. **Theme foundation and Member UX.** Implement the approved Dark/Light architecture, then refine Member sign-in and account pages without changing auth semantics.
2. **Admin shell and OWNER surfaces.** Refine responsive navigation, dashboard, member entitlement management, and Audit.
3. **Editorial operations.** Refine Articles, Categories, Sources, rich-text authoring, review feedback, and publishing.
4. **Opportunities and Updates.** Refine Opportunity profiles and directories, source evidence, author/reviewer states, and pagination.
5. **Calls and Setups.** Refine Call creation/review/publish, issued terms, event timeline, and audience visibility.
6. **Public regression.** Verify every public route in both themes and supported locales; address only evidenced hierarchy, accessibility, and responsive issues.
7. **Separate release gates.** Performance methodology approval, real market-data integration, production hosting/mail, screen-reader review, Core Web Vitals, backups, and operational restore drills remain separate work and must not be silently bundled into UI polish.

## 12. Current repository status and immediate next task

### Second pre-implementation audit — verified 2026-12-09

**Baseline:** branch \`main\`, commit \`8e17578d646b2d92166911cdfb771c70a666df21\`. CI [48296387730](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48296387730) completed successfully on this commit. Its verified stages include dependency installation and audit, Prisma validation/generation, SQLite migrations and schema-drift check, TypeScript, ESLint, all 166 tests, production build, Playwright Chromium installation, and Admin/Auth/Member browser smoke with screenshot artifact. This proves the automated baseline; it does not prove complete manual visual, screen-reader, field-performance, or production-readiness acceptance.

**Repository inventory from the current Git tree:** 223 tracked files, including 145 files under \`src/\`, 31 test files, 11 public brand/font files, and 2 specialist reference documents under \`docs/\`. Tracked file content is approximately 2.15 MB. The current docs directory contains only the brand/product brief and the unapproved Performance methodology draft. Do not recreate parallel plans or handoff files.

**Findings and handling**

1. **No additional safe deletion was established in this pass.** The earlier import/reference and CSS selector audits, the current tree review, and the test suite do not justify deleting more runtime files, assets, migrations, tests, or dependencies. Keep them. A file is removable only after exact caller/reference analysis and a passing test/CI result.
2. **The application is still dark-only.** \`src/app/globals.css\` is approximately 64 KB / 2,184 lines and contains layered selector/media-query overrides. The current root defines \`color-scheme: dark\`; there is no \`data-theme="light"\` palette or theme preference behavior. A static scan found 23 hexadecimal color occurrences and 73 rgba/rgb-style color functions in this stylesheet. Repeated selectors often represent responsive or later component-specific overrides; they are not automatically dead duplicates.
3. **Dark-only values exist outside the root tokens.** Hard-coded backgrounds/foregrounds remain in Member OTP, Admin login, Member management, Article/Opportunity/Call editors, Source forms, Audit filters, and some Admin list hover/table treatments. \`src/app/global-error.tsx\` contains a separate inline dark-only fallback stylesheet. A future Light theme must cover these paths and fallback states, not only change \`:root\` or the public page background.
4. **Do not repeat a broad CSS rewrite.** A prior sweeping CSS cleanup caused regressions and was reverted. First establish semantic color tokens and a tested theme contract, then migrate one shared component/page group at a time. Preserve the Tailwind entrypoint, current selectors, responsive overrides, and exact existing behavior while migrating.
5. **Maintainability hotspots are known, not immediate deletion targets.** \`scripts/smoke-admin-auth.mjs\` is about 128 KB and currently carries the real browser flows and screenshot capture. \`src/modules/content/project-editor.tsx\` contains both Opportunity and Update editor flows. \`src/modules/content/public-dal.ts\` contains several published-content read paths. Avoid opportunistic rewrites; split only when a focused implementation change demonstrates a clear boundary and can retain the same coverage.
6. **Font optimization is a measurement task.** The three local font files total about 617 KB before compression/cache: Inter Variable 352 KB, Space Grotesk TTF 137 KB, and Estedad Variable 128 KB. All three are currently configured with \`preload: false\`. Do not remove fonts or alter typography by assumption. During the first visual/performance pass, inspect actual font requests, LCP/CLS, and locale-specific use; then decide whether route-aware preloading, subsetting, or WOFF2 conversion is justified.
7. **Security and persistence foundations are present but production gates remain open.** The Next config currently includes nosniff, Referrer-Policy, X-Frame-Options, and Permissions-Policy headers. A production CSP has not yet been established in that config; design and test a nonce/hash-compatible policy separately before deployment. Production hosting/persistent disk, off-instance backup scheduling and restore drill, real Member email delivery, and secret configuration remain unverified.
8. **Do not add a design framework or UI dependency for this work.** The current runtime stack is small and the existing CSS/component foundation is sufficient to implement the approved theme and UX direction. Reuse existing primitives; add a package only if an actual requirement cannot be met safely with the current stack.

### Verified baseline

- Current default branch: main.
- Last verified commit: \`8e17578d646b2d92166911cdfb771c70a666df21\`.
- CI run: [48296387730](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48296387730) — completed successfully on that commit.
- The successful run includes dependency/security checks, Prisma/database validation and drift checks, TypeScript, ESLint, all 166 tests, production build, and Chromium Admin/Auth/Member smoke coverage. This is CI evidence, not production deployment or a full manual accessibility audit.



### Verified baseline

- Current default branch: main.
- Last verified commit: 9e63b7903d78413041cff464415c29222f482928.
- CI run: [48294248050](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48294248050) — completed successfully on that commit.
- The successful run includes dependency/security checks, Prisma/database validation and drift checks, TypeScript, ESLint, all 166 tests, production build, and Chromium Admin/Auth/Member smoke coverage. This is CI evidence, not production deployment or a full manual accessibility audit.

### Implemented and must be preserved

- Next.js App Router, SQLite/Prisma persistence, committed migrations, role-based Admin, restricted Better Auth, invitation-only Member OTP, OWNER-managed Alpha Plus entitlements, and server-side private Call checks.
- Article and Opportunity/Update CMS workflows, independent review, immutable revisions, source evidence, append-only audit/events, and published-only public data access.
- Opportunity identity, separate multi-setup Call/Signal domain, exact-decimal price contracts, explicit quote symbols/invalidation rules, and public/private visibility gates.
- Persian-default routing, English /en, RTL/LTR behavior, typed message catalog, locale switching, and honest source-language fallback.
- Approved MemeLand visual assets, local fonts, responsive public/Admin navigation, page loading/error/empty states, and CI screenshot/keyboard/overflow checks.

### Not yet implemented or not fully verified

- Light theme, theme persistence, shared theme toggle, and full two-theme regression.
- Full page-by-page Member and authenticated Admin/Editorial visual and interaction review.
- Complete manual screen-reader and reduced-motion review.
- Production host/deployment workflow, persistent production SQLite configuration, off-instance backup scheduling, restore drill, and real Member email delivery.
- Live market-data integration.
- Approved performance methodology and the evidence-backed performance pipeline.
- Final domain verification, production search-console setup, and field Core Web Vitals review.

### Immediate next task

Start with **Phase 0: shared theme foundation**, using the theme contract and acceptance checklist in Section 7. Audit the existing tokens and all shared controls before changing CSS. Keep Dark as the default, add a fully tokenized Light palette, implement server-rendered cookie preference and a shared accessible toggle, and extend automated tests. Once the foundation is proven, move to **Phase 1: Member login/account UX**. Do not perform a broad public redesign before the shared system and authenticated workflows are verified.

---

**Maintenance rule:** update this file in place. Replace stale status with verified current facts, keep the immediate next task singular, and do not append another chronological project diary or create a competing roadmap.
