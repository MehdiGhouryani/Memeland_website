# MemeLand — AI Implementation Contract

> **Single source of truth** for ChatGPT, AI coding agents, developers, and future implementation sessions.
> Read this file before changing the repository. Follow it as an executable project brief, not as optional background reading. Keep it current after every meaningful implementation batch.

**Last verified:** 2026-12-12  
**Repository:** https://github.com/MehdiGhouryani/Memeland_website  
**Default branch:** main  
**Product:** MemeLand — a brand-first DEX research and opportunity-intelligence website, supported by a secure internal content and evidence workspace.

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
- Include a scoped maintainability pass in every batch: simplify touched code, remove demonstrably redundant logic, consolidate repeated behavior only when semantics match, and improve cohesion, naming, types, and testability when it reduces future change risk.
- Avoid cosmetic churn and arbitrary line-count targets. Remove dead code or files only after tracing imports, dynamic references, CSS, tests, build and runtime usage. Optimize runtime only against measured bottlenecks; preserve privacy and security boundaries.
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

MemeLand is presented publicly through a focused brand-introduction website. It should explain what the brand studies, how it evaluates opportunities, what evidence supports its research, and how it treats risk. It should not feel like a feature-heavy trading application or a collection of unrelated dashboards.

### MVP product direction

- The public experience is a **brand site first**: clear identity, concise positioning, credible explanation of the research approach, selected verified work, and a transparent Track Record when its evidence gate is satisfied.
- **Home:** communicate the brand promise and guide visitors to the approach, real published research, and the Track Record. Do not make Market the dominant homepage action.
- **About:** explain mission, research principles, evidence standards, and risk discipline. Keep visual identity purposeful rather than ornamental.
- **Research:** retain the editorial library as supporting proof of work. Show only genuinely published articles and profiles; do not manufacture activity to fill empty states.
- **Track Record:** a priority product area. Build its methodology, evidence, review and correction workflow before publishing figures. Until then, explain the reporting standard and clearly state that verified public figures are not available.
- **Market, Calls, Opportunities, Updates, Member and Alpha Plus:** preserve working routes, data contracts and security boundaries, but treat them as secondary or deferred surfaces for this brand-site MVP. Do not expand these areas unless a concrete brand, evidence or operational need is approved.
- **Contact and utility pages:** publish only owner-verified contact details and legal/disclosure information.
- Do not invent activity counts, contributors, social links, testimonials, market status, token facts, performance or results.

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
- About-page accent: the geometric M SVG scene in src/components/brand/. The legacy frog asset is retained but is not referenced by application source.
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

### Admin and CMS — current maintenance scope

The shared Admin layout, grouped role-aware navigation, operations queues, bounded searchable/sortable directories, block authoring, private previews, translation workflows, revision comparison/restore, Source usage/correction, Member directory and OWNER team/session management already exist. Preserve their server-side permission, publication, authorship and audit boundaries; do not rebuild these capabilities from the superseded December 9 audit.

Remaining work is defect correction and consistency within those existing tasks: field-associated validation, focus and error recovery, unsaved input protection, theme/state parity, readable typography and responsive layouts. Do not add Settings, new member lifecycle capabilities, bulk publication, autosave or other speculative workflows. Section 11 is the sole current execution sequence.

### Light and dark themes — implemented foundation and completion contract

**Dark remains the default theme** to preserve the established MemeLand identity. Add a complete explicit Light theme; do not replace the dark brand or ship a partial light palette.

The server-rendered Dark/Light foundation and shared theme toggle are implemented. Root data-theme is selected from the validated memeland_theme cookie. Completion means fixing demonstrated gaps in component surfaces and interaction/error states, not recreating this foundation.

Maintenance and completion contract:

1. Use semantic CSS variables for page background, surface levels, border, primary/secondary text, accent, accent-on-color, focus, success, warning, danger, info, and overlays.
2. Support root data-theme="dark" and data-theme="light" selectors. Keep component styles token-driven; do not rely on changing only the body background while form controls, tables, dialogs, badges, and hover states remain dark.
   The global-error fallback now preserves the explicit theme, and standard Public/Member/Admin fields and primary actions share semantic control states. Continue auditing remaining component-specific states in focused slices; do not mass-rewrite globals.css.
3. Dark is the default and the fallback for invalid/missing preference.
4. Persist the explicit choice in a non-sensitive memeland_theme cookie with path /, SameSite=Lax, and a one-year lifetime. Add Secure on HTTPS.
5. Read the cookie on the server in the root layout and render the correct initial theme on the HTML element to avoid a wrong-theme flash. Do not use localStorage as the sole persistence mechanism.
6. Add one shared, keyboard-operable, accessible theme control to the public shell, Member sign-in/account surfaces, Admin shell, and standalone sign-in surfaces. Localize public labels in Persian and English; admin remains English/LTR.
7. Update the HTML color-scheme and native form-control appearance consistently with the active theme.
8. Check foreground/background, muted text, borders, focus rings, controls, validation states, tables, dialogs, dropdowns, and disabled states in both themes. Aim for WCAG 2.2 AA; test real computed/rendered combinations.
9. Do not invert logos, photographs, charts, token artwork, or other media. Supply appropriate theme-specific surfaces around unchanged approved assets.
10. Test SSR/hydration, direct navigation, refresh, locale switching, cookie persistence, keyboard access, mobile menus, and reduced motion.

Do not add a system/automatic mode unless the owner explicitly asks for it. The approved first release is a clear Dark/Light choice with Dark as the default.

### Route coverage

Follow the phased sequence in Section 11. Within each affected phase, verify shared Public navigation, Home, About, Research and details, Opportunities and Updates, Market/Calls, Contact, Track Record, Member login/account and the existing Admin directories/editors/review/access screens. Include the relevant roles, locales, viewports and normal/empty/loading/error/locked states. This is a regression coverage list, not authorization to expand product scope.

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

Treat discoverability as a product capability with explicit technical, editorial, data-integrity, and operational owners. The goal is to make genuinely useful public MemeLand content discoverable, interpretable, attributable, and fast—not to manufacture rankings or citations. **No ranking or citation guarantees.** No implementation can guarantee indexing, rich-result display, grounding, or citation outcomes.

### 8.1 Strategy and non-negotiable principles

- SEO is the technical and editorial foundation. AEO/GEO are not separate magic markup systems; make the same accurate, accessible, well-structured public content easy for users, search crawlers, and answer systems to understand.
- Google's May 2026 guidance says generative Search features rely on the same core Search and quality systems. Prioritize a clear technical structure and unique, expert-led, non-commodity content over hacks.
- Do not create llms.txt, AI-only Markdown copies, arbitrary text-chunking schemes, repeated FAQ blocks, keyword-stuffed pages, fake mentions, or special schema solely to chase AI citations. Google explicitly says these are not required for Google generative Search.
- Keep primary content in server-rendered, crawlable HTML. JavaScript may enhance interaction but must not be required to discover the title, summary, core facts, sources, and internal links.
- Write for the intended DEX research audience first. Do not produce pages merely to capture search phrases. No arbitrary word-count targets or mass-generated thin pages.
- Treat token and trading research as high-trust financial subject matter. Clearly distinguish verified facts, source observations, analysis, opinion, forecasts, hypothetical scenarios, and actual execution data.
- Display real authorship, reviewer involvement where relevant, publication/update time, evidence, methodology, risks, conflicts of interest, corrections, and limitations. Never invent professional credentials, author profiles, team members, token facts, prices, outcomes, or testimonials.
- Apply human fact-checking and editorial approval to AI-assisted body copy, translations, metadata, structured data, and image alt text.
- AEO-friendly structure means descriptive titles/headings, a clear short summary, direct explanations where useful, semantic lists/tables, named entities with context, visible evidence, and source links. It does not mean formulaic FAQ stuffing or hiding important caveats.

### 8.2 Verified discoverability foundation — 2026-12-11

- The metadata helper supplies localized page metadata, canonical URLs and optional language alternates. Article/Opportunity detail and language switching use genuinely published sibling translations.
- Public Calls have an English-only indexable canonical; Persian-shell versions canonicalize to English and remain noindex. Alpha Plus stays private/noindex and outside public discovery.
- Listing pagination/filter policies are implemented and specified in Section 8.3. robots covers protected roots and advertises the partitioned sitemap index.
- Sitemap partitions are bounded, have cache headers and expose timing/count observability. Published times/events drive public modification dates; private draft activity must not affect them.
- Page-specific share images, final organization/contact identity, actual production canonicals, webmaster ownership and field performance remain unverified or incomplete. They do not authorize new features during the current UX/launch maintenance pass.
- No verified production deployment exists. Local/CI metadata and successful browser checks are not evidence of production indexing, field Core Web Vitals or AI citations.

### 8.3 Indexability and URL policy — authoritative route matrix

Maintain this matrix in the implementation tests whenever routes or publication rules change.

| Route/content | Index policy | Canonical/sitemap policy |
|---|---|---|
| Home and About | Index only where the actual locale content is present | Self-canonical Persian root and English /en; include both in sitemap |
| Research and Opportunity directories | Index only a non-empty, unfiltered first-page view for its actual locale; later pagination and filtered views are noindex | Page 1 self-canonical; page 2+ self-canonical with its own `?page=N` and noindex; filtered Opportunities retain their normalized query in a noindex self-canonical. Sitemap includes only the base directory when actual published content exists |
| Article and Opportunity detail | Index only the matching published translation | Canonical to that translation's own locale-specific slug; emit reciprocal hreflang only when equivalent published translations exist |
| Source-language fallback page | Noindex while showing a different source language | Canonical to the actual published source-language page; never claim it is a translation |
| Updates directory | Index only when published updates exist and for the unfiltered first-page view | Page 1 self-canonical; page 2+ self-canonical with its own `?page=N` and noindex; search variants retain their normalized query in a noindex self-canonical. Sitemap includes only the base localized listing |
| Market | English-only indexable base Public listing when non-empty, unfiltered, page 1 | Canonical base `/en/market`; later pages and filters are noindex with their own normalized English canonical URL; Persian-shell Public Market is noindex/canonical-to-English; Alpha Plus has no public canonical and remains noindex/nofollow |
| Public Call detail | English-only indexable | Canonical /en/calls/[slug]; Persian UI variant noindex/canonical to the English content URL |
| Alpha Plus Calls | Noindex and private | Never in sitemap, public JSON-LD, public HTML, or public feeds; preserve server-side entitlement checks |
| /calls | Redirect, not indexable content | Permanent redirect to the appropriate Market route; never in sitemap |
| Contact | Currently noindex because it is a placeholder | Keep out of sitemap until owner-verified useful contact information and content exist |
| Track Record | Noindex until methodology and evidence-backed reporting are approved | Keep out of sitemap until separately approved and fully evidenced |
| Member, Admin, login, API, preview/draft | Never index | No sitemap entries; preserve server auth and no-store behavior |

**Query and pagination rules**

- Filters, search terms, sorting, Member state, and audience/channel parameters must never generate accidental indexable URL variants.
- Research, Opportunity and Updates directories index only their non-empty, unfiltered first page. Every later page is noindex but self-canonical with its own page number; never canonicalize page 2/page 3 to page 1 because the records differ.
- Filtered Opportunity views and searched Updates views are noindex and self-canonical with normalized query parameters. If a filtered/search result is also paginated, preserve both the query and page number in its canonical URL.
- Market has a narrower policy: only the non-empty, unfiltered, first-page English Public listing is indexable. Public pagination, filters, Persian-shell variants and Alpha Plus are noindex. Public pagination/filter URLs retain an English self-canonical that includes the normalized page/filter parameters. The default `channel=PUBLIC` alias is omitted from the canonical URL; Alpha Plus has no public canonical.
- All important Article, Opportunity, and Public Call detail URLs must remain discoverable through HTML links and the sitemap even when a listing variant is noindex.
- Do not include redirects, error URLs, parameter variants, empty lists, drafts, archived records, source fallbacks, private Call routes, or non-canonical locale aliases in the sitemap.
- Use absolute URLs from the verified production origin. Include only real canonical public URLs. Keep sitemap output consistent with each page's canonical and robots state.


### 8.4 Discoverability reference checklist

This checklist describes standards and possible follow-on work; it is not the active implementation backlog. Section 11 controls execution. Recheck actual code before treating an item here as missing. New integrations, author-profile surfaces and editorial workflows remain outside the frozen scope.

**SEO-0 — Domain, policy, and route decisions (blocking precondition)**

1. Confirm the production canonical hostname, HTTPS origin, www/non-www policy, trailing-slash behavior, and permanent redirect behavior. Set production APP_URL to that exact origin.
2. Ensure staging, preview, test, and non-production domains are noindex and never appear in production sitemap/canonical/OG URLs.
3. Approve a route-by-route indexability manifest from Section 8.3, including Market and Call English-only behavior, private Alpha Plus, Contact, and Track Record.
4. Confirm crawler preferences before changing robots: retain OAI-SearchBot for ChatGPT Search and GPTBot blocked as the current training preference; explicitly decide Google-Extended. Google-Extended controls use for Gemini training and non-Search grounding but does not affect Google Search inclusion or AI Overviews/AI Mode. Those Search generative controls are managed separately in Search Console.
5. Verify the canonical domain and DNS ownership before creating Search Console, Bing Webmaster Tools, IndexNow, or production analytics configuration.
6. Approve official author biographies/credentials, reviewer attribution policy, conflict disclosures, organization logo/social URLs, and contact identity. Never fill gaps with invented entities.

**SEO-1 — Technical SEO and international URL foundations**

1. Audit every public page's initial HTML response, HTTP status, title, description, robots directives, canonical URL, Open Graph fields, locale, and language direction.
2. Extend the shared metadata layer so every indexable page has a unique localized title and description, a correct absolute canonical URL, page-specific Open Graph/Twitter metadata, and the correct index policy.
3. Implement hreflang in one authoritative place (prefer head metadata for this app). Emit reciprocal, self-referencing alternates only for genuinely equivalent published locale pages. Use the actual Article/Opportunity shared parent IDs to resolve translated slugs. Do not infer the translated slug by copying the current slug.
4. Update the language switcher to navigate to the published sibling translation when one exists. If it does not exist, use a deliberate safe fallback (such as the localized directory) and retain the actual source-language notice; never create a broken or falsely translated URL.
5. Make the English Call detail URL the only indexable canonical; keep the Persian shell accessible if desired but noindex it and canonicalize to the English content.
6. Define and test canonical behavior for query variants and pagination. Avoid duplicate crawl paths while retaining access to unique records on later pages.
7. Make robots rules explicit for /api and /admin roots and their descendants, preserve public Google/Bing/OAI search access, and keep robots policy separate from access control.
8. Add automated route-manifest tests for indexable/noindex policy, status, canonical host/path, language/direction, hreflang reciprocity, redirect behavior, and absence of private content.

**SEO-2 — Sitemap, discovery, and change notification**

1. Keep sitemap entries exactly aligned with public canonical indexable pages and actual published locale versions.
2. Correct sitemap lastmod using a true last meaningful published-content modification timestamp. Do not use a draft/internal updatedAt that has not changed public content.
3. Optimize sitemap generation so requests do not execute an unbounded series of sequential page queries. Add cache/revalidation where safe, clear metrics/logging, and a sitemap index/partitioning strategy before 50,000 URLs or 50 MB per sitemap file.
4. Keep a single root sitemap URL advertised in robots.txt. Submit it to verified Google Search Console and Bing Webmaster Tools.
5. Implement Bing IndexNow only after domain/key ownership is ready. Make the key file available at its required public URL and notify only canonical public URLs after actual publish, substantial public update, archive/delete, or URL change. Use bounded retries and observable outcomes; never submit drafts, private Alpha Plus URLs, every route on deploy, or every routine database update.
6. Test sitemap parity automatically: every sitemap URL must be canonical, publicly reachable, indexable, and non-redirecting; every intended public detail URL must be included or linked by a crawlable page.

**SEO-3 — Structured data, social previews, and entity identity**

1. Retain the global Organization and WebSite graph with stable @id values. Add the owner-approved logo and verified sameAs URLs only after confirmation.
2. Keep Article markup on editorial Article pages. Review Report markup for Opportunity/Call detail semantics and retain it only where it accurately describes the visible content. Do not mark a Call as a purchasable financial product or investment outcome.
3. Add stable author Person references and profile URLs only where the authors are real and their profiles are actually available. Represent reviewer/publisher data only when visible and factual.
4. Correct dateModified and all publication timestamps. Add BreadcrumbList only when a corresponding visible breadcrumb trail and true hierarchy exist.
5. Add accurate share images with real, licensed MemeLand assets or generated page previews; give them correct dimensions, alt text, and absolute URLs. No fake token logos, stock artwork passed off as project identity, fabricated social links, or private content in Open Graph previews.
6. Validate JSON-LD syntax, graph links, canonical IDs, language, dates, source citations, and visible-content parity. Use Schema.org validation and Google's Rich Results Test where a supported Google feature applies. A valid schema graph does not guarantee a rich result or better ranking.
7. Do not add FAQPage, rating, review, Product, or financial-performance markup unless the content and the relevant search feature rules genuinely support it. Never add structured data that is hidden from readers.

**SEO-4 — Content quality and AEO/GEO editorial system**

1. Create a query/intent map by audience and locale from actual Search Console/Bing data and audience research. Separate informational, research, comparison, and trading-intent questions; do not keyword-stuff or build pages for every phrase.
2. Build topic clusters around the actual MemeLand product: DEX and memecoin research methodology, token identity/chain/contract verification, opportunity evaluation, risk and invalidation, setup mechanics, source quality, and market structure. Each page must add original evidence or analysis.
3. For each Article: require a helpful summary, descriptive title, H2/H3 hierarchy, author/byline, publication and meaningful update time, primary sources, useful explanation beyond source paraphrase, and clear limitations/corrections.
4. For each Opportunity: present verified identity, type, chain/symbol/contract where applicable, concise thesis, evidence, risks/catalysts, source dates, and genuinely related Calls/Updates. Separate facts from interpretation.
5. For each Call: expose issue time, author, horizon, visibility, exact decimal terms and quote symbol, invalidation/risk condition, source evidence, and append-only later events. Keep the Public/Alpha Plus boundary intact.
6. For each Update: keep the author, timestamp, parent Opportunity, distinct source evidence, and relationship to the original thesis visible. Do not silently rewrite past Calls.
7. Add concise answer-first summaries and contextual definitions only where they help readers. Use comparison tables for comparable verified values. Use FAQs only when real user questions and reviewed answers exist; do not create FAQ blocks solely for schema.
8. Maintain accurate Persian and English editorial versions. Machine translation alone is not a publishable translation. Each localized title, description, heading, body, source note, author attribution, and schema value must match the language of that version.
9. Keep risk disclosures, conflicts of interest, methodology, and the distinction between observed movement, paper outcomes, and actual account returns close to relevant financial claims.
10. Add an editorial publish checklist for source validity, originality, author/reviewer, title/description, language, visible schema facts, risk/limitations, dates, and correction path.

**SEO-5 — Performance, accessibility, and runtime stability**

1. Capture a Lighthouse/field baseline by route template and locale before optimization. Measure mobile and desktop, cold/warm visits, image/font loading, server response, and page transitions.
2. Track Core Web Vitals at the 75th percentile where field data is available: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Use lab data to diagnose; do not treat a Lighthouse score as field proof or a ranking guarantee.
3. Public routes currently use dynamic rendering in several page modules and the DAL uses request-level React caching. Measure TTFB/database cost before changing this. Add shared caching only for published public content with explicit invalidation on publish/update/archive; Admin, Member, draft, entitlement, and personalized responses remain private/no-store.
4. Optimize real LCP images, image dimensions/formats, layout reservations, local font loading/preload/subsetting, CSS delivery, and unused client JavaScript only after measurements show a bottleneck. Do not remove approved fonts or branding by assumption.
5. Keep semantic HTML, crawlable <a href> links, correct heading structure, alt text, language and direction, keyboard accessibility, and mobile layouts as joint accessibility/SEO acceptance criteria.
6. Maintain HTTPS, stable availability, correct HTTP status, bounded redirects, cache headers, compression, and safe security headers. A CSP is a separate security release gate and must be designed/tested for the actual Next.js runtime; do not claim CSP or SEO ranking benefits without evidence.
7. Keep important public content visible in the initial response and test with JavaScript disabled or crawler-compatible HTML inspection where practical.

**SEO-6 — Measurement and ongoing governance**

1. After domain verification, configure Google Search Console and Bing Webmaster Tools. Submit the production sitemap, inspect representative URLs per route type and locale, and resolve crawl/index/canonical/manual-action/security issues.
2. Use Search Console for impressions, clicks, CTR, query/page performance, indexing, Core Web Vitals, rich-result issues, and Google's generative Search reporting where available.
3. Use Bing Webmaster Tools for crawl/index/sitemap health, IndexNow status, and the AI Performance report (cited URLs and aggregated grounding-query/citation trends). Treat AI citations as observed sampled activity, not ranking, traffic, causality, or authority.
4. Monitor access logs and HTTP responses for verified Googlebot, Bingbot, OAI-SearchBot, and other permitted crawlers. Verify crawler identity using each provider's published verification/IP guidance; user-agent text alone can be spoofed.
5. Monitor OpenAI Search visibility via permitted OAI-SearchBot crawl evidence and genuine referral data where available. Do not promise or claim a dedicated OpenAI citation dashboard, guaranteed citations, or ranking control.
6. Establish a monthly technical review and a quarterly editorial/topic review. Compare by locale and page type; investigate loss of indexing, wrong canonical, stale content, crawl errors, Core Web Vitals regressions, and changes in AI citations without assuming a single cause.

### 8.5 Release acceptance checklist

SEO/GEO/AEO is not accepted until all applicable items pass:

- The production domain is verified, HTTPS-only, and consistently canonical across redirects, metadata, sitemap, Open Graph, and internal links.
- Every route has a documented index policy. Indexable pages return 200 and have unique correct-locale titles/descriptions, one correct canonical, and meaningful server-rendered content. Noindex/private routes are absent from sitemap.
- Every genuine translated pair has reciprocal, self-inclusive hreflang and locale-specific canonical URLs. No source-language fallback is presented as a translation.
- Public Calls are indexable only at the English canonical. Alpha Plus data never leaks into public HTML, JSON-LD, sitemap, metadata, or unprotected APIs.
- robots.txt explicitly allows the intended search crawlers, excludes protected roots from routine crawling where appropriate, and matches the approved training policy.
- Sitemap contains only canonical, public, published, indexable, non-redirecting URLs, with accurate meaningful lastmod values, correct pagination/locale coverage, and a scalable generation strategy.
- Structured data parses, has stable entity references, matches visible facts, and has no invented properties or incorrect dates.
- Social previews render with accurate page-specific metadata and images where available.
- Content passes the page-type editorial checklist, with real authors, sources, methodology, risks, timestamps, and language review.
- Automated tests cover route/index parity, metadata uniqueness, canonicals, hreflang, robots, sitemap, privacy boundaries, and schema parity.
- Field Core Web Vitals and Search Console/Bing monitoring are established after production data exists. Do not claim field performance before sufficient data is available.

### 8.6 External owner decisions and release dependencies

- **Canonical production domain:** the owner reports that `MemeLandPro.com` has been purchased, but the domain is not yet connected to hosting and the website has not launched. Record `memelandpro.com` as the reserved project domain only; it is **not** an active production origin. Before launch, choose the canonical host (apex or `www`), connect DNS to the selected host, provision HTTPS, verify permanent redirects and domain ownership, then set production `APP_URL` to the verified HTTPS origin. Do not hardcode a production URL, publish production canonicals/sitemaps, or submit webmaster ownership before those checks pass.
- **Google-Extended policy:** current wildcard robots behavior implicitly allows it. Decide whether to allow or disallow Google-Extended, understanding that it affects Gemini AI training and non-Search grounding, not Google Search inclusion or AI Overviews/AI Mode. Recheck Google's announced shared __usage_ai-training token support before launch in 2027.
- **Verified organization identity:** approve the logo file, official organization details, and any public social URLs before adding them to Organization schema or sameAs.
- **Real author profiles and reviewer policy:** approve the information that can be shown publicly; no fabricated bios/credentials.
- **Public content policy:** approve when Contact can become indexable and when (if ever) Track Record can be made public after its methodology/evidence gate.
- **AI crawler preference:** current policy allows OAI-SearchBot and blocks GPTBot. Revisit only with explicit owner approval; ChatGPT-User is user-initiated fetching, not the automatic search crawler.

### 8.7 Official reference set — reviewed 2026-12-09

- Google, Optimizing your website for generative AI features in Search: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide and May 15, 2026 announcement: https://developers.google.com/search/blog/2026/05/a-new-resource-for-optimizing.
- Google, Search Essentials: https://developers.google.com/search/docs/essentials, people-first content: https://developers.google.com/search/docs/fundamentals/creating-helpful-content, SEO developer guidance: https://developers.google.com/search/docs/fundamentals/get-started-developers, canonicalization: https://developers.google.com/search/docs/crawling-indexing/canonicalization, localized versions/hreflang: https://developers.google.com/search/docs/specialty/international/localized-versions, sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap, structured data policies: https://developers.google.com/search/docs/appearance/structured-data/sd-policies, and Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals.
- Google, Google-Extended token: https://developers.google.com/crawling/docs/google-extended and generative AI content controls: https://developers.google.com/search/docs/fundamentals/gen-ai-controls.
- Bing, Webmaster Guidelines: https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a, IndexNow URL submission: https://www.bing.com/webmasters/help/URL-Submission-62f2860b, AI Performance report: https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c, and AI Performance public preview announcement: https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/.
- OpenAI, Crawler overview and robots controls: https://developers.openai.com/api/docs/bots.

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

## 11. MVP delivery roadmap — approved maintenance phases

The owner has authorized direct implementation on `main`. Scope is frozen: improve infrastructure, existing UX/UI, typography, responsive sizing, theme completeness, file organization and release readiness. Do not add routes, workflows, dashboards, Settings, payment/member capabilities, market integrations or performance figures.

| Phase | Work | Exit gate |
|---|---|---|
| 0 — Baseline and instructions | Reconcile this file with current code/CI, record confirmed defects and the single execution order. | Current instructions match the repository; no parallel roadmap. |
| 1 — Critical defects | Fix false-positive database readiness, Light empty-state surfaces, primary-button hover contrast, and theme preservation in the global error fallback. | Focused regression tests plus relevant real-browser checks pass. |
| 2 — Theme and visual foundation | Incrementally align semantic colors, borders, focus and control states; replace demonstrated hard-coded/override defects in focused components. | Affected components work in both themes, including interaction and failure states. |
| 3 — Existing interactions and forms | Normalize Persian/Arabic OTP digits, transfer focus between steps, close menus predictably, correct duplicated titles, align field errors/unsaved-input protection and Member sign-out recovery. | Existing success, pending, failure and retry flows preserve valid input and authorization. |
| 4 — Readability and layout | Refine font roles, size/weight/line-height, text measures, section spacing, form/table density and RTL details using before/after review. | Affected Persian/English desktop/mobile screenshots are inspected. |
| 5 — Organization and measured optimization | Finish justified file/module/style/test organization; remove only proven unused code; optimize measured font/image/runtime bottlenecks. | Behavior and security contracts stay intact; improvements have evidence. |
| 6 — Release QA | Exercise existing routes, roles, themes, locales, keyboard, zoom and failure states; resolve local auth-smoke reproducibility. | Required tests/build/CI pass; manual/unverified checks are explicit. |
| 7 — Deployment rehearsal | Verify host/domain/TLS, one persistent SQLite instance, production secrets, migrations/recovery, off-instance backups/restore, real OTP delivery and operational logs. | Production-shaped deployment and recovery are verified. |

### Main-branch change discipline

- Work in small coherent commits on `main`; verify locally before publishing and inspect exact-head CI before starting a subsequent phase.
- Keep behavior changes separate from mechanical file moves or formatting. Never force-push over another contributor's work.
- Perform scoped organization and cleanup in every phase; Phase 5 consolidates remaining cross-cutting organization. Move/delete only after tracing imports, callers, CSS cascade, tests and runtime references. Preserve URLs and public module contracts.
- Do not mass-rewrite globals.css. Extract styles only when a demonstrated readability/ownership problem is solved without changing cascade behavior. Share UI patterns only where semantics genuinely match.
- Preserve the existing permission/workflow tests and browser assertions when organizing test code. Improve failure diagnostics without weakening checks.
- Measure performance before optimization. Preserve request-specific nonce CSP and explicit private/no-store boundaries; never cache personalized HTML or entitlement decisions for shared delivery.
- Update Section 12 in place after each phase with concrete validation and the single next task. External hosting/contact/email decisions block only their dependent release steps, not independent code work.

## 12. Current repository status and immediate next task

**Last fully verified baseline:** `main` commit `d19f2cf5862879aaaef5a5d68ad97bb8d4bb12ff` passed exact-head [CI #955](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48924922699), including dependency audit, database checks, TypeScript, lint, all 246 tests, production build, authenticated Admin/Auth browser smoke and screenshot upload. Follow-up `b0aee3a` updates the evidence-picker browser check and shortens its mobile search placeholder; CI #956 stopped only because a contract test still expected the old smoke-test sentence. No application build, typecheck or lint failure was reported. CI is not a production deployment.

**Existing capabilities to preserve:** brand-first bilingual Public pages, cookie-persisted Dark/Light themes, separate invitation-only Member OTP and Admin authentication, role/ownership-scoped CMS and evidence workflows, immutable revisions/audit/issued Call terms, published-only Public reads and server-enforced Alpha Plus entitlement checks. Track Record remains noindex and figure-free. CSP with fresh document nonces is already implemented in src/proxy.ts; do not recreate it from the superseded audit.

**Phase 0 — complete:** current instructions and phases reconciled in main commit `178ebf91763bff2fdccf40abe944f67670dcb61d`; obsolete audit/milestone diary removed. Exact-head [CI 48822072136](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48822072136) passed. No application behavior, data model or dependency change in that phase.

**Phase 1 — complete:**

- Readiness now runs fresh checks on every request, requires the latest committed migration with no unresolved migration attempt, and verifies all generated-model tables (including the mapped rateLimit table). Connection setup remains memoized; health results do not. Errors retain the existing generic 503/no-store response and expose no schema details.
- Infrastructure commit `8313e97c9837aeedea4ac033db10ff648192a8ff` passed exact-head [CI 48824199961](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48824199961), including the stock Chromium Admin/Auth/Member smoke. Four new SQLite regression tests pass for empty/migrated databases, pending/failed/rolled-back migration states, missing tables and failure after an earlier success. Real HTTP checks returned 503 for an unmigrated database and 200/503/200 as a required table was present, temporarily renamed and restored.
- This is a bounded readiness check, not an integrity/drift audit or an automated migration runner. Production migration/drift and restore procedures remain required.

- Shared BrandEmptyState now uses a theme-specific background token. The established Dark gradient is preserved; Light uses a light surface with readable text. Primary Light hover now uses #1c5a3f with white text instead of the former approximately 1.19:1 combination. The missing default Dark route-error panel token is also defined.
- Global error recovery restores only the explicit memeland_theme=light preference after client mount; missing/invalid values remain Dark. The standalone stylesheet supplies both palettes and keyboard focus without depending on root-layout styles or a new theme provider.
- Targeted visual checks live in scripts/lib/theme-regression-smoke.mjs and are called by the existing Chromium smoke. They exercise normal/hover button contrast and the empty-state gradient bounds in both themes, Persian/English and 1440/390px views. No gradient is silently excluded from these checks. Representative screenshots were inspected.
- Local verification: 240 tests passed; TypeScript, production build, Prisma validation/generation, 12 migrations and drift checks passed. Lint has zero errors and the two pre-existing warnings. Real root-layout failure fixtures passed Dark/Light/invalid-cookie recovery, Persian/English locale/direction, focus, no overflow and no CSP violation checks; temporary fixture code was removed and the production build rerun.
- Readiness validation is isolated in src/lib/database-readiness.ts; new visual checks are isolated from the large workflow script. No runtime package, environment setting, Prisma model/migration, public URL or authorization policy was added or changed. The UI commit `4240614d45dd0b6f368ebbbe61d3ba9ed5002a09` passed exact-head CI 48825305259, including the stock Chromium smoke.

**Phase 2 — complete:**

- All 91 standard JSX fields now use the shared form-control class. Field backgrounds, text, placeholders, boundaries, hover, focus-visible, invalid, readonly and disabled states are token-driven in both themes. Opaque primary actions and directory-row hover use shared semantic classes; Member OTP back-button hover now works despite the former muted-class cascade conflict.
- Shared control rules live in src/styles/controls.css, imported from the existing Tailwind entrypoint. Removed the superseded generic Light input overrides and focused raw-color utilities; existing component layout styles stay in place. A TypeScript AST comparison confirmed that all 38 changed application TSX files differ only in className attributes. No interaction logic, route, data model, package or permission changed.
- Two regression tests enforce field-class coverage and the shared state/cascade contract. scripts/lib/control-theme-smoke.mjs adds computed-state and contrast checks to the existing auth smoke. It restores temporary presentation attributes and preserves existing authentication and workflow assertions. Token probes disable their own transition to avoid interpolated-color test races under reduced motion.
- Local verification: 242 tests, TypeScript, production build, Prisma validation, 12 migrations and empty drift passed. Lint has zero errors and the same two pre-existing warnings. Production-browser checks passed 36 Public/login cases and 42 authenticated OWNER form cases at 1440/768/360px across both themes; localized Public cases include Persian RTL and English LTR. Computed enabled text/placeholder and primary-hover contrast met 4.5:1; field boundaries met 3:1. Representative screenshots were inspected. OTP back-button styling uses an explicitly mocked presentation fixture; real delivery is not claimed.
- Initial Phase 2 commit `9716acac7c3882c27fa72fed11a431214848e701` passed CI unit/build gates; expanded Light editor coverage in [CI 48831683816](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48831683816) exposed an existing 20px rich-text preview disclosure target. The shared preview summary now has a 24px minimum height; accessibility assertions remain intact. Follow-up commit `1f77bfc3d6c6b0c6de6b6b86af820fef4516ff64` passed exact-head CI 48862468955.
- These checks verify affected control styling, not complete WCAG conformance or completion of later interaction/layout/release phases. Existing field-error association and focus-transfer gaps remain Phase 3 work.

**Phase 3 — Member OTP interaction slice complete:** Persian and Arabic-Indic digits normalize to ASCII before the existing verification request. Focus moves to the code field after a successful send and returns to the preserved email when changing it. Errors are associated with the current field; failed verification retains the code, returning clears the stale error, and back is disabled during a pending request. The existing non-enumerating response and server authentication remain unchanged. Browser checks cover both themes, both locales, desktop/mobile, normalized input, mocked failure recovery and focus; the existing smoke adds coverage using its real OTP-send flow and an isolated failure fixture. Local tests (242), TypeScript, lint and production build passed; lint retains two pre-existing warnings. Commit `5afe1e83d4511869bae2cb866e4282732a0c8433` passed exact-head CI 48866398585.

**Phase 3 — public navigation and title slice complete:** The native mobile disclosure now closes on Escape and returns focus to its summary, while retaining Enter activation and server-rendered menu contents. Member sign-in/account and admin sign-in metadata avoid a repeated site name. Local browser checks cover Persian/English, both themes, mobile keyboard behavior and actual login titles; 242 tests, typecheck, lint and build passed, with the same two existing lint warnings. The existing browser smoke checks Escape, focus restoration and titles. Commit `ee4b1cc4849fc2fb1286e9c949a56e76f37ee4af` passed exact-head CI 48868388463. No auth or route behavior changed.

**Phase 3 — Member sign-out slice complete:** Member sign-out checks both returned errors and network failures before redirecting. A localized error permits retry, a localized pending label is displayed, and successful sign-out returns to the current locale's home. Browser verification used an actual isolated Member session: mocked server errors preserved the session and allowed retry in both locales; a real API sign-out revoked the session and redirected to English home. The local browser harness supplies the canonical HTTPS origin on its loopback request, with normal origin checks enabled. Visual failure screenshots were inspected. Local 242 tests, typecheck, lint and build passed; lint retains two previous warnings. The existing CI smoke checks error recovery and real session revocation. Commit `81631f6325554cf7b8666b5b6f68d94b00459ee6` passed exact-head CI 48870713230. No production email delivery is implied.

**Phase 3 — Article validation complete:** Article server validation issues are mapped to the relevant fields and rich-text/source groups, with an error summary retained for unknown/general errors. Fields expose associated messages and invalid state; correcting a field clears its message without discarding other values. Rich-text client validation identifies the content group. The authenticated browser smoke exercises a real rejected invalid slug, accessible association, preserved title/summary and correction without creating a draft. Commit `c74575f372b7f97d02380ab117c564b17a154fc7` passed exact-head [CI 48872480543](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48872480543).

**Later-phase findings:** field-validation and unsaved-input behavior are inconsistent across editors. Small functional text and page/header spacing need targeted visual review. Do not treat these as authorization for additional features.

**Validation limitations and release dependencies:** the audit local smoke failed at reviewer sign-in fetch. With fresh loopback transport it progressed through the role/workflow and screenshot checks, then rejected the browser OTP POST with 403 under this runner's Origin/HTTPS forwarding. No origin/CSRF protection was relaxed. Stock GitHub CI passed on the Phase 1, Phase 2 and Phase 3 commits through Source create/edit validation (`032f8e680abcedf295dbd26b2cbf714b40accc17`, CI #946). Real email delivery, production host/DNS/TLS, persistent disk, backup scheduling/off-instance storage and restore drill remain unverified. Complete manual screen-reader, keyboard/focus, zoom and complex-background contrast review; obtain owner-verified contact/legal copy before public release.

**Phase 3 — Call editor validation and unsaved-input slice complete:** The Call draft editor maps server Zod issues to accessible field-level messages, clears corrected fields independently, preserves other errors and protects edited drafts with a beforeunload warning. The append-only Call Event editor also warns before leaving unsaved text, exposes pending state and prevents duplicate submission. The authenticated browser smoke confirms real API rejection, field associations, independent error clearing and the unsaved-change guard. Implementation commit `7ef028cd73a6886e86023ef0611090085a99c0d7` and test correction `504bb7794622e9ab5a010efe41c6789f25996740` passed exact-head [CI #943](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48910253018). Existing decimal-string validation, Call lifecycle, ownership, review and publication boundaries remain unchanged.

**Phase 3 — Shared unsaved-change guard and unified evidence picker verified:** A single `useUnsavedChanges` hook owns the browser `beforeunload` listener and cleanup. Article, Project Update, Call, Call Event and both Source forms use it; Project create/edit marks changes dirty, displays an unsaved status and clears the guard after a successful save. Search-only input changes do not dirty Project drafts. The shared evidence picker supports an eight-item compact initial display, selected-source retention, server-side full-library search and paginated loading for Project, Project Update, Article and Call. Article and Call new/edit routes pass pagination state; edit routes merge already attached sources so existing evidence remains visible even outside page one. Exact-head CI #955 on commit `d19f2cf5862879aaaef5a5d68ad97bb8d4bb12ff` passed database checks, TypeScript, lint, all 246 tests, production build, authenticated Admin/Auth browser smoke and screenshot upload. Mobile and desktop Dark/Light screenshots were reviewed; the long evidence lists are now compact without removing access to any source.

**Phase 3 — Source create/edit validation complete:** Both Source forms map server validation issues to accessible field errors, preserve user input after rejected requests, clear corrected fields independently and protect unsaved changes. The Owner-only metadata correction confirmation and audit path remain intact. The Source create/edit authenticated browser checks, full Admin/Auth smoke and screenshot upload passed in exact-head [CI #946](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48911483362). Two earlier failures were isolated to browser-smoke test scope and output-path handling; both are corrected. No application-code or authorization failure remained.
### Immediate next task

Run exact-head CI after correcting the stale browser-smoke contract. If green, begin the bounded public-page UX review (copy clarity, header/page spacing and mobile/desktop consistency), then perform a measured repository cleanup pass. Preserve all existing permissions, evidence IDs, ownership, URLs and publication boundaries; do not add features.

**Maintenance rule:** update this file in place, replace stale facts, keep one immediate next task, and do not append a chronological diary or create a competing roadmap.
