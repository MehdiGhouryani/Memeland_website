# MemeLand — AI Implementation Contract

> **Single source of truth** for ChatGPT, AI coding agents, developers, and future implementation sessions.
> Read this file before changing the repository. Follow it as an executable project brief, not as optional background reading. Keep it current after every meaningful implementation batch.

**Last verified:** 2026-12-11  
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

### Admin and CMS — verified repository audit (2026-12-09)

This is a source-level audit of the current Admin routes, UI components, service contracts, permission policy, tests, and browser-smoke script. It identifies implementation opportunities; it is not a claim that every authenticated screen has already passed a human usability study.

**Strong foundations to preserve**

- Admin authentication is restricted and separate from Member authentication. The active role model is OWNER, EDITOR, and ANALYST, with fail-closed, server-side permission checks.
- Article, Opportunity, Opportunity Update, and Call services already implement controlled draft/review/approval/publication/archive lifecycles, author/reviewer/publisher attribution, source references, immutable revisions, and audit events. Call terms remain immutable after issue; later changes are appended as events.
- Alpha Plus visibility is owner-controlled and enforced by trusted server logic. A Call author cannot approve their own Call. These rules must remain true even when the interface is redesigned.
- The dashboard uses database aggregation rather than counting only the first content-list page. Owners see workspace totals; non-owner users currently see totals scoped to their authored records.
- Content lists already have bounded pagination. Several service schemas already accept useful filters: Article and Opportunity status/locale, Update status/locale/parent Opportunity, and Call status/visibility/parent Opportunity. The Audit page already supports search, action, actor, target-type filters, and pagination.
- The Member workspace supports invitation-only provisioning, Alpha Plus grant/expiry/revoke, and audited access changes. The Audit page is owner-only and read-only.
- Automated permission/workflow tests and the Admin/Auth browser-smoke pipeline already exist. Preserve and extend them rather than replacing them with visual-only checks.

**Verified UX and management gaps**

1. **The Admin shell is not yet a unified application layout.** There is no shared src/app/admin/layout.tsx in the current route tree; individual pages mount AdminHeader themselves. The header uses a long, flat navigation row, does not render a route-aware active state, and has no consistent breadcrumb/context pattern. This makes orientation and navigation harder as the CMS grows.
2. **The dashboard is a status summary, not an operations inbox.** It shows aggregate status totals and links to workspaces, but the counters are not actionable queue links. It does not surface records awaiting OWNER review, drafts needing the current author's attention, recent relevant activity, aging work, or actionable blockers. Non-owner counts are authored-record counts, not a complete view of what that person can act on.
3. **The list UI does not expose the filtering capability already present in services.** Article, Opportunity, Update, and Call pages currently pass page/pageSize only. Available status, locale, visibility, and parent-Opportunity filters are not wired into the visible lists. There is no text-search control in these lists, and ordering is fixed to updatedAt descending in the services. This creates avoidable page-by-page browsing as the content library grows.
4. **Editorial authoring is inconsistent and too technical.** ArticleEditor exposes the rich-text document as editable raw V1 JSON in a textarea. ProjectUpdateEditor provides paragraph-only text entry. Opportunity and Call forms are structured, but long forms need stronger grouping, contextual help, field-level feedback parity, and a useful preview. There is no consistent public-page preview or visible SEO/social snippet preview from the editor.
5. **Save and revision feedback can be clearer.** Saves create immutable revisions, and detail pages show revision numbers/editors/timestamps. The reviewed UI does not provide a side-by-side revision diff or a safe restore-as-new-revision action. A consistent dirty/saved state and protection against accidentally leaving an unsaved form should be added. Do not introduce frequent autosave writes until their interaction with immutable revision history is explicitly designed.
6. **Translation operations are incomplete.** New Article and Opportunity forms start in English, and Category administration explicitly creates English categories. The database supports locale-specific translations, but there is no complete translation-management workspace to create a missing locale version, compare language coverage, review its independent status, or navigate to the correct translated slug. The README also documents Persian CMS/category work as follow-on scope.
7. **The source library is a basic register, not a full evidence-management tool.** It supports adding a source and paginated browsing, and the database enforces unique canonical URLs. The UI does not provide source search, usage counts/linked-content discovery, a clear duplicate match before submission, or controlled metadata correction. Any correction to shared evidence must be audited and must not silently rewrite the meaning of an already-issued Call.
8. **Member operations do not scale beyond the initial directory.** listMemberAccounts fetches at most 200 records, with no search, filters, or pagination. The page supports invitation and Alpha Plus grant/revoke, but not a full searchable member lifecycle workspace. Account disable/reactivate controls are not exposed there, despite account state existing in the data model.
9. **Administrator and site-settings management have no dedicated UI.** The permission vocabulary includes admins and settings, but the current route/API tree has no Admin-user management or Settings workspace. The first OWNER is provisioned through the trusted CLI. Role changes, administrator deactivation, session inspection/revocation, and safe application-setting management therefore need an explicit, audited product surface rather than ad hoc controls.
10. **Visual acceptance is not yet comprehensive across all Admin tasks.** Browser smoke already exercises important Owner/reviewer workflows and captures several authenticated Admin pages. Extend that coverage to the complete set of dashboards, filtered lists, article editor, update editor, member lifecycle, category/translation views, validation/failure states, and all relevant roles/viewports. A generated screenshot is not accepted until someone inspects it.

### Admin/CMS implementation backlog

Execute in this order. The Admin/CMS work is a product and workflow improvement, not permission simplification.

**CMS-0 — Permission and workflow preservation**

1. Write a role/action matrix for each Admin route, list, detail, and form. The existing policy remains authoritative: OWNER workspace-wide; EDITOR/ANALYST authored-record scope unless a separately approved collaboration model is implemented.
2. Keep publication/approval, object ownership, Call author/reviewer independence, visibility, and lifecycle checks in server services/DAL. A hidden or disabled UI action is never an authorization boundary.
3. Define the review-queue meaning for each role, the source of each dashboard count, and the criteria for stale/blocked work. Do not count content a role cannot read.
4. Define safe revision comparison/restore semantics. A restore must create a new revision and must never mutate or delete historical snapshots.
5. Keep the first OWNER bootstrap restricted to the trusted CLI until a separately reviewed, authenticated invitation/onboarding path is implemented.

**CMS-1 — Unified Admin shell and navigation**

1. Introduce a shared Admin layout/shell so authenticated Admin pages do not repeat header and account chrome.
2. Group navigation by task (Content, Evidence, Access, System), highlight the active route with aria-current, and add consistent page titles/breadcrumbs and contextual back links.
3. Keep privileged links role-aware, but retain server authorization on every route and action. Display the active administrator and role clearly without exposing sensitive account data.
4. Make desktop navigation, tablet navigation, and the mobile menu keyboard-operable, focus-visible, escape/reopen friendly, and usable without hover. Preserve English/LTR Admin UI.
5. Standardize page width, headings, action placement, empty/loading/error states, buttons, status language, tables, confirmation dialogs, and toasts/inline feedback. Avoid a one-off redesign per module.

**CMS-2 — Role-aware operations dashboard**

1. Turn status totals into links that open the corresponding pre-filtered list.
2. Add clear work queues: OWNER review queue (submitted items awaiting independent review/approval), the current author's drafts and requested changes, and records blocked by missing evidence or required fields.
3. Show separate counts for all records, items awaiting this role's action, and items waiting on another role. Never present these as interchangeable totals.
4. Add a bounded recent-activity view. OWNER may see workspace audit activity; other roles may see only their own permitted content/activity and must not gain access to the Audit resource.
5. Prioritize genuinely actionable next steps and make empty queues useful. Do not add made-up health, traffic, delivery, or market-data metrics.

**CMS-3 — Searchable content directories and efficient triage**

1. Wire existing service filters into Article, Opportunity, Update, and Call lists. Add bounded server-side text search and supported facets for status, locale, author (OWNER only), content type, visibility, and parent Opportunity as appropriate to each resource.
2. Preserve filter/search/sort state in URL query parameters and across pagination. Add a clear-filters action and visible active-filter state. Use stable ordering and bounded page sizes; avoid loading an unbounded collection into the browser.
3. Add task-oriented views such as All, Drafts, In review, Approved, Published, and Archived, but only where the current role may read that scope. Do not imply that a non-owner can approve/publish.
4. Use consistent desktop tables and deliberate mobile record cards. Keep identity, status, locale, author, source count, revision count, visibility, and updated time only where they help the decision.
5. Offer only safe row-level shortcuts. Do not add bulk approve/publish, bulk visibility changes, or any batch operation that bypasses per-record review, ownership, or audit checks.

**CMS-4 — Better authoring, preview, and revision control**

1. Replace raw Article JSON editing with a structured, accessible block editor for the existing allowlisted rich-text schema. Support the approved paragraph, heading, list, quote, code, and divider blocks without adding raw HTML or unsafe embed support.
2. Align Opportunity Update editing with the same safe authoring and preview model; paragraph-only entry must not silently become the permanent ceiling if editorial needs richer supported blocks.
3. Improve Call setup entry with clearly separated identity, audience, horizon, exact quote-currency/price plan, targets, invalidation, risk, and source sections. Keep exact decimal strings; never use floating-point financial arithmetic.
4. Add a private, noindex preview that uses the actual public page template while remaining behind Admin authorization. Include locale, slug, canonical/indexability expectations, SEO title/description length feedback, and social-preview checks where applicable.
5. Provide consistent field-level validation, server-error summaries, preserved input, keyboard operation, save/pending/saved/error states, and a warning before leaving with unsaved changes.
6. Show revision metadata and a readable diff between selected revisions. A restore operation must create a new immutable revision with the restoring actor/time recorded. Never edit a historical snapshot in place.
7. Do not implement autosave until its write frequency, conflict handling, crash recovery, revision creation, and stale-tab behavior are specified and tested.

**CMS-5 — Evidence, taxonomy, and multilingual content operations**

1. Upgrade Sources with search by title/publisher/domain, linked-content/usage counts, duplicate canonical-URL feedback, and audited correction of source metadata. Preserve source identifiers and all existing relationships.
2. Upgrade Categories with locale-aware names/slugs and publication-aware usage. Do not allow deletion or mutation that silently breaks published Article taxonomy.
3. Add a translation workspace for Articles and Opportunities that shows available locales, missing translations, per-locale publication/review state, authors, SEO metadata, and the actual translated slug. Creating a translation must preserve the shared parent identity while keeping each locale's content/review lifecycle independent.
4. Make translation creation and language links use real published sibling records. No machine-generated translation is publishable without human review; no missing locale should be presented as complete.
5. Keep Opportunity Updates attached to the correct Opportunity identity and locale. Each Update continues to require its own evidence and review/publication state.

**CMS-6 — OWNER administration, Members, and safe settings**

1. Add an OWNER-only Admin team workspace for listing administrators, provisioning/inviting administrators through an approved secure flow, changing roles, deactivating/reactivating accounts, and inspecting/revoking active sessions. Every privilege/session change must be audited and confirmed; public registration remains disabled.
2. Keep the initial OWNER bootstrap separate and secure. Prevent removal/deactivation of the last viable OWNER and prevent an OWNER from accidentally locking out the platform.
3. Upgrade Members with server-side search, status/entitlement/expiry filters, real pagination, member detail, and clear invite/grant/extend/revoke state. Add account disable/reactivate only with explicit audit, session invalidation, and a documented reactivation policy.
4. Keep Member sessions and Alpha Plus entitlements separate from Admin identities. Preserve email privacy and non-enumerating Member authentication responses.
5. Add a Settings workspace only for explicitly approved, non-secret application settings. Secrets, auth keys, database paths, SMTP/API credentials, and deployment/runtime configuration remain in the host secret manager/environment—not editable in the website.
6. Retain the read-only, searchable OWNER Audit log and extend its event vocabulary/filters as new management actions are added.

**CMS-7 — Admin QA, accessibility, and operational acceptance**

1. Test as OWNER, EDITOR, and ANALYST, including direct route/API access, cross-author attempts, denied actions, self-approval, stale edits, and private Alpha Plus boundaries.
2. Test every filter/search/pagination combination, empty and out-of-range results, long titles/URLs/contract addresses, validation failures, network failures, double submission, and revision restore.
3. Capture and inspect authenticated Admin screenshots at 1440, 1024, 768, 390, and 360 pixels for dashboard, every directory, editor, detail/review, Sources, Categories, Members, Audit, and Admin team/settings surfaces. Include keyboard and focus checks; record manual screen-reader work separately.
4. Require no horizontal overflow, no dead controls, accessible labels/errors, visible state changes, consistent status language, and WCAG 2.2 AA contrast/focus/target-size checks across both themes.
5. Extend CI smoke tests with role-scoped dashboard/list assertions and screenshot coverage. Keep the existing browser workflow tests and trust-boundary tests intact.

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

### 8.2 Verified current implementation audit — 2026-12-09

This is a repository-code audit. No verified production hostname or deployed site was available in this review, so live crawl/index status, HTTP response behavior, Search Console data, Bing data, and field Core Web Vitals are **not yet verified**.

**What already exists and should be retained**

- The shared metadata helper in src/lib/metadata.ts centralizes page titles, descriptions, canonical URLs, Open Graph basics, Twitter metadata, and noindex behavior.
- The root layout supplies a validated APP_URL metadata base and Organization/WebSite JSON-LD.
- Article detail pages emit Article JSON-LD; Opportunity and Call detail pages currently emit Report JSON-LD.
- Public Article and Opportunity detail metadata uses CMS SEO title/description with title/excerpt/summary fallback. CMS contracts already bound the fields (SEO title up to 70 characters; SEO description up to 160).
- Public reads are server-side and publication-gated. Article/Opportunity pages only index the actual locale version; when the page presents source-language fallback, it shows a language notice and is not indexable.
- Market listing metadata is deliberately indexable only for a non-empty, unfiltered, first-page English Public view. Alpha Plus and filtered/empty/other-locale Market views are noindex.
- Track Record is deliberately noindex while the methodology and evidence pipeline remain unapproved. Contact is currently a placeholder and deliberately noindex. The /calls route redirects to Market and should not be listed as a sitemap URL.
- Member login, Admin login, and privileged surfaces have noindex metadata. Server-side auth and entitlement checks are the actual privacy boundary; robots rules are never authorization.
- robots currently allows OAI-SearchBot, blocks GPTBot, disallows /api/ and /admin/ for the wildcard crawler, and advertises the root sitemap. Keep search crawling separate from training-use policy.
- Sitemap currently includes canonical public home/About variants, actual published Article and Opportunity translations, English Market/Public Call URLs, and the Updates listing when it has content. It correctly omits Contact and Track Record under their current noindex policies, and omits the /calls redirect.

**Verified gaps and mismatches to fix before public launch**

1. **No HTML alternate-language relationship is generated.** The metadata helper emits a canonical but no alternates.languages / rel="alternate" hreflang set. The current language switcher merely puts hrefLang on a normal navigation anchor and reuses the same path/slug; it does not identify a real translated sibling. ArticleTranslation and ProjectTranslation have a shared parent ID and separately stored locale-specific slugs, so the correct mapping is available but is not used by the switcher or page metadata.
2. **Public Call detail indexability is inconsistent with Call language.** The Call model has no locale-specific translation and the public DAL requires an English-published Opportunity. The sitemap emits Calls under /en/calls/[slug], and the detail body identifies its trading thesis as English, but detail metadata currently indexes a public Call for either request locale. Make the English URL the sole indexable canonical Call URL; the Persian-shell version must not compete as a second language edition. Keep Alpha Plus detail private/noindex and outside all public discovery surfaces.
3. **Structured-data modification dates are not trustworthy yet.** Article and Opportunity JSON-LD currently set dateModified equal to publishedAt. This is not a reliable later modification date. Publish a true public-content modification time derived from the last materially changed published revision, not a draft edit, internal workflow update, or fabricated refresh. Call event/issued-term semantics must remain distinct and immutable.
4. **Open Graph sharing images are not a complete per-page system.** The shared metadata helper and root metadata do not currently define a consistent page-specific social image. Plan a real, accessible default MemeLand share image and accurate page-specific share images for high-value Article/Opportunity/Call pages only where a genuine image or verified data can support them.
5. **Pagination and query canonical policy needs an explicit route-level decision.** Filtered views are appropriately noindex, but pagination pages have different record sets while current helper canonicals generally point to the base listing. Do not assume page 2 is a duplicate of page 1. Decide and test a separate policy for filters, search, channel, and pagination; preserve crawlable pagination and ensure every important detail URL is independently discoverable.
6. **Sitemap lastmod is based on publication time.** It does not represent a later substantive published revision. Expose a safe public contentModifiedAt derived from the effective published revision/event and use it consistently in sitemap and applicable JSON-LD. Never leak private draft changes through lastmod.
7. **Sitemap generation is dynamic and sequential.** It loops through published Article and Opportunity pages and queries the listing functions one page at a time; it also has a fixed 10,000-page loop guard. Keep the output correct, but plan bounded generation, caching/revalidation, observability, and a sitemap index before growth approaches protocol limits. A sitemap is limited to 50,000 URLs or 50 MB uncompressed per file.
8. **robots path matching should cover the exact protected roots.** The current patterns use /admin/ and /api/; verify the root paths /admin and /api as well as descendants. Keep noindex discoverable where crawlers need to see it; do not use robots.txt to canonicalize or secure private content.
9. **Production origin and webmaster ownership are unverified.** Local APP_URL defaults to localhost and CI uses memeland.test. There is no verified public production domain in the repository. Canonicals, sitemap URLs, Open Graph URLs, IndexNow, and webmaster properties must not ship against a placeholder host.
10. **Structured-data coverage and entity identity need a controlled review.** Organization/WebSite, Article, and Report graphs exist. Validate whether Report accurately describes each Opportunity and Call page; connect publisher references to one stable Organization @id; add logo, author URLs, sameAs, and BreadcrumbList only when real/visible/owner-verified. There is no reason to invent ratings, financial product markup, reviews, or FAQ rich-result markup.
11. **Content AEO governance is not yet a formal editorial checklist.** The site already has sources, author identity, risk fields, revisions, and publication review. The editor/reviewer workflow must also verify a useful summary, clear claims, locale-specific title/description, source provenance, current dates, risk/limitations, and accurate visible structured facts before a page is published.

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


### 8.4 Detailed implementation backlog

Execute in this order; keep the work testable and separate it from general visual polish.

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

## 11. Product completion and Launch Readiness — authoritative sequence

The product scope is frozen around the brand-first MVP. The objective is a reliable, coherent release of the existing product, not a larger product. **Do not add new routes, workflows, dashboards, settings screens, member capabilities or market-data integrations** unless a verified launch blocker cannot be solved without them and the owner explicitly approves the scope change.

1. **Scope freeze and defect triage.** Preserve the approved public brand journey and existing internal workflows. Fix reproducible defects, broken links, misleading states, incomplete flows, security gaps and operational failures. Remove or defer clutter only after reference and regression analysis; do not delete working data contracts or access controls.
2. **UX completion.** Verify Home, About, Research, Track Record, language switching, navigation, empty/error states, Member sign-in and the existing Admin tasks in Persian RTL and English LTR, Light and Dark themes, desktop/tablet/mobile. Improve only demonstrated friction; no ornamental redesign or speculative controls.
3. **Security hardening.** Verify authentication, authorization, ownership boundaries, CSRF/origin protection, rate limits, secure cookies, sensitive-data isolation, security headers and the production CSP. Preserve Better Auth protections and server-side authorization. Do not claim OWASP ASVS compliance from automated tests alone.
4. **Operational resilience.** Verify the production Node version, validated environment, a persistent absolute SQLite path, one application instance, migration/rollback procedure, encrypted backups stored off-instance, and a successful restore drill. Verify real member email delivery to a monitored inbox.
5. **Production environment and release.** Select the host and canonical domain; complete DNS, HTTPS, canonical redirects, production APP_URL and secret configuration. Run a pre-production deployment rehearsal, smoke the real domain, verify health/readiness and logs/alerts, and document rollback/recovery.
6. **Content, legal and accessibility acceptance.** Publish only owner-approved brand copy, contact/disclosure details and genuinely published research. Complete manual keyboard/focus, screen-reader, 200%/400% zoom/reflow and contrast checks. Automated screenshots and CI are evidence, not a substitute for these reviews.
7. **Track Record remains evidence-gated.** The brand site may launch with a clear explanation and no numerical results. Keep Track Record noindex and figures unpublished until reporting populations, methodology, evidence, independent review, correction history and legal/editorial approval are complete.
## 12. Current repository status and immediate next task

### Third pre-implementation audit — SEO/GEO/AEO verified 2026-12-09

**Verified repository baseline:** branch main, commit 3381e72e5b6e127887ab617903f82df87ea361de. CI [48301874482](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48301874482) completed successfully on this exact commit, including dependency/security audit, Prisma validation/generation, SQLite migration/drift, TypeScript, ESLint, all 166 tests, production build, Playwright Chromium, Admin/Auth/Member browser smoke, and screenshot artifact. This validates the docs-only planning change and existing app baseline; it does **not** prove field SEO, production indexing, or citation outcomes.

**Repository inventory:** 223 tracked files: 145 under src/, 36 App Router page entry files, 39 API route handlers, 31 test files, 11 Prisma migrations, 11 public brand/font files, and 2 specialist reference docs under docs/. The sole project/AI implementation guide remains PROJECT.md; do not create parallel SEO plans or handoff files.

**SEO/GEO/AEO audit evidence**

1. src/lib/metadata.ts centralizes canonical, title, description, Open Graph basics, Twitter basics, and noindex. Root metadataBase uses validated APP_URL. This is a useful base, not a complete multilingual metadata system.
2. No head-level rel="alternate" hreflang set is generated. The visible language switcher reuses the current slug. Article and Opportunity translations are tied by shared parent IDs and can have different slugs; resolve the actual published sibling translation rather than copying the slug.
3. Market is only indexable for a non-empty, unfiltered, first-page English Public view, and its sitemap entry is English-only. This is consistent with the English-only Call domain.
4. Public Call detail metadata currently uses indexable: !isAlphaPlus without checking request locale, despite Call content being English and sitemap entries being English-only. This is a confirmed metadata/indexing mismatch. The only indexable Call canonical must be its English URL.
5. Article and Opportunity detail JSON-LD currently set dateModified equal to publishedAt. This is not a reliable later modification date. Use the effective last meaningful published revision only.
6. The global Organization/WebSite graph, Article graph, and Report graphs exist. The shared metadata layer does not define a consistent page-specific Open Graph image. Report semantics, Organization identity linkage, author URLs, logo, sameAs, and visible breadcrumbs need review before expansion; add only verified facts and meaningful supported types.
7. Sitemap includes actual public Home/About and published Article/Opportunity/Call URLs plus the Updates listing. Contact is correctly absent because it is explicitly noindex; Track Record is correctly absent until its performance gate is cleared; /calls redirects and is not a sitemap entry. Do not "fix" these exclusions by indiscriminately indexing placeholders.
8. Sitemap currently uses publication timestamps as lastmod; Article/Project JSON-LD also use publication time as dateModified. The current sitemap is dynamic and fetches paginated published content sequentially with a fixed page guard. Introduce accurate public-content modification timestamps, bounded/cached generation, and a sitemap-index strategy as content scale requires.
9. robots currently allows OAI-SearchBot and disallows GPTBot. Google-Extended has no explicit group and therefore currently inherits wildcard behavior; because its policy combines Gemini training and non-Search grounding, obtain the owner's decision before changing it. The current /admin/ and /api/ disallow patterns should also be checked against exact root paths.
10. SEO title/description fields and basic bounds already exist in Article and Opportunity editor contracts. Upgrade editorial quality/review workflow rather than adding duplicate metadata fields without need.
11. No production hostname, DNS verification, Google Search Console property, Bing Webmaster Tools property, IndexNow key, or field Core Web Vitals baseline is verified. Current local/CI APP_URL values are not a production canonical origin.
12. Bing AI Performance is available in Bing Webmaster Tools and can expose aggregated cited-page and grounding-query/citation trends. Google documents its Search generative AI reporting/control separately. OpenAI crawler controls distinguish OAI-SearchBot, GPTBot, and user-initiated ChatGPT-User. These controls and reports are not interchangeable.

**Other pre-implementation constraints still apply**

- No additional source, asset, migration, test, or runtime dependency deletion is justified without exact reference analysis and passing regression coverage.
- Keep the Dark/Light migration incremental. Do not repeat the broad CSS rewrite that previously caused regression.
- Optimize fonts, caching, DAL reads, and sitemap generation from measurements; do not remove approved assets or cache Member/Admin/personalized responses.
- Keep production hosting, SQLite persistence, email, CSP/security, backups, screen-reader review, and performance-methodology approval as explicit release gates.

### Fourth pre-implementation audit — Admin/CMS UX and management verified 2026-12-09

**Verified code baseline:** branch main, commit 3381e72e5b6e127887ab617903f82df87ea361de. CI run [48301874482](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48301874482) completed successfully, including dependency/security audit, Prisma validation/generation, SQLite migration/drift, TypeScript, ESLint, all 166 tests, production build, Chromium installation, and Admin/Auth/Member browser smoke/screenshot steps. This is a green code baseline, not a production deployment.

**Admin/CMS audit evidence**

1. Admin routes are separate page entries and each page mounts AdminHeader; the current route tree has no shared Admin layout. Header navigation is flat and has no active-route state.
2. The dashboard aggregates Article, Opportunity, Call, and Update statuses from the database. OWNER sees workspace totals; EDITOR/ANALYST see author-scoped totals. The dashboard does not yet expose actionable review/draft/revision queues or recent role-scoped work.
3. Admin Article/Opportunity/Update/Call services support bounded pagination and selected status/locale/visibility/parent filters, but the corresponding pages currently send pagination only. The visible lists have no text search or sort controls and use fixed updated-time ordering.
4. Article authoring currently edits the serialized rich-text V1 JSON directly. Opportunity Update authoring is paragraph-only. No consistent block toolbar, public-template preview, SEO/social snippet preview, or unsaved-change warning is present across the CMS forms.
5. Revision snapshots and attribution are preserved and visible as revision numbers/editors/timestamps. The current detail pages do not show field-level revision diffs or restore-as-new-revision controls.
6. New Article and Opportunity forms initialize English content; Article Category administration is English-only. A complete translation-management interface for locale creation, slug mapping, coverage, and independent review is not present.
7. Sources has paginated browsing and create-only UI. Source canonical URLs are unique at the data layer, but the workspace lacks search, linked-content usage discovery, and audited metadata correction controls.
8. Member management lists a maximum of 200 accounts without search/filter/pagination. Invite and Alpha Plus grant/revoke exist; a complete Member lifecycle workspace is not present.
9. Admin-user management and a Settings workspace are not present in the current Admin route/API tree. The first OWNER is provisioned through the trusted CLI; the permission model already names admins/settings resources but no corresponding UI/API surface exists.
10. Existing tests verify role permissions, author/workflow boundaries, pagination contracts, real browser flows, and several authenticated Admin screenshots. Expand visual screenshot and interaction coverage to all Admin roles, high-value forms, filtered lists, and responsive/error states during implementation.

**Other pre-implementation constraints still apply**

- Do not widen EDITOR/ANALYST visibility beyond authored records as a side effect of better navigation, search, filters, or dashboard queues. Any team-wide collaboration/assignment model requires a separate explicit decision.
- Admin team provisioning, role changes, account deactivation, and session revocation must be OWNER-only, audited, confirmed, and protected against deactivating the last viable OWNER.
- Keep secrets, credentials, database paths, and host/runtime configuration outside the website Settings UI.
- Preserve immutable revision history, Call issue semantics, source provenance, independent approval, Member/Admin identity separation, and Alpha Plus access control.
- The planning audit does not make production claims and does not replace manual screenshot/usability review after implementation.

### Current implementation state — verified 2026-12-11

**Latest verified code commit on `main`:** `c0bbad24f070aa3a5376c8fccc46eda65a875de1`. Push CI run [48780809185](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48780809185) completed successfully on this exact SHA: 224 tests passed (0 failed), npm audit, Prisma validation/generation/deploy/drift, TypeScript, ESLint, production build, Chromium Admin/Auth/Member browser smoke and screenshot upload all passed. The browser smoke now renders the Member Directory in a Europe/Berlin browser timezone while the CI server uses UTC; expiry labels disclose UTC and no hydration errors were observed. It also exercises seeded Performance evidence records and role-based privacy boundaries. CI success is not a production deployment claim.

**Current brand-first MVP and UX implementation — verified 2026-12-11**

- Home, About and Track Record now follow the brand-first public direction in Persian RTL and English LTR. Home prioritizes the research approach, verified published work and the reporting standard; empty update content is not rendered. Public Track Record remains `noindex` and shows no numerical results.
- Shared public navigation has route-aware active states and a deliberate brand-first hierarchy: About, Research and Track Record are the primary desktop/mobile-menu destinations, while Market and Member sign-in remain available as visually separated secondary utilities. The mobile bottom navigation stays limited to Home/About/Track Record/Research; the footer remains simplified. Admin navigation is grouped into Content and OWNER Administration, while preserving role-aware route visibility.
- Admin Dashboard now prioritizes actual review/publication queues and draft actions. Recent activity is excluded from Next Actions; the empty-queue state is shown when no actionable items remain. Single active queues use the full content measure, and the narrow Admin header separates the account row from the brand/menu row.
- `/admin/performance` is a private, read-only metadata inventory. Access is permission-checked in both the page and server service; OWNER sees workspace records and ANALYST sees only records they created. The query selects metadata and evidence counts only, not entry/exit or return fields, and performs no financial calculation. Each record links to a private read-only detail route that displays approved source-reference metadata, observation provenance/hash/timestamps, and revision metadata while excluding raw observation payloads and revision snapshots from its query/UI. The detail service repeats permission and author-scope checks; EDITOR remains denied; both inventory and detail page are noindex. SQLite preserves captured PerformanceObservation evidence fields as immutable snapshots and rejects observation deletion; only its nullable record association can change. No ingestion/write workflow or public performance reporting is enabled.
- The latest Admin/public browser screenshots are retained in CI artifact `memeland-main-ui-screenshots` from run [48780809185](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48780809185) (artifact [16520147048](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48780809185/artifacts/16520147048)).

**Merged implementation milestones**

1. **Private public-template previews (PR #22).** Draft Opportunity and Opportunity Update previews reuse their public renderers, require an authenticated Admin session and existing author/parent access checks, and set noindex/noarchive. The browser smoke covers authorized and anonymous access.
2. **Opportunity revision comparison and restore (PR #23).** Private comparison covers the Opportunity snapshot, including token identity, metadata and source links. Restore is Draft-only, validates the historical schema and source references, appends a new immutable revision and Audit event, and preserves earlier snapshots. Published token identity remains locked.
3. **Source Library search and usage discovery (PR #24).** Bounded search covers title, publisher and canonical URL. Source pages show per-content-type usage links for Articles, Opportunities, Updates and Calls, plus permitted Performance records. EDITOR/ANALYST usage remains scoped to authored records; EDITORs do not see Performance usage and ANALYSTs see only their own Performance records.
4. **OWNER-only audited Source correction (PR #25).** Shared Source title, publisher, canonical URL and publication date corrections are restricted in the service and UI to OWNER. Before/after snapshots and changed fields are recorded in append-only Audit. Source IDs, content links and system-managed retrieval timestamps are preserved.
5. **Article and Opportunity translation workflows (PR #26).** A published source locale can create one separate target-locale Draft under the same Article/Opportunity parent. Evidence links and revision 1 are copied; author and review lifecycle remain independent. Sibling visibility is scoped to OWNER or published/own drafts. Source-language text is an editable template only; no machine translation is claimed.
6. **Article category translations (PR #27).** One stable category identity has locale-specific labels and URL slugs. OWNER can add missing English/Persian translations; duplicate locales and duplicate slugs within a locale are rejected and changes are audited. OpportunityType labels are localized through the typed Persian/English message catalog.
7. **Independent Source usage pagination (PR #28).** Source usage has independent bounded offset pages for Articles, Opportunities, Updates, Calls and permitted Performance records. Each section uses stable updated-time plus ID ordering, fetches one extra row to determine whether a next page exists, and preserves the other sections' page selections while navigating. This is bounded offset pagination, not cursor pagination.
8. **Published-locale SEO and language switching (PR #29).** Public Article/Opportunity DAL exposes only genuinely published sibling translations, and metadata emits reciprocal hreflang only for valid localized equivalents. Language switching follows the real locale-specific slug or falls back to the localized directory. Public Calls have an English-only indexable canonical; Persian-shell variants are noindex and canonical-to-English; Alpha Plus metadata is noindex with no public canonical. robots rules cover both exact /api and /admin roots and descendants.
9. **Public listing pagination/query canonical policy (PR #31).** Research, Opportunities and Updates page 2+ retain their own `?page=N` self-canonicals while remaining noindex. Filtered Opportunity and searched Updates variants retain normalized query parameters in noindex self-canonicals. Market remains indexable only for a non-empty, unfiltered, first-page English Public view; public page/filter variants receive separate English self-canonicals and remain noindex, Persian-shell Public Market canonicalizes to English, and Alpha Plus has no public canonical.
10. **Published-content lastmod and partitioned XML sitemap (PR #32).** The root `/sitemap.xml` remains bounded to canonical directory URLs. `/sitemap-index.xml` points to bounded 10,000-URL partitions for published, renderable Article, Opportunity and Public Call details. Opportunity Updates remain embedded in Opportunity detail URLs, not separate detail routes. Article lastmod is based on publication time; Opportunity lastmod also incorporates the displayed locale-specific published Update translation and up to the six first Calls considered by the detail renderer; Call lastmod uses publication time and the latest valid append-only Public event. Draft/internal `updatedAt`, Alpha Plus content and query variants are excluded. XML output is escaped; sitemap responses have shared cache headers, partition count/timing headers and slow-partition logging. robots.txt advertises the sitemap index.
11. **Scalable Member directory (PR #34).** The fixed 200-account list has been replaced with OWNER-only server-side name/email search, active/disabled and Alpha Plus active/inactive filters, stable bounded pagination and a total count. Active/disabled status accounts for permanent/temporary bans and expired bans. The same validated filters are exposed through the authenticated Admin API. Invitation-only account creation and entitlement controls remain unchanged.
12. **OWNER-only Admin team and session governance (PR #35).** OWNERs can create administrators with OWNER/EDITOR/ANALYST roles, search and filter the team directory, change roles, deactivate/reactivate accounts and inspect/revoke sessions. Mutations are audited; role changes/deactivation revoke sessions; self-demotion/deactivation is blocked; and the last active OWNER cannot be demoted or deactivated. Session DTOs never expose session tokens. CI run [48404887712](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48404887712) completed successfully.
13. **Operations inbox aging and recent activity (PR #36).** The Admin dashboard shows elapsed age for queued work and flags review/publication/submission items waiting at least seven days. A bounded recent-activity queue is workspace-wide for OWNER and author-scoped for EDITOR/ANALYST; non-OWNER Call activity remains Public-only. PR CI run [48404560754](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48404560754) completed successfully.
14. **Persistent Light/Dark theme foundation (PR #37).** A validated `memeland_theme` cookie selects Light or Dark on the server-rendered root document; a localized theme control is present in public desktop/mobile navigation and Admin. Semantic Light tokens cover major surfaces, forms, navigation and code blocks. The successful Chromium CI run includes desktop, RTL mobile, Admin/Auth smoke and screenshot upload. This is a theme foundation; complete manual QA of every component and public route remains open.
15. **Admin directory sorting and role-safe facets (PR #38).** Article, Opportunity, Update and Call directories support validated recent/oldest update and title A–Z/Z–A sorting. OWNER-only author facets are sourced server-side; Update and Call directories can filter by related Opportunity. EDITOR/ANALYST remain author-scoped and Calls remain Public-only for non-OWNER roles. Update parent labels are restricted to published or the current author's own translations. Shared Admin filter controls use semantic Light/Dark tokens. PR CI run [48412413809](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48412413809) completed successfully, including the browser screenshot pipeline.
16. **Independent Source usage cursor pagination (PR #39).** Replaces PR #28's bounded offset pages with independent opaque HMAC cursors for Articles, Opportunities, Updates, Calls and permitted Performance records. SQLite applies a parameterized composite `(updatedAt, id)` boundary using the canonical `updatedAt DESC, id ASC` order; Previous queries use the inverse order and return rows in canonical order. Each section retains an exact visible-link count under the same OWNER/author/Public visibility scope as its rows. Cursors are bound to their Source and content type; malformed, modified and cross-section cursors fail closed. EDITOR/ANALYST remain author-scoped, non-OWNER Calls remain Public-only, and EDITORs do not see Performance usage. Browser fixtures with 26 identical timestamps verify no duplicate or omitted rows across Next/Previous navigation, alongside cursor tamper rejection and private-data isolation. No Prisma schema migration or runtime dependency was added. PR #39 was squash-merged as `6a988b15bced905f5bdec2acb3e84d608e60d804`; CI run [48588707896](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48588707896) completed successfully, including all 216 tests, production build and Chromium Admin/Auth/Member browser smoke.

**About-page visual identity update — PR #40 merged**

- PR #40 was squash-merged into `main` as commit `478fc4e402fd7e35d5f98245d597f900d912d78f`.
- The About page replaces the frog-coin illustration with an original, accessible SVG geometric M scene: layered emerald/metal gradients, a precision pedestal, orbital accents and restrained motion. The scene has distinct Dark and Light palettes, responsive sizing and reduced-motion handling.
- The About panel uses semantic surface, border and text tokens instead of its former fixed dark-green background. Persian and English explanatory copy and alternative text were updated. Header/Footer identity assets and the Market radar remain unchanged; the legacy frog asset is retained but has no application-source references.
- Browser smoke checks the vector scene on About, its absence on unrelated routes, palette differences in both themes, RTL layout/overflow and desktop Dark/Light screenshots in Persian and English.
- CI run [48441424381](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48441424381) completed successfully on the exact PR head before merge: dependency audit, Prisma validation/generation/migrations/drift, TypeScript, ESLint, all 214 tests, production build, Chromium browser smoke and screenshot upload all passed.
- Visual review of the captured screenshots confirmed the geometric emblem is visible and coherent in Persian Dark, Persian Light and English Light; the tested laptop and mobile layouts also kept the scene within the layout. This is a UI/code acceptance result, not a production deployment verification.

**Home and Market theme QA — PR #41 merged**

- PR #41 was squash-merged into `main` as commit `bd8dff97412316b54c175526914a65db096af005`.
- Desktop review of Home in Dark and Light found the current hero artwork and page hierarchy consistent with the approved Home asset contract; the artwork was intentionally left unchanged.
- Desktop review found one concrete Light-theme defect on Market: the opened filter's input/select controls used a hard-coded dark background while text color followed Light theme tokens. The controls now use `--field-background`, preserving Dark mode and switching to the Light field surface correctly.
- A new contract test and Chromium smoke assertions verify all three visible filter controls against the active semantic background/text tokens. Light-mode text contrast is checked at a minimum 4.5:1; desktop screenshots are captured with filters open in both themes.
- PR CI [48443570311](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48443570311) completed successfully on the exact PR head: dependency audit, Prisma validation/generation/migrations/drift, TypeScript, ESLint, all tests, production build, Chromium browser smoke and screenshot upload passed. Visual review confirmed the Market controls are readable in Light and the established Dark appearance is preserved.
- The PR #41 merge follow-up is historical; current `main` now includes PR #42. The PR #42 push-triggered `main` CI is run [48609356202](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48609356202), queued when this status was last checked. This is UI/code verification, not a production deployment.

**Narrow reflow and text-spacing browser QA — PR #44 merged**

- PR #44 was squash-merged into `main` as `d832134b253917b6b1e4aad7bd87ea2778cefc14`, from the exact tested head `58cc2da1bc635976b6d73d4d6c1f3457273ab589`.
- The Chromium smoke now adds a 320 CSS-pixel viewport checkpoint and temporarily applies the WCAG text-spacing stress values: line height 1.5, paragraph spacing 2em, letter spacing 0.12em and word spacing 0.16em. It checks page-level and visible non-scrollable content for horizontal overflow and verifies the computed text-spacing values.
- Representative Persian/RTL and English/LTR public routes, Member login and the authenticated OWNER Call detail are exercised in both Dark and Light themes. Light-theme OWNER Call detail was also added to the authenticated route matrix.
- The stress test found a real narrow-width Admin header defect: at 320px the brand/menu row collapsed while its contents overflowed. A max-width 380px layout now gives the brand/menu and account controls separate rows. Visually hidden screen-reader-only text is excluded from visual overflow sampling, while the existing accessible-name audit remains active.
- CI run [48619475760](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48619475760) completed successfully on the exact final PR head: all 41 job steps passed, including dependency audit, Prisma validation/generation/deploy/drift, TypeScript, ESLint, all tests, production build, Chromium smoke and screenshot upload. The screenshot artifact is [memeland-main-ui-screenshots](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48619475760/artifacts/16440256245).
- This is targeted automated reflow/text-spacing coverage, not a full WCAG 2.2 AA conformance assessment. Manual screen-reader testing, comprehensive keyboard/focus-order review, actual 200%/400% zoom testing and contrast review on gradient/translucent backgrounds remain outstanding. PR #44 adds no Prisma schema migration or runtime dependency.

**Cross-route WCAG browser audit — PR #43 merged**

- PR #43 was squash-merged into `main` as `91778ece27546bcd8525b43ba36cd786ac523da0`, from the exact tested head `e33461ac3671da084bff13df950c1ba687b3b2c7`.
- The Playwright Admin/Auth smoke now applies a shared accessibility assertion across public, Member and authenticated OWNER/Admin route passes in Dark and Light themes, at desktop and mobile viewport contexts. It checks the main landmark and page heading; accessible names for visible links, buttons and form controls; explicit labels for visible fields; unresolved ARIA ID references; duplicate IDs; missing image alt attributes; minimum 24×24 CSS-pixel targets for sampled high-value controls; computed contrast for visible controls on determinable solid backgrounds (4.5:1 normal text / 3:1 large text); and visible keyboard focus on the first Tab stop where the route has no dedicated navigation-order smoke.
- The audit found and fixed two concrete defects: a source-disclosure summary control below 24×24 CSS pixels now has a 24-pixel minimum height; and the live Call event editor's event-type select and update textarea now have explicit associated labels.
- CI run [48614149454](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48614149454) completed successfully on the exact final PR head, including dependency audit, Prisma validation/generation/deploy/drift, TypeScript, ESLint, all 216 tests, production build, Chromium browser smoke and screenshot artifact upload. The captured screenshot artifact is [memeland-main-ui-screenshots](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48614149454/artifacts/16439095131).
- This is targeted automated browser coverage, not a full WCAG 2.2 AA conformance claim. Complex gradient/translucent backgrounds, comprehensive focus-order/reflow review and manual screen-reader testing remain outstanding. No new Prisma schema migration or runtime dependency was added.

**Cross-route responsive and Light-theme QA — PR #42 merged**

- PR #42 was squash-merged into `main` as commit `13febb9d1dff9846b4344aa53ab843842af81b02`.
- The Chromium smoke now revisits every existing public, Member and Admin-login target in Light theme at desktop (1440px) and mobile (390px), asserting theme persistence, locale/direction, a main landmark, a page heading and no horizontal overflow. Desktop Light screenshots are captured for the public/Member routes; mobile screenshots are captured at viewport size.
- An authenticated OWNER Light-theme pass covers Dashboard, Research, Categories, Opportunities, Calls, Sources (both pages), Audit, Members, Admin team and team sessions at desktop and mobile widths. It verifies route rendering, locale/direction, landmark/heading presence, overflow, and the Admin theme toggle's accessible name, pressed state, visible keyboard focus and Enter-key operation. The existing Dark responsive matrix and workflow coverage remain in place.
- CI run [48605693694](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48605693694) completed successfully on the exact final PR head, including dependency audit, Prisma validation/generation/deploy/drift, TypeScript, ESLint, all 216 tests, production build, Chromium browser smoke and screenshot artifact upload.
- Review of representative desktop and mobile Light screenshots found no obvious clipping, horizontal overflow or broken theme surfaces across the reviewed public, Member and Admin screens. This closes the cross-route visual/browser-smoke milestone; it is not a full WCAG conformance claim or a manual screen-reader audit.

**Member Access Management and Alpha Plus safety — CI #913, #915 and latest #916 verified**

- The OWNER-only Member Directory has bounded server-side name/email search, account-status and Alpha Plus filters, stable pagination, total/result counts, and explicit empty/out-of-range states.
- The CI smoke provisions an invitation-only member, grants expiry-aware Alpha Plus access, and captures active and revoked Directory filters at desktop (1440px), tablet (820px), and mobile (390px).
- Revoke uses a two-step native `details/summary` interaction. Enter opens confirmation; Keep Access closes it without sending a request; only Confirm Revoke calls the existing protected API. Errors and success feedback appear beside the Directory.
- The timezone-stability check runs this browser context in `Europe/Berlin` against the UTC CI server. Expiry is rendered in explicit UTC on server and browser, and hydration-error assertions pass.
- CI #913 passed on `ec479c2c43793cb0520fda271749970384bafee0`; artifact `16520028148` contains the six active/revoked Directory screenshots.
- CI #915 passed on `061e42ce0ca993d8f32a28911036c659a6a2e6a7`: 224 tests passed, zero failed; artifact `16521350441` contains the verified screenshots.
- Latest CI run [48780809185](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48780809185) passed on `c0bbad24f070aa3a5376c8fccc46eda65a875de1`: 224/224 tests and all browser, build, type, lint and database checks passed. Latest screenshot artifact is `16520147048`.
- No Prisma schema migration, runtime dependency, member-session policy, OWNER authorization rule or audit-event contract was changed by this UI work.

**Remaining Launch-readiness checks — no feature expansion**

- **CSP/security headers:** `next.config.ts` currently sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy`, but no Content Security Policy is configured. Design and test a production CSP against the actual Next.js/React output, scripts, JSON-LD and inline style usage before enforcing it. Do not weaken script policy merely to silence violations. Add HSTS only after the canonical public domain is served over verified HTTPS, preferably at the TLS edge.
- **Authentication and trust boundaries:** retain Better Auth trusted-origin/CSRF checks, secure HttpOnly/SameSite cookies, rate limits, role/ownership checks and no public registration. Test direct unauthorized requests against trusted services and APIs, not just UI visibility.
- **Production operations:** no production host, DNS, canonical apex/www policy, TLS or production `APP_URL` is verified. Confirm a persistent absolute SQLite volume on one application instance, migration/recovery procedure, encrypted backup stored off-instance and a successful restore drill. Verify actual Resend delivery to a real controlled inbox.
- **Accessibility:** manual screen-reader, full keyboard/focus sequence, 200%/400% zoom/reflow and contrast checks on gradient/translucent surfaces remain open. Automated CI is not a WCAG 2.2 AA conformance claim.
- **Content and measurement:** Contact/legal/disclosure details require owner verification. No live market data provider is connected; public Track Record remains noindex and has no numerical results. That is deliberate and does not block a brand-only launch. Do not add a Settings UI or other admin/member utility for launch.
- Search Console/Bing ownership, sitemap submission and field Core Web Vitals can be completed once production hosting and canonical domain are live.

**Security and data guarantees preserved**

- OWNER retains workspace scope. EDITOR/ANALYST visibility remains author-scoped in content lists, Source usage and translation management.
- Non-Owner Call lists and dashboard totals are Public-only. Alpha Plus records remain restricted by server-side checks; Source usage results do not reveal another author's private Call usage.
- Article and Opportunity translations keep separate authors, statuses, revisions and review lifecycle while retaining a shared parent identity. An author cannot approve their own translation.
- Independent review, author/reviewer separation, append-only audit events, immutable historical revisions, and issued Call-term semantics are preserved.
- PRs #38, #39, #42, #43 and #44 add no Prisma schema migration or runtime dependency.

### Immediate next task

Complete the **Production Security and Operations Readiness** pass without expanding product scope:

1. Assess and implement a CSP compatible with the current App Router, nonce requirements, JSON-LD, scripts and style attributes; add CSP tests and review browser violations. Keep existing Better Auth origin/CSRF defenses enabled. Next.js Proxy can modify request and response headers; nonce policies must be unique per response and must not be reused across cached HTML. Nonce CSP also affects rendering/caching behavior, so verify the app's current dynamic-rendering assumptions before enforcing it.
2. Confirm the production host, canonical domain and HTTPS path; then configure the exact production `APP_URL`, secrets and TLS-edge HSTS. Do not enable HSTS for an unverified production hostname.
3. Rehearse a production-shaped deployment with one application instance and persistent absolute SQLite storage. Apply migrations with the documented deploy command, create an encrypted off-instance backup, restore it to a new file, run integrity/foreign-key checks, and document recovery steps.
4. Verify real member OTP email delivery with a controlled inbox and confirm useful operational logs/alerts without logging secrets, OTPs or private content.
5. Complete manual screen-reader, keyboard/focus order, 200%/400% zoom/reflow and complex-background contrast checks. Obtain owner approval for legal/contact/disclosure copy before public release.

Track Record population definitions, methodology, evidence and independent publication review remain mandatory **only before publishing performance figures**. Until then keep it noindex and figure-free; this does not prevent launch of the brand-first website.
---

---

**Maintenance rule:** update this file in place. Replace stale status with verified current facts, keep the immediate next task singular, and do not append another chronological project diary or create a competing roadmap.
