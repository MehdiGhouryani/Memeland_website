# MemeLand — Implementation Roadmap

### 2026-12-08 — Priority 2, audit pass 4 (unused formatter exports)

- [x] Searched all repository source, routes, tests and docs for `formatNumber`, `formatCurrency`, `formatPercent` and `formatDate`.
- [x] Confirmed the first three names occur only in their defining file; retained `formatDate`, which has 10 route/component consumers.
- [x] Removed the three unused numeric formatters and added a regression check for the retained UTC date formatter.
- [x] Kept exact-decimal financial values and schemas unchanged; no conversion through JavaScript `number` was introduced.
- [x] Complete the repository-wide import/reference and dependency review, then proceed to the Opportunity author/reviewer UX pass.


### 2026-12-08 — Priority 3, Opportunity UX pass 1

- [x] Inspected the existing server workflow and confirmed Draft → In Review → independent review → Approved → separate publish is enforced in service/API code.
- [x] Mapped current Zod error responses to existing Opportunity and Update form fields with accessible inline errors; retained form-level feedback for unscoped issues.
- [x] Added incremental pagination to both source-reference pickers and kept already-attached sources visible on edit, even when outside page 1.
- [x] Added previous/next pagination to the Source Library using the existing GET API, with bounded safe page parsing.
- [x] Preserved the existing sourceReferenceIds validation, source minimum rules for Project Updates, author ownership, immutable revisions and independent reviewer policy.
- [x] Run TypeScript, lint, unit/integration tests, production build and Chromium screenshot smoke for Opportunity create/edit, Update create/edit and Source Library (run 48040879450, commit `adf18fed31a504fbab42756ffefeff86ffa7ff47`).
- [x] Review validation errors, selected references from later pages, mobile and desktop layout, and author/reviewer visibility. The invalid URL error/recovery and 50+ source pagination were exercised in Chromium; author/reviewer Update workflow smoke also passed.


### 2026-12-08 — Priority 3, browser QA expansion

- [x] First Opportunity UX implementation passes typecheck, lint, test suite and build on commit `c6247ef4026c6b95ce1871443b1aa6bf78f767a3`; existing authenticated Admin/Auth browser smoke and Update workflow pass.
- [x] Extend browser coverage to the Opportunity directory, create form, Source Library page 1 and page 2 at desktop/tablet/mobile.
- [x] Add an invalid-but-browser-valid URL submission to verify the API Zod message is connected to its field and disappears after correction; the invalid draft is not saved.
- [x] Run the expanded Chromium smoke and inspect the new validation screenshots (145-image artifact `16159310704`).
- [x] Close Phase 14 after expanded browser QA passed. The remaining Priority 2 reference/dependency audit and reviewer UX pass are completed.

- [x] Normalize validation IDs for camelCase fields and align the browser fixture selector with the rendered `aria-describedby` target.


### 2026-12-08 — Priority 3, evidence pagination E2E

- [x] Seed 51 additional temporary SourceReference rows in the CI-only SQLite database.
- [x] Assert Opportunity picker page 1 contains 50 options and a Load More control.
- [x] Click Load More and assert additional options arrive via the authenticated page-2 API response.
- [x] Assert the Source Library first page exposes its Next link and page 2 exposes Previous.
- [x] Re-run CI and inspect the expanded admin screenshots; run `48040879450` passed and fixture-only rows remained isolated to the disposable CI database.


### 2026-12-08 — Phase 14 closed

- [x] CI run `48040879450` passed on `adf18fed31a504fbab42756ffefeff86ffa7ff47`.
- [x] All checks passed: npm audit, Prisma validation/generation and migrations/drift, TypeScript, ESLint, full tests, production build, Chromium install, Admin/Auth smoke and screenshot upload.
- [x] Chromium exercised Opportunity list/create, Sources page 1/page 2 at desktop/tablet/mobile, field-level validation and recovery, Update evidence workflow with independent reviewer, plus 50→next-page source picker interaction.
- [x] Reviewed the 145-PNG artifact `16159310704`; no horizontal overflow observed on the inspected admin Opportunity/Sources screens.
- [x] Phase 14 accepted. No deployment claim: this verifies the main-branch CI build and browser test, not a production release.
- [x] Complete the Priority 2 reference/import/static asset/CSS/dependency audit; keep unresolved candidates until proven unused.


### 2026-12-08 — Priority 2, audit pass 5 (dormant bot configuration removed)

- [x] Traced every `BOT_INTEGRATION_*` occurrence across tracked source, config, tests, environment examples and project docs.
- [x] Confirmed there is no runtime adapter or consumer and that the product contract explicitly defers Telegram sync pending a separate security/data contract.
- [x] Removed the three unused settings, their unused URL helper and dead environment validation; replaced the default-false test with a guard against reintroducing unimplemented settings.
- [x] Kept the future isolation/approval requirements in PROJECT.md and left the bot database untouched.
- [x] The route/import/export graph and CSS class usage review are complete.


### 2026-12-08 — Priority 3, reviewer feedback visibility

- [x] Traced review-change reasons to immutable AuditEvent metadata for both ProjectTranslation and ProjectUpdateTranslation.
- [x] Reused the most recent matching audit event and existing AdminUser record to expose reason, reviewer display name and explicit UTC time in the private admin DTO.
- [x] Added a shared review-feedback panel to both Opportunity and Update detail pages; visible during Draft/In Review, hidden once approved/published/archived.
- [x] Added browser coverage for an independent OWNER returning an Update, the author's feedback view, editing/resubmitting and the subsequent independent approval.
- [x] Verify TypeScript, lint, test suite, build and the author/reviewer screenshots in Chromium (run 48046527208, commit `09da8185f47c7ce8c15fa9b25d32fad4e68da857`).


### 2026-12-08 — Phase 15, visual review and final lifecycle guard

- [x] Reviewed the reviewer In Review screen and author Draft feedback screen in desktop and mobile Chromium screenshots from artifact `16160138755` (148 PNGs).
- [x] Confirmed the review reason is readable, wraps correctly on mobile, and carries reviewer name plus UTC timestamp.
- [x] The full browser flow returned an Update, surfaced the audit-backed reason to the author, saved an edited revision, re-submitted and received independent OWNER approval/publication.
- [x] Added an explicit browser assertion that review feedback disappears after publication.
- [ ] Run the final CI after this last lifecycle assertion; only then close Phase 15.


### 2026-12-08 — Phase 15 closed

- [x] CI run `48046527208` passed on `09da8185f47c7ce8c15fa9b25d32fad4e68da857`.
- [x] All verification stages passed: npm audit, Prisma validation/generation/migrations/drift, TypeScript, ESLint, full tests, production build, Chromium install, Admin/Auth smoke and artifact upload.
- [x] Browser verified the independent reviewer request, author feedback, edit/resave, resubmission, independent approval and publication.
- [x] Browser verified feedback is hidden once the Update is published.
- [x] Reviewed artifact `16162105261` (148 PNGs), including reviewer In Review and author Draft feedback on desktop/mobile.
- [x] No schema migration, mutable comment field, permission or workflow transition was added.
- [x] Phase 15 accepted.
- [x] CSS selector-to-markup review was completed and documented in Priority 2 audit pass 7; no unresolved selector was removed without evidence.
- [x] Complete the repository-wide import/export and runtime-reference review; retain modules/packages with live dynamic, framework, route, CLI, configuration or test references.


### 2026-12-08 — Priority 2, audit pass 6 (targeted route/import, asset and toolchain trace)

- [x] Verified the current main head and CI run 48047237394; the commit's documentation-only changes passed the full workflow, including npm audit, Prisma checks/migrations/drift, TypeScript, ESLint, all tests, production build and Chromium Admin/Auth smoke.
- [x] Traced representative low-level modules to live consumers: jsonResponse → health route; getOpportunityTypeLabel → Opportunity/Update list and detail routes; createPageMetadata → public metadata/page routes; formatDate → public and member pages; RouteLoadingView → Market/Updates loading entrypoints; RuntimeErrorView → app error/global-error entrypoints; ResearchSectionNav → Research/Opportunity/Update routes; MemberSignOutButton → member account page.
- [x] Confirmed all four public brand images have runtime placements: primary emblem in shared BrandMark and site metadata, Home Hero art on Home, frog-coin only in About, and radar art only in Market. Existing asset tests enforce the supporting-image scope, dimensions/transparency and the primary-brand/Home-image contracts.
- [x] Confirmed RootLayout loads the local Estedad and Inter variable fonts; both corresponding OFL license notices and the font README remain tracked.
- [x] Traced the Better Auth CLI wrapper to scripts/auth-schema.config.ts; verified dotenv/SQLite backup-restore tools, Prisma configuration, Tailwind PostCSS, ESLint/Next config and the CI workflow have explicit callers or framework roles. The focused test:db command remains a useful direct developer command even though the full npm test suite is the CI gate.
- [x] Reviewed the browser smoke route matrix: 21 public route/locale targets are checked across desktop, laptop, tablet and mobile viewport groups; direction, overflow, the dedicated Market layout, Call detail content and About/Market asset loading/scope have explicit assertions. Existing reviewer-feedback screenshots were reviewed under Phase 15.
- [x] Completed in audit pass 7: checked every global class selector against TSX usage and dynamic class composition; retained all route/responsive variants not proven dead.
- [x] Removed no additional runtime modules or packages based only on a zero-result search; unresolved references remain protected.



### 2026-12-08 — Priority 2, audit pass 7 (CSS audit closure, MemeLand brand and owner Audit Log)

- [x] Completed the class-by-class src/app/globals.css selector-to-markup review against all 68 TSX files: 230 unique class selectors checked; 223 direct literal references confirmed; four dynamic Call risk variants retained.
- [x] Removed only three confirmed dead selectors: .font-latin, .site-nav__action (including its dead hover/responsive/UX override blocks) and .runtime-loading__line--short; retained 35 multi-block selectors where route or responsive contexts differ.
- [x] Verified no exact duplicate selector/context/body blocks, duplicate declarations or empty CSS rules remained after the approved cleanup. Added regression coverage for the removed selectors and retained dynamic variants.
- [x] Standardized the visible brand spelling to MemeLand and introduced a locally bundled Space Grotesk variable font for the wordmark only; Estedad and Inter retain their existing reading/UI/data roles and OFL notices are tracked.
- [x] Added an OWNER-only, read-only Audit Log page and GET API with bounded text search, action, administrator and target-type filters, stable pagination and UTC timestamps. The server service checks audit.read; other roles do not receive the navigation link and are redirected from the page.
- [x] Kept audit output data-minimized: only allowlisted metadata is summarized; raw email addresses and ipHash are not selected or exposed. No audit mutation endpoint, permission expansion or workflow transition was added.
- [x] Added the AuditEvent.occurredAt index in migration 20261208164000_audit_event_occurred_at_idx and a CI migration-presence check. Existing append-only triggers and event writers remain unchanged.
- [x] Added contract tests for query bounds, Owner-only authorization, read-only API shape, metadata allowlist/PII exclusion and index/migration presence.
- [x] Extended Playwright smoke coverage for the owner Audit Log at desktop/tablet/mobile sizes, event visibility, administrator-name search, absence of email/IP hash and owner mobile navigation.
- [x] CI run 48110117108 (#616) passed on commit 926c2f233a717ecc53539021ac113c30f11b8d4b: npm audit, Prisma validation/generation/migration deploy/schema drift, TypeScript, ESLint, all 133 tests, production build, Playwright Chromium Admin/Auth smoke and screenshot artifact upload.
- [x] Uploaded screenshot artifact 16189053940 (workflow artifact: memeland-main-ui-screenshots, 49,589,236 bytes; retained until 2026-12-15).
- [x] Complete the repository-wide import/export and runtime-reference review; retain modules/packages with live dynamic, framework, route, CLI, configuration or test references.
- [ ] Complete screen-reader/keyboard announcement and reduced-motion QA. CI smoke is not a substitute for a full assistive-technology review.
- [ ] Keep production deployment and real production email testing separate from CI; no Production deployment is claimed.


### 2026-12-08 — Priority 2, audit pass 8 (module surface and accessibility)

- [x] Restricted `src/lib/admin-api.ts` to route-facing public helpers; internal error implementation details are now module-private. Added a contract test for the public API surface.
- [x] Made internal locale/message types and unused locale helper private or removed them while retaining the shared locale contracts and path utilities used by routes.
- [x] Made implementation-only response DTO types in the public content and Call DALs module-private. Preserved the Call summary/detail types and DAL functions consumed by public routes and sitemap generation.
- [x] Added regression contracts for locale exports and public DAL export boundaries. No dependency, route, schema, permission or database behavior was changed.
- [x] CI #621 passed on commit `1d7e94e517a2d762c861815de5928aa8eb8d16e7`: 134 tests passed, including typecheck, lint, Prisma validation/deploy/schema drift, production build, Chromium Admin/Auth smoke and screenshot upload.
- [x] Added `aria-busy` and polite live-region announcements to editorial Call, Opportunity/Update and Article workflow actions while they are pending.
- [x] Added a focused accessibility contract suite for focus visibility, loading/error/validation announcements, workflow status semantics and named native mobile disclosure controls.
- [x] Extended Chromium smoke to emulate `prefers-reduced-motion: reduce` and assert that smooth scrolling, navigation/card transitions and the loading shimmer are disabled; existing Tab/Enter mobile-menu checks remain in place.
- [x] CI #622 passed on commit `b02cca722e743044173369962f72a23894b5367b`: 140 tests passed, zero failed; Prisma validation/deploy/drift, typecheck, lint, build, Chromium installation, Admin/Auth + Member OTP E2E smoke and screenshot upload all succeeded.
- [x] Uploaded screenshot artifact [`16192728298`](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48115522703/artifacts/16192728298), retained until 2026-12-15.
- [x] Complete the remaining runtime-reference and dependency audit across dynamic imports, Next.js conventions, framework/route entrypoints, CLI, configuration, tests and assets; no further safe dependency/module removals were found.
- [ ] Perform manual screen-reader and assistive-technology review. Automated semantic contracts and Chromium checks do not establish full screen-reader compatibility.
- [ ] Keep production deployment and real production email testing separate from CI; no Production deployment is claimed.


### 2026-12-08 — Priority 2, audit pass 9 (runtime reference closure and SQLite trigger source)

- [x] Rechecked all 144 TypeScript/TSX source files against static imports, prior dynamic-import findings and Next.js App Router conventions. Retained framework-owned entrypoints such as `src/proxy.ts`, route handlers, loading/error boundaries, metadata routes and the root layout.
- [x] Verified the operational TypeScript/CLI configurations, Better Auth CLI config, CI-only Resend mock, encrypted SQLite backup/restore scripts and their package-script/test references.
- [x] Reviewed all direct runtime/dev dependencies and package-lock alignment. Each direct package has a runtime, build, test, type or tooling role; no additional safe package removal was identified.
- [x] Reconciled `.env.example` with the server environment schema. Production-only requirements remain enforced by the server schema; CI-only browser/mail variables remain scoped to the CI workflow.
- [x] Confirmed local brand images and font files have actual page/layout or licensing references. No asset was removed based on filename search alone.
- [x] Found `prisma/sqlite-extras.sql` was a stale, non-runtime SQL snapshot referenced only by `tests/domain-schema.test.mjs`. Its 80 trigger names were already represented in the immutable migration chain, which contains 100 unique trigger definitions across 11 migration files (117 CREATE occurrences, including intentional redefinitions).
- [x] Removed the stale SQL snapshot and changed the schema contract test to read all committed migration files directly. Added explicit coverage for Call, Opportunity, EVM, Member and Audit trigger families; no database migration or production trigger behavior was altered.
- [x] CI #627 passed on commit `ef5b719154320a64eaf995f3d4ee9861d64881e5`: 141 tests passed, zero failed; npm audit, Prisma validation/generation/deploy/drift, typecheck, lint, production build, Chromium install, Admin/Auth + Member OTP browser smoke and screenshot upload all succeeded.
- [x] Uploaded screenshot artifact [`16194811267`](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/48119561449/artifacts/16194811267), retained until 2026-12-15.
- [ ] Complete a manual screen-reader/assistive-technology review of the public, member, admin and editorial workflow surfaces. Automated CI assertions do not substitute for NVDA/VoiceOver or equivalent manual testing.
- [ ] Keep real production email testing and production deployment separate from CI; no Production deployment is claimed.


### 2026-12-08 — Priority 3, Market single-Call layout and metadata refinement

- [x] Center each day group containing exactly one Call; cap the single card at 560px on wide layouts so it does not sit awkwardly at one edge of the two-column grid.
- [x] Preserve the existing two-column layout for groups with multiple Calls and the one-column layout at compact viewport sizes.
- [x] Raise the Call setup/date, risk/horizon metadata, entry label and action text to readable functional sizes (12px / 11px minimums) without altering price strings or card content.
- [x] Add a CSS/markup regression contract and real Chromium assertions for single-card centering, bounded width and metadata sizes in Persian/English.
- [x] CI #635 passed on commit `000d00bf6643951fb8221bbd65fd0c3f182b5a86`: 145 tests passed, zero failed; Prisma validation/deploy/schema drift, TypeScript, ESLint, production build and Admin/Auth + Member OTP Chromium E2E smoke all passed.
- [x] Reviewed the 151-image screenshot artifact `16198292622`, including desktop/mobile Market in Persian and English. The single Call is centered on desktop and remains full-width/legible on mobile.
- [x] No URL/filter contract, Public/Alpha Plus boundary, access rule, Call data, schema or workflow behavior changed.


### 2026-12-08 — Priority 3, Opportunity directory layout and typography

- [x] Apply the compact editorial page header to the Opportunity directory.
- [x] Center a single published Opportunity card on desktop with a 560px maximum width; keep multi-card and tablet/mobile grid behavior intact.
- [x] Improve published date, opportunity type, token identity and source/action metadata sizing.
- [x] Add unit and Chromium assertions for compact header, single-card centering and metadata sizes in Persian/English.
- [x] CI #637 passed on commit `4f83175dfeb29158d3554d061a7964dbce9d04ec`: 147 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Reviewed artifact `16199157040`: Opportunity directory desktop/mobile/narrow mobile in Persian and desktop English. No horizontal overflow observed.
- [x] No Opportunity detail, DAL, filters, route, SEO, schema, permission, review or publish behavior changed.


### 2026-12-08 — Priority 3, Updates archive hierarchy and typography

- [x] Apply the compact editorial page header to the Updates archive.
- [x] Increase author/date metadata to 12px, type and project identity to 11px, content preview to 13px and project-context action to 12px.
- [x] Add unit contracts and Chromium assertions for the compact header and functional text sizes in Persian/English.
- [x] Preserve published-only DAL access, date grouping, search, source links, project context and query-backed pagination.
- [x] CI #638 passed on commit `8148bab0cc1361353d9dd913041a6407129eacb5`: 149 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Reviewed artifact `16198159209`: Updates archive desktop/mobile/narrow mobile, Persian/English and search-state coverage.
- [x] No update content, author identity, source reference, publication rule, DAL, schema or permission behavior changed.


### 2026-12-08 — Priority 3, Research directory hierarchy and article cards

- [x] Apply the compact editorial page header to the Research article directory.
- [x] Center a single published article card on desktop with a 620px maximum width; retain multi-card and tablet/mobile behavior.
- [x] Improve article date/category metadata to 12px, featured marker to 11px, excerpt to 13px and source/action footer to 12px.
- [x] Add unit contracts and Chromium assertions for compact header, single-card geometry, article metadata and the branded empty state.
- [x] Preserve published-only article DAL, locale-aware article URLs, pagination, canonical metadata and indexability rules.
- [x] CI #639 passed on commit `ea6976a9354e1a11f33d74aca332319946b5d813`: 151 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Reviewed artifact `16200069587`: Research directory desktop/mobile, Persian/English and narrow mobile. The oversized two-line Persian heading is now a compact single-line desktop heading and a balanced two-line mobile heading.
- [x] No article detail, content, source, DAL, schema, permission or SEO behavior changed.


### 2026-12-08 — Priority 3, Opportunity profile heading and metadata

- [x] Apply the compact responsive heading scale to the published Opportunity profile.
- [x] Give publication date, author and source-count metadata a 12px minimum; give the optional Opportunity type badge an 11px minimum.
- [x] Add source-contract and Chromium viewport assertions for the heading scale and metadata.
- [x] Preserve published-only DAL access, canonical URL, structured Report data, token identity, thesis, risk/catalyst sections, linked public Calls, Updates, source references and disclaimer.
- [x] CI #643 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Reviewed artifact `16201837027` for desktop/mobile Opportunity detail (Persian and English) and confirmed responsive heading sizing.
- [x] No schema, content, publication, authorization, entitlement or SEO behavior changed.


### 2026-12-08 — Priority 3, issued Call detail hierarchy

- [x] Apply the compact responsive heading scale to published and Alpha Plus Call detail pages without changing their server-side entitlement gate.
- [x] Raise the Call record metadata to 12px and add browser assertions for heading and metadata sizes in Persian/English.
- [x] Preserve exact decimal rendering, entry/invalidation/target values, thesis, append-only timeline, source references, disclaimers, public metadata and Alpha Plus no-index behavior.
- [x] Add contract tests for the public/private lookup boundary and numeric renderers.
- [x] CI #643 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; Chromium public Call detail smoke passed in Persian and English.
- [x] Reviewed artifact `16201837027` for desktop/mobile Call detail and its price-plan, timeline and source sections.
- [x] No access gate, price value, event history, data schema or route changed.


### 2026-12-08 — Priority 3, Research article detail reading hierarchy

- [x] Apply the compact responsive heading scale to Research article detail.
- [x] Increase publication record metadata to 12px, metadata labels to 11px and values to 12px.
- [x] Add contract tests for article detail page scale, canonical/indexable metadata, Article structured data, citations, rich-text rendering and disclaimer.
- [x] Preserve published-only article DAL, locale-aware canonical path, exact source URLs and article content.
- [x] CI #643 passed on commit `865545ce65d16720065132f46595a746f3067e38`: 157 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift and production build passed.
- [ ] Real-browser visual review of an article detail page remains pending because the current CI smoke fixture does not seed a published Article record; no Article-detail screenshot is claimed.
- [x] No article body, source, canonical, structured-data or indexability behavior changed.


### 2026-12-08 — Priority 4, Public bilingual metadata and utility-route consistency

- [x] Localize Contact page content, canonical URL and Open Graph/title description for Persian and English; keep the page non-indexable until real verified contact destinations exist.
- [x] Localize About metadata to match the active locale and include both canonical About routes in the sitemap.
- [x] Preserve official `MemeLand` casing in all user-visible brand labels.
- [x] Localize Track Record/Performance content and metadata in both locales while preserving `noindex` and withholding unverified performance figures.
- [x] Resolve `og:locale` from the canonical route (`fa_IR` for Persian, `en_US` for `/en`).
- [x] Add unit and browser assertions for both locales, metadata, robots and absence of unverified contact/performance destinations.
- [x] CI #648 passed on commit `44b308a3f1a9e146013249b752197c9b598c93a5`: 160 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed. Artifact `16202895625` reviewed for About/Contact.
- [x] CI #651 passed on commit `09e7fa805cbd58e5e70a9499933f075ff2a5c3cc`: 160 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium smoke passed. Artifact `16202374500` reviewed for Track Record in Persian/English.
- [x] Sitemap remains limited to indexable public content; Contact and Track Record are intentionally excluded.


### 2026-12-08 — Priority 4, Published Research Article detail browser coverage

- [x] Extend the isolated CI database fixture to create a sourced Article and pass it through draft, independent review, approval and publication before browser capture.
- [x] Keep the Article published while Chromium checks its English canonical route and Persian fallback route; archive it after screenshots and verify the append-only `ARTICLE_ARCHIVED` audit event.
- [x] Add both Article detail routes to desktop, laptop, tablet, mobile and narrow-mobile screenshot coverage.
- [x] Assert compact title sizing; publication/author/source metadata; rich-text body; source provenance; disclaimer; content-language notice; canonical URL; and locale-appropriate robots behavior.
- [x] Persian fallback displays the original English content with a Persian language notice, keeps the English canonical URL and remains `noindex`; the original English route stays indexable without requiring an explicit robots tag.
- [x] CI #654 passed on commit `7416ef244b6d8aabcc85d22c52ab1fca0e859435`: 164 tests passed, zero failed; TypeScript, Lint, Prisma validation/deploy/drift, production build and Chromium Admin/Auth + Member OTP smoke passed.
- [x] Reviewed Artifact `16208781226` for Article detail screenshots in both locale routes across 1440px, 1024px, 768px, 390px and 360px viewports.
- [x] No production article records, editorial permissions, lifecycle rules, canonical policy, structured data or persistent database data were modified by this CI fixture.


### 2026-12-09 — UI/UX refinement and Light/Dark preparation

- [x] Re-read the current source-of-truth handoff and confirmed the remaining UX work is authenticated Member and Admin/editorial workspace QA; repository-wide imports/dependencies and the global CSS selector audit are already closed.
- [x] Rechecked the actual route inventory: Member login/account; Admin login/dashboard, Members, Audit, Articles, categories, Sources, Opportunities, Updates and Calls; public routes continue to have existing CI visual coverage.
- [x] Confirmed current theme support is Dark-only: RootLayout has no theme preference, globals.css sets dark color-scheme/root tokens, and SiteHeader/AdminHeader have no shared toggle. Existing hard-coded background/text colors in Member and Admin controls must be migrated to semantic variables before Light can be accepted.
- [x] Added docs/ui-ux-implementation-plan.md with the minimal/content-first design rules, explicit two-theme decision, candidate palette, SSR-safe cookie persistence contract, page-by-page route order and acceptance checklist.
- [ ] Implement the shared Dark/Light token foundation and ThemeToggle as a focused first code batch; add persistence, RTL/LTR, keyboard, contrast and Playwright screenshot regression coverage.
- [ ] Continue with Member OTP/account pages, then Admin shell/dashboard/OWNER controls/Audit, followed by Editorial, Opportunities/Updates and Calls. Preserve all auth, permission, review, publication, audit, entitlement and exact-decimal contracts.
- [ ] Manual screen-reader and assistive-technology review remains a human QA gate; no theme or page redesign is claimed complete by this planning/audit change.
