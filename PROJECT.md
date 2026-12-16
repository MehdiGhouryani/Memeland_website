# MemeLand — AI Implementation Contract

> **Single source of truth** for ChatGPT, AI coding agents, developers, and future implementation sessions.
> Read this file before changing the repository. Follow it as an executable project brief, not as optional background reading. Keep it current after every meaningful implementation batch.

**Last verified:** 2026-12-15<br>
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

### System design v1

![Runtime architecture and semantic palettes](docs/system-design.svg)

**Baseline v1.0 · 2026-12-13.** Solid arrows show request flow or runtime dependencies. The dashed arrow marks the off-host recovery requirement. The three capability columns run in one process. The English and Persian sites share the same content model and visual components.

| Location | Responsibility | Placement rule |
| --- | --- | --- |
| `src/app`, `src/proxy.ts` | Route composition, locale routing and HTTP adapters | Delegate reads to the DAL and decisions to services. |
| `src/modules/content` | Articles, projects, updates, calls and performance | Keep each workflow and its contracts together. Share revision UI here. |
| `src/modules/calls` | Call directory presentation | Consume summaries from content. Call persistence belongs to content. |
| `src/modules/identity` | Admin and member workflows, permissions and audit | Keep identity-specific controls beside their services. |
| `src/components` | Shared views, brand and navigation | Pass view data as props. Keep route imports out. |
| `src/lib` | Locale, theme, sessions, email and persistence adapters | Keep shared infrastructure independent of page files. |
| `src/app/globals.css`, `src/styles` | Semantic palettes and control states | Define paired theme tokens and reuse them across views. |
| `prisma`, `ops`, `scripts`, `tests` | Schema, host operations, tooling and regression checks | Generate the client from Prisma. Never edit generated files by hand. |

#### Data ownership

Selected relationships only. Each translation owns its revision history. Performance observations may exist before assignment to a record. The full model and constraints live in [schema.prisma](prisma/schema.prisma).

```mermaid
erDiagram
  Article ||--o{ ArticleTranslation : localizes
  ArticleTranslation ||--o{ ArticleTranslationRevision : versions
  Project ||--o{ ProjectTranslation : localizes
  ProjectTranslation ||--o{ ProjectTranslationRevision : versions
  Project ||--o{ ProjectUpdate : tracks
  ProjectUpdate ||--o{ ProjectUpdateTranslation : localizes
  ProjectUpdateTranslation ||--o{ ProjectUpdateTranslationRevision : versions
  Project ||--o{ OpportunityCall : contextualizes
  OpportunityCall ||--o{ OpportunityCallEvent : records
  PerformanceRecord |o--o{ PerformanceObservation : documents
  MemberUser ||--o{ MemberEntitlement : receives
  AdminUser ||--o{ MemberEntitlement : grants
```

#### Editorial flow

```mermaid
sequenceDiagram
  actor Editor
  participant UI as Revision comparison
  participant API as Restore handler
  participant S as Content service
  participant DB as SQLite via Prisma
  Editor->>UI: Select a revision and confirm
  UI->>API: POST revision number
  API->>S: Restore requested translation
  S->>DB: Read current draft and snapshot
  alt Eligible draft and valid snapshot
    S->>DB: Append revision and record audit event
    S-->>API: Success
    API-->>UI: Refresh editor
  else Ineligible or invalid
    S-->>API: Reject change
    API-->>UI: Show error on comparison page
  end
```

#### Change control

Run `node --test tests/system-design.test.mjs` for fast feedback. The normal CI test step runs it again. It checks module names, SQLite selection, direct route and database imports, server-only service and DAL markers, theme token parity and the twelve SVG swatches. The two authentication handlers and the readiness endpoint are explicit database adapter exceptions. Computed imports, indirect dependencies, query semantics and deployment topology still need review.

For a boundary change, describe the reason, affected callers, migration and rollback in the commit. Update this section, diagram and corresponding tests together. Increment the major version for a new ownership or deployment model and the minor version for compatible extensions. Keep changes to implementation details inside the existing boundary.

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
- The Admin UI has an independent English/Persian preference, stored in a cookie scoped to `/admin`; English is the default and Persian uses semantic RTL.
- The Admin locale is injected by the Proxy through a separate request-only header. The Proxy must delete any incoming copy of that header before setting it from the validated preference cookie.
- The public request locale and CMS/editorial content locale remain independent of the Admin UI preference. Admin data queries, published translations, canonical URLs, metadata and authentication must not depend on the UI language.
- Set the document `lang` and `dir` from the active UI locale. The Admin preference must never alter public routes or public content language.
- Keep Admin strings in a separate typed, namespaced Persian/English dictionary; do not mix Admin UI labels with editorial translation.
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
- Home artwork: public/brand/memeland-hero-frog.webp (owner-approved 896×504 WebP: relaxed green mascot in a purple hoodie, illustrative meme-coin character tokens and a floating island, using violet/blue, green and warm-gold tones. Keep all live copy and calls to action in HTML; the image contains no wordmark, market data or CTA).
- About-page accent: the geometric M SVG scene in src/components/brand/. The older memeland-frog-coin.webp asset is retained for reference but is not used by application source.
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

### Mobile navigation and forms

Keep page translations server-only. Render the bottom navigation from the shared site links and ship only recovery copy to the client error boundary. Keep both Home actions reachable side by side on phones. Reserve space for fixed navigation and hide it while editing text on coarse-pointer screens. Verify Home → Research → Member sign-in in both directions. Preserve validated Market filters, channel and pagination when switching languages.

### Editor source picker

Use listSourceOptions for the eight editor routes and view=picker for searches and pagination. Keep usage counts on the Source Library view. Both reads share permissions, validation and ordering. A changed query cancels pending work and keeps selected references visible even for zero matches.

### Admin editing on phones

Keep manual slugs stable across title edits. Disable the editing fieldset while saving and preserve dirty state until the API returns a record ID. Reveal validation errors and focus the first invalid control. Keep menu links and save actions at least 44 CSS pixels tall. Test keyboard dismissal, outside taps and recovery from incomplete responses.

### Dates and time zones

Use the shared UTC formatters in src/lib/i18n/format.ts for repeated dates. Keep admin timestamps explicit about UTC across server rendering and hydration. Reuse formatters by locale and preset only.

### Navigation labels

Use Articles (مقالات), Projects (پروژه‌ها), Updates (تازه‌ها) and Results (عملکرد) in navigation. Keep /research, /projects, /updates and /track-record stable. The internal Opportunity model remains unchanged. Use the interface locale for card controls, counts and pagination even when an article falls back to another language. Keep price ranges and symbols left-to-right.

### Research directories

Use a single link per article or opportunity card. Keep directory language switches on the same validated page with the same filters or search text. Metadata and rendered results must use identical pagination inputs to share the cached read and select the same fallback language. Run the touch journeys in `scripts/lib/mobile-navigation-smoke.mjs` as part of the browser suite.

### Mobile Market

Keep channel selection and the filter disclosure on one row at phone widths. Applied filters stay visible outside the collapsed form. Retain channel and locale on reset. One title link covers each setup card. Keep exact entry values, risk labels and the date hierarchy visible. Test native touch, landscape menus and both text directions with the browser suite. Physical iOS and Android keyboard and safe-area checks remain manual.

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

The owner has authorized direct implementation on `main`. Existing release-readiness scope remains focused on infrastructure, UX/UI, typography, responsive sizing, theme completeness, file organization and release readiness. The separately authorized Admin localization rollout remains in progress. The owner's unified website/Telegram requirements are recorded in the implementation queue below; this planning-only change does not authorize implementation yet. Do not add unrelated features or start integration until the owner directs the next phase.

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

### Owner-authorized Admin localization rollout

The owner has authorized a bilingual Admin interface without changing public localization, editorial content, authorization or database behavior.

| Phase | Work | Exit gate |
|---|---|---|
| 1 — Locale foundation | Separate Admin locale cookie/request header, semantic document language and direction, reusable switcher, typed Admin dictionary, localized login and navigation shell. | Preference persists across Admin routes and sign-in; public locale and auth contracts remain unchanged. |
| 2 — Core workspace | Translate dashboard, shared lists, filters, pagination, empty states and detail-page framing. | English/Persian content and RTL layout work in both themes and responsive sizes. |
| 3 — Editorial workflows | Translate Article, Project, Update, Call, Source and Category forms, editors, validation and workflow actions. | Save, review, publish, revision and error states remain behaviorally identical. |
| 4 — Governance | Translate member, team, sessions, audit and private evidence screens while preserving identifiers and source data direction. | Role/ownership boundaries and private evidence behavior remain unchanged. |
| 5 — RTL and accessibility | Review tables, menus, dates, mixed-direction values, keyboard, screen readers and mobile layouts. | No clipping, overflow, bidi corruption or inaccessible controls in both languages. |
| 6 — Regression and handoff | Run full tests/build and authenticated browser coverage for both locales, themes and viewports; update this contract. | CI passes and remaining manual checks are explicitly recorded. |

### Owner-directed unified website / Telegram Mini App — implementation queue

**Decision recorded 2026-12-16; planning only.** Fresh launch: assume no legacy production records need migration or backfill. Keep the new website's existing Market/Calls layout, Public and Alpha Plus channels, brand, bilingual UI and light/dark themes. The reserved domain is `memelandpro.com` (HTTPS/canonical host still to be verified). The same application serves normal browsers and Telegram Mini App. The old frontend has already been removed from the bot source; switching the live Mini App URL and retiring any remaining runtime deployment must wait for end-to-end acceptance. No website features, schema, credentials, deployment or bot URL change in this planning commit.

#### Verified legacy behavior and reuse

Reference the bot repository [MEMELAND](https://github.com/MehdiGhouryani/MEMELAND), especially:
- [site/auth.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/site/auth.py): verified Telegram initData -> numerical Telegram ID -> configured superadmin or database staff lookup -> session; session reads refresh authorization. Staff grants/removals write two legacy databases (do not reproduce this split-write model).
- [site/routes.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/site/routes.py): staff/VIP endpoints require authorization; VIP flags are computed from verified identity and active membership, not from Telegram profile attributes.
- [site/vip.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/site/vip.py): grant, extend, revoke, expiry, event history and group lifecycle.
- [handlers/notifications.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/handlers/notifications.py), [db/notify_repo.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/db/notify_repo.py), [services/outbox.py](https://github.com/MehdiGhouryani/MEMELAND/blob/main/signal_bot/signal_bot/services/outbox.py): per-user article/signal switches, unsubscribe callbacks, durable queue, deduplication and delivery safeguards. Reuse delivery logic, not the old web UI or duplicate CMS.
- Existing website: Market already filters Alpha Plus server-side via `getCurrentMember`; Member uses invitation-only email OTP; Team uses OWNER/EDITOR/ANALYST; content and Calls have independent review and audit; Track Record is a methodology placeholder, not a verified performance report. Existing authorization remains effective until the new policy is implemented and tested.

#### Target model (proposed policy for the next implementation)

- Three user roles: MEMBER (own profile and entitled content), ADMIN (draft/update editorial content and Calls, submit for review, manage ordinary Member Alpha Plus grants/renewals/revocations; no staff elevation, owner settings, or self-approval), OWNER (all administration, assign/revoke ADMIN by Telegram ID, audit, independently approve/publish). Anonymous Guest is not an account role. Alpha Plus is an independent entitlement, never a staff role. Staff access never implies paid entitlement. Protect the last OWNER; bootstrap OWNER out-of-band, not from untrusted input; explicitly review mapping of EDITOR/ANALYST to ADMIN and avoid silent privilege escalation. Preserve independent review (author cannot approve own content) and separate privileged sessions; privileged writes require fresh verification where appropriate.
- Website is authoritative for identities/role grants, Alpha Plus and editorial content/Calls/results. Bot is authoritative for Telegram delivery and notification preferences; bot commands submit authorized requests to the website service. No direct cross-database writes or copying legacy records. Existing VIP group automation must consume the canonical entitlement if group sync is retained; membership in a chat alone is not proof of a paid entitlement.
- Telegram entry: validate raw `Telegram.WebApp.initData` server-side against the configured bot ID and Telegram production Ed25519 public key ([official documentation](https://core.telegram.org/bots/webapps#validating-data-for-third-party-use)); or use a separately authenticated bot-side HMAC verifier if client compatibility requires it. Never trust initDataUnsafe, query IDs or a supplied user ID; check signature, age/future skew, replay, rate limit and account status. No bot token shared with website. Store a unique lossless Telegram ID (decimal string), optional username, display name and supported profile fields; username is not identity. On first verified entry create/find MEMBER and apply any pre-provisioned grants for that ID; no fictitious email, no implicit admin login or role from client claims. Use secure HttpOnly sessions and current role/entitlement checks; revoke sessions on privilege loss; anonymous browsing works without Telegram.
- Browser entry: public pages need no login. Preserve verified email OTP for linked/invited accounts; evaluate official [Telegram Login](https://core.telegram.org/bots/telegram-login) for browser sign-in to the same account. Link accounts only after proof of control of both identities; prevent duplicate accounts, account takeover and username-based matching. Adapt required-email schema and auth adapters deliberately, not via fake email addresses. Public self-service email signup, checkout and payment remain out of scope.
- Administrative UX: reuse Members and Team, not another panel. Find/add by positive numerical Telegram ID, display confirmed identity when known (otherwise pending until verified login); choose allowed role, Alpha Plus duration/expiry, extend/revoke with confirmation; show status/history/actor. ADMIN cannot modify OWNER/ADMIN roles or own access. OWNER controls staff; no last-owner removal. Audit all changes, enforce server authorization even on direct API calls, immediately deny expired/revoked access.

#### Approved deployment architecture

One repository (`Memeland_website`), one VPS initially, one Compose project, two independent services. Retain Next.js/TypeScript and Python; no framework rewrite. Keep current website paths; place the cleaned bot under `bot/`, versioned shared interfaces under `contracts/`, orchestration at `compose.yaml`, deployment/recovery under `ops/`. Separate persistent volumes, credentials, logs, restart policies and health checks. Only website/reverse proxy exposes public HTTP; bot polls Telegram and communicates with the website via a private network. Never run two bot polling instances with the same token. No shared SQLite file, no Redis/broker/Kubernetes requirement for this scale. Website owns canonical product data; bot stores delivery state/preferences and pending requests. Preserve SQLite initially; evaluate PostgreSQL only on measured concurrency/operational need.

Target developer/operator commands (not yet implemented): `docker compose up -d --build`, `docker compose logs -f`, `docker compose restart bot`, `docker compose down` (never delete data volumes during normal stop). Fail closed on missing secrets. Website remains available if bot is down; publication queues safely; bot retries if website is temporarily unreachable. No public legacy bot API.

#### Ordered implementation and acceptance

The P0–P12 labels below are the unified integration program, not the historical Admin localization phase labels elsewhere in this file. Execute sequentially; do not skip a gate. Implementation proceeds in the owner-approved phase order, with CI acceptance gates.

| Phase | Scope | Acceptance gate |
|---|---|---|
| P0 — Stabilize | Fix bot exact-head CI and remaining deprecated dependencies (ranking/points/rewards, payment, per-token price fetching). Remove transitional code only after isolating useful logic; if a replacement is needed, define a small fail-closed port and mock it rather than keep an active duplicate product backend. Fix website Admin/Auth regression and finish locale checks. Inventory files, dependency boundaries and retained tests. | Both baselines green, no retired runtime endpoints/jobs, no ordinary-member signal submission, no deleted required capabilities, documented remaining ports. |
| P1 — Monorepo | Import only reviewed Python package, necessary tests and tools into `bot/`; retain pinned source commit provenance and rollback reference. Merge CI, dependency manifests and ignore rules without moving existing Next.js paths or secrets. Remove overlapping docs/deployment instructions. Keep source repository until P12. | Website and bot suites pass independently in one repo; no accidental duplicate frontend, data files, secrets or unused legacy product stack. |
| P2 — Bot reengineering | Audit and simplify runtime, authorization, handlers and UX; replace duplicate product services with fail-closed ports, optimize delivery, storage and diagnostics. Preserve tests and essential capabilities; no container work. | Compact entrypoint, explicit boundaries, no duplicate product authority, regression and denial tests green. |
| P3 — Contract | Versioned API/event schemas and contract fixtures shared by TypeScript/Python. Define command/result error types, authenticated service identities, TLS at external boundary, scoped credentials, replay protection, monotonic revision, idempotency keys and transactional outbox/inbox. Update system design section/diagram and tests. | Cross-language contract tests, unauthorized/replayed/malformed requests rejected; durable retries, dedup and reconciliation under failure; no direct DB sharing. |
| P4 — Identity | Verified Telegram initData, lossless numeric identity, first verified login, public anonymous browsing, browser Telegram sign-in and existing verified email linking/OTP. Separate privileged sessions, no fake email or unsafe automatic account merging. | Real Telegram and browser login plus valid/forged/expired/replayed data, linking/account takeover and session tests. |
| P5 — Access | MEMBER/ADMIN/OWNER and independent Alpha Plus entitlement. Reuse Team/Members; numeric ID pre-provisioning, grant/revoke/renew/expiry, audit, protected last OWNER and no self-escalation. Private Market/Calls unlock only for active entitled members; staff role alone grants no subscription. | Role/ownership matrix, unauthorized direct API, expiry/revocation, no private cache/SEO leaks, independent review remains intact. |
| P6 — Calls | Website canonical Call lifecycle; authorized bot submission/result commands -> validated website service; publication/result events -> bot. Keep existing Market/Calls UX and private/public split; validated data only, independent approval. Preserve correction history, never invent historic prices. | End-to-end create/review/publish/update/result, duplicate/out-of-order and offline recovery tests; no echo loops or unauthorized changes. |
| P7 — Notifications | Published article/Call and relevant update events -> durable bot delivery. Canonical localized link, safe concise payload, inline لغو اعلان / Unsubscribe. Opted-in reachable audience only; check current entitlement and preferences again at dispatch. Global editorial/Call unsubscribe, re-enable in settings; distinguish necessary account/security notices. Deduplicate bilingual variants. | Dry-run and isolated approved test chat; opt-out suppresses queued sends, VIP privacy, retries/restarts, duplicate and blocked-user cases. |
| P8 — Profile | One responsive Member profile with identity, membership status, expiry/remaining time for Alpha Plus, support/renewal; ordinary member sees concise upgrade explanation and verified support link. No checkout. | Anonymous/ordinary/active/expired/revoked experiences, both themes and languages; accessible mobile and desktop. |
| P9 — Market/Track Record | Only BTC/ETH/SOL compact USD quotes, cache, timestamp, source, stale/error state, provider terms/limits review. Track Record methodology approval, evidenced outcomes and corrections, no invented returns, no leaderboard. | Mocked provider failures and responsive checks, independently validated methodology and deterministic evidence-backed figures; honest empty state. |
| P10 — Hardening | End-to-end test suite across browser and Telegram, RTL/LTR and both themes, keyboard/screen reader, API authorization, rate limits, dependency/security review, resource budgets, recovery and operational diagnostics. Keep staging isolated, no production notifications. | Green exact-head CI; human acceptance, independent security review and restore drill; all critical/high issues resolved or explicitly accepted by owner. |
| P11 — Release | Verify VPS capacity, DNS/HTTPS for memelandpro.com, secrets, least privilege, reverse proxy, persistent volumes and off-host backups; deploy staging then production via Compose, validate public browsing, Telegram launch, approved real delivery and smoke/rollback. | Actual mobile Telegram and browser acceptance, health checks, rollback and recovery proven; release owner approval. |
| P12 — Close | Switch BotFather/menu URL to canonical new site after acceptance, stop old services safely, remove remaining compatibility adapters, archive original repo only after provenance and rollback verification. Update single project contract, runbooks and release tag. | One active repo/runtime stack, no duplicate polling/webapp, final green CI and owner sign-off. |

Implementation discipline: small reviewed direct-main commits with an expected-head lease, no force push, exact-head CI before phase closure. Keep concise diagnostic logs without secrets or sensitive payloads; short comments that explain constraints. No feature expansion, payment, legacy data import, ordinary-user signal submissions, ranking, prizes, or per-token price feeds. Owner approval is needed for real production secrets, DNS/BotFather changes, deployment and archive. Keep approved design intact; no speculative redesign.

### Main-branch change discipline

- Work in small coherent commits on `main`; verify locally before publishing and inspect exact-head CI before starting a subsequent phase. The owner-authorized direct-to-main workflow remains in effect; do not silently switch to PR-only development.
- Follow [CONTRIBUTING.md](./CONTRIBUTING.md) for commit messages, branch naming when branches are needed, PR evidence, and cleanup. Keep `main` as the only canonical implementation branch.
- Review Dependabot updates weekly. Do not merge dependency updates solely because CI is green; inspect changelogs, peer compatibility, migrations and runtime impact.
- Keep behavior changes separate from mechanical file moves or formatting. Never force-push over another contributor's work.
- Perform scoped organization and cleanup in every phase; Phase 5 consolidates remaining cross-cutting organization. Move/delete only after tracing imports, callers, CSS cascade, tests and runtime references. Preserve URLs and public module contracts.
- Do not mass-rewrite globals.css. Extract styles only when a demonstrated readability/ownership problem is solved without changing cascade behavior. Share UI patterns only where semantics genuinely match.
- Preserve the existing permission/workflow tests and browser assertions when organizing test code. Improve failure diagnostics without weakening checks.
- Measure performance before optimization. Preserve request-specific nonce CSP and explicit private/no-store boundaries; never cache personalized HTML or entitlement decisions for shared delivery.
- Update Section 12 in place after each phase with concrete validation and the single next task. External hosting/contact/email decisions block only their dependent release steps, not independent code work.

## 12. Current repository status and immediate next task

**Current release status: HOLD.** The [audit](docs/PRODUCTION_READINESS_AUDIT.md) inventories 47 pages and 51 explicit handlers. The [defect ledger and measured results](docs/PRODUCTION_READINESS_PROGRESS.md) record the remaining human, security and operational gates. Latest full CI [run 49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300) passed on test commit `39703d0` and verifies security fix `105e5d2`: 55/55 steps, 276/276 tests, zero npm audit vulnerabilities, database validation/deploy/drift checks, encrypted backup-restore verification, typecheck, lint, production build, Admin/Auth + Member OTP E2E, and 256 accessibility samples with zero findings in selected axe rules. Forged-origin JSON writes, bodyless Admin actions and same-site cross-origin actions are rejected without state changes; all 17 bodyless mutation routes are covered. CI produced 463 compressed browser screenshots, 16 homepage review images and a 19-route performance baseline. Automated scans and synthetic fixtures do not replace manual accessibility, independent security review or staging acceptance. Local verification used an isolated migrated SQLite database and mocked email. Use [the operating guide](ops/README.md) for restore compatibility, service templates, alerts and rollback.

**GitHub maintenance:** [docs/REPOSITORY_MAINTENANCE.md](docs/REPOSITORY_MAINTENANCE.md) is the source for Git housekeeping. Cleanup is complete: 45 SHA-verified stale refs were deleted, the superseded Light Theme branch was reviewed and retired, zero open PRs remain, and `main` is the only branch. Before Admin localization, the latest product-code commit was `105e5d2` (Admin API origin/CSRF hardening); the current owner-authorized Admin locale foundation is the next product-code change and requires exact-head CI verification. GitHub branch protection is active; automatic head-branch deletion remains disabled, and merge, rebase and squash were all enabled at the last settings check. The owner must apply the settings listed in Issue #46.

**Dependency maintenance:** PRs #47 (Next.js/Better Auth patch), #49 (dotenv 18) and #51 (@types/better-sqlite3 9.6.0) were merged after CI and compatibility review. PR #48 (Node 26 typings) and #50 (TypeScript 7) were closed without merging because they do not match the current Node 22 runtime / ESLint peer range. No PRs remain open.

**Repository CI after the maintenance commit:** [run 49399529142](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49399529142) passed on commit `33fb739` with 55 successful steps, 275/275 tests, zero reported npm audit vulnerabilities, production build, Admin/Auth + Member OTP browser smoke, both accessibility matrices and all six evidence artifacts. Documentation-only follow-up commits are marked `[skip ci]`; no application code changed after the tested commit.

**Latest previously verified CI (before Admin localization):** main run [49611921300](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49611921300) passed all 55 steps on test commit `39703d0`, verifying product/security fix `105e5d2`: 276/276 tests, database/restore checks, build, authenticated E2E including origin rejection and six evidence artifacts. The Admin locale foundation is a subsequent product-code change; its exact-head CI result is pending. The earlier housekeeping-only run [49605888568](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49605888568) also passed. The temporary cleanup workflows were removed after execution and made no product-code changes. The first branch-cleanup run reported a failure only in its final newline-format assertion after all 45 deletes; direct GitHub API verification confirmed the expected branch set. The Light Theme retirement workflow passed.

**Performance:** Space Grotesk is already an ASCII WOFF2 subset. Inter uses a Latin subset with full-script fallback. Cold English homepage fonts fell from 362,780 to 222,916 bytes. At 390px the Opportunity metadata now reserves a separate date row. Throttled mobile Persian Opportunity CLS fell from 0.170 to 0.002 in the local sample. Track actual user experience separately.

**Screenshot hygiene:** mobile keyboard tests still verify the visible focus ring and Escape-to-toggle focus restoration. The screenshot step blurs the active element only after those assertions, so reference screenshots show the neutral UI state without weakening accessibility checks.

**Product and security invariants to preserve:** bilingual Persian RTL / English LTR public experience; cookie-persisted Dark/Light themes; separate invitation-only Member OTP and Admin authentication; role- and ownership-scoped CMS/evidence workflows; immutable revisions, audit records and issued Call terms; published-only public reads; server-enforced Alpha Plus entitlements; Track Record remains noindex and figure-free; CSP uses fresh document nonces in `src/proxy.ts`. Do not weaken origin/CSRF checks, permissions, publication boundaries or existing public URLs.

**Completed foundation:**
- **Phase 0:** implementation instructions and phases reconciled; obsolete audit diary removed without changing application behavior, data model or dependencies.
- **Phase 1:** request-fresh database readiness checks cover migration state and generated-model tables while memoizing connection setup; regression and real HTTP checks cover healthy, missing-table and migration-failure states. Shared empty-state and theme recovery styling works in Dark/Light, with focused contrast and responsive browser checks.
- **Phase 2:** all 91 standard JSX fields use shared theme-aware control styling. Field, placeholder, boundary, hover, focus, invalid, readonly and disabled states are centralized; regression and browser checks cover Public/login and authenticated OWNER forms. No authorization or interaction behavior was changed by the styling migration.
- **Phase 3 — interaction and validation slices:** Member OTP digit normalization, focus movement and error recovery; mobile navigation Escape/focus restoration; Member sign-out retry and session revocation; Article, Call, Opportunity and Source field-level validation; shared unsaved-change protection; and the shared evidence picker are implemented and covered by authenticated browser checks. The evidence picker retains selected sources, starts with eight items, supports server-side search and pagination, and keeps already-attached evidence visible on edit routes.
- **Source and Project Update consistency:** Source create/edit now clear stale field and form-level errors on correction; both routes verify rejected-input preservation and cancel/accept behavior for same-origin links. Project Update create/edit now share the same server-validation recovery coverage, preserve rich-text and selected evidence after rejection, clear stale form-level errors, and guard duplicate submissions. Rich-text and evidence groups expose their validation messages through `aria-describedby`.

**Admin localization status:** The separate `/admin` preference, login/navigation, dashboard, lists, editorial forms and details, rich-text controls, member/team/session UI and shared controls have Persian/English localization. Admin switching preserves editorial language and authorization. Full CI passed on `afebced` (run 49665462549). Expanded governance and editorial regression/browser coverage is submitted for exact-head verification; remaining manual RTL, screen-reader and real-device review, and unmatched dynamic validation messages are not yet certified. Do not claim P1 acceptance until the current CI and targeted review pass.

**Current verified UX state:**
- Article, Opportunity and Call browser validation checks verify that correcting a field clears its stale form-level alert; Call also verifies unrelated field errors remain visible.
- Shared `useUnsavedChanges` guards browser unloads and same-origin anchor navigation. The Article, Source and Project Update browser smoke checks exercise cancelling internal navigation and verify unsaved values remain intact; Source and Project Update also verify accepting navigation.
- Browser Back/Forward is not intercepted: the native `beforeunload` event does not cover same-document Next.js history transitions. Programmatic route transitions are not globally intercepted; the inspected editor transitions occur after successful saves, where dirty state is cleared before `router.replace`. Do not patch Next.js history internals or monkey-patch `pushState`/ `replaceState` to simulate a global guard. Revisit only if a supported app-level navigation mechanism and real browser regression test are available.
- Latest public and Admin/Auth screenshots cover the captured routes across Persian/English, desktop/mobile and both themes. They are generated from an isolated CI database and some public routes intentionally contain synthetic CI fixtures; use them for layout, responsive, locale, theme and interaction evidence, not as proof of production editorial content or approved copy.
- Mobile Opportunity source search remains readable with a compact eight-source default. CSS cleanup remains non-semantic and whitespace-only; do not merge theme/breakpoint overrides blindly.

### Immediate next task

P0 stabilization is complete for the retained source baseline: bot `92b11382e2035b3e2e185fcc29b76d7828f24114` ([CI 49687431304](https://github.com/MehdiGhouryani/MEMELAND/actions/runs/49687431304)) and website `1e7e786` ([CI 49681074973](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49681074973)) are green. Owner-directed sequencing adjustment: do not rewrite the still-needed local product adapters before import; isolate/replace them in P3–P7 as canonical website capabilities are delivered. P1 import: 110 source files copied into `bot/`, all matching source blob SHAs; 41 retained test files, separate website and Python jobs in the existing workflow. Exclude historical standalone deployment layout/test, exploit demonstration, old README/reports, credentials, runtime databases and old frontend. The source repository remains intact. Transitional local Call/VIP/staff/content adapters are not the final integration and must not be deployed or exposed as an independent product backend. P1 acceptance confirmed by combined CI and path/layout checks. P1 accepted: combined CI run 49688155432 passed on 2c32833 (website and 41 bot regression files). Owner-directed P2: reengineer the bot before orchestration. P2.1 audit, P2.2 runtime decomposition, P2.3 access and settings, P2.4 handlers/menu UX, P2.5 remove duplicate backend through fail-closed ports, P2.6 notification and site boundary, P2.7 storage/logging, P2.8 regression review. Compose is deferred until the bot rewrite and interface boundaries are accepted; implementation remains before release. P2 started with separating handler registration, operational commands and worker registration from main.py; operational commands now require an owner in private chat. Production remains HOLD.

Repository cleanup is complete; do not rerun the one-time branch scripts. The remaining repository action is owner-only GitHub configuration: enable automatic deletion of merged branches, disable merge commits and rebase so Squash is the only merge method, and add a `main` ruleset blocking force-push and branch deletion while preserving authorized direct pushes. Track this in [Issue #46](https://github.com/MehdiGhouryani/Memeland_website). The next release work after those settings is to execute the [manual release acceptance checklist](docs/MANUAL_RELEASE_ACCEPTANCE.md): accessibility/keyboard/screen-reader review, independent application security review and human workflow acceptance on staging. Host selection, persistent storage, off-host backup/restore, domain/TLS, production secrets and real OTP delivery remain release blockers. No VPS, DNS, production database, email provider or deployment changes have been made.

**Maintenance rule:** update this file in place, replace stale facts, keep one immediate next task, and do not append a chronological diary or create a competing roadmap.

P2.3 checkpoint: centralized Telegram entry policy, owner-only sensitive conversation steps, private-only text dispatch and state clearing on denial are implemented. Legacy membership authority remains transitional; canonical website role/entitlement contracts are future work. P2.3 foundation is covered by the exact-head bot regression suite.

P2.4 checkpoint (2026-12-16): compact role-based Telegram menu; retired ranking/active-feed callbacks fail closed; feature controls, VIP presentation, signal parsing, signal submission, admin signal review/results, broadcast and member workflows are separated into dedicated modules. `admin.py` reduced from 600 to 157 lines; `signals.py` reduced to 279 lines. Dedicated modules include `admin_features.py`, `admin_signals.py`, `admin_broadcast.py`, `admin_members.py`, `signal_parser.py`, `signal_submission.py` and `vip_views.py`. Callback IDs are validated before persistence; admins cannot self-block or self-assign VIP Helper. Regression suite covers 47 bot test files. Exact HEAD `e1c5689` passed [CI 49786032516](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49786032516): Web verification 54/54 and Bot Regression success, including browser Admin/Auth smoke and evidence artifacts. P2.4 remains open: complete VIP handler decomposition into shared access, commands and admin panel modules, then audit role and conversation-state transitions.

Next: continue P2.4 by separating VIP command handlers from panel callbacks while preserving the compatibility facade and role checks. Run the exact-head CI suite. P2.5 starts only after P2.4 acceptance and replaces transitional local backend adapters with fail-closed website API ports. Compose remains deferred; Production HOLD.