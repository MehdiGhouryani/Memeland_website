undefined

### 2026-12-08 — Priority 2, audit pass 4 (unused formatter exports)

- [x] Searched all repository source, routes, tests and docs for `formatNumber`, `formatCurrency`, `formatPercent` and `formatDate`.
- [x] Confirmed the first three names occur only in their defining file; retained `formatDate`, which has 10 route/component consumers.
- [x] Removed the three unused numeric formatters and added a regression check for the retained UTC date formatter.
- [x] Kept exact-decimal financial values and schemas unchanged; no conversion through JavaScript `number` was introduced.
- [ ] Continue final repository-wide import/reference and dependency review, then enter the Opportunity author/reviewer UX phase.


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
- [x] Close Phase 14 after expanded browser QA passed. Continue remaining Priority 2 reference/dependency audit before the deeper reviewer UX pass.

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
- [ ] Continue Priority 2 full reference/import/static asset/CSS/dependency audit; do not remove unresolved modules or packages without proof.


### 2026-12-08 — Priority 2, audit pass 5 (dormant bot configuration removed)

- [x] Traced every `BOT_INTEGRATION_*` occurrence across tracked source, config, tests, environment examples and project docs.
- [x] Confirmed there is no runtime adapter or consumer and that the product contract explicitly defers Telegram sync pending a separate security/data contract.
- [x] Removed the three unused settings, their unused URL helper and dead environment validation; replaced the default-false test with a guard against reintroducing unimplemented settings.
- [x] Kept the future isolation/approval requirements in PROJECT.md and left the bot database untouched.
- [ ] Continue remaining route/import/export graph and inspect CSS class usage before the final Priority 2 closeout.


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
- [ ] Continue Priority 2 full repository reference/import/export, static asset/CSS selector and dependency/config/script/test audit; do not remove unresolved files or packages without proof.


### 2026-12-08 — Priority 2, audit pass 6 (targeted route/import, asset and toolchain trace)

- [x] Verified the current main head and CI run 48047237394; the commit's documentation-only changes passed the full workflow, including npm audit, Prisma checks/migrations/drift, TypeScript, ESLint, all tests, production build and Chromium Admin/Auth smoke.
- [x] Traced representative low-level modules to live consumers: jsonResponse → health route; getOpportunityTypeLabel → Opportunity/Update list and detail routes; createPageMetadata → public metadata/page routes; formatDate → public and member pages; RouteLoadingView → Market/Updates loading entrypoints; RuntimeErrorView → app error/global-error entrypoints; ResearchSectionNav → Research/Opportunity/Update routes; MemberSignOutButton → member account page.
- [x] Confirmed all four public brand images have runtime placements: primary emblem in shared BrandMark and site metadata, Home Hero art on Home, frog-coin only in About, and radar art only in Market. Existing asset tests enforce the supporting-image scope, dimensions/transparency and the primary-brand/Home-image contracts.
- [x] Confirmed RootLayout loads the local Estedad and Inter variable fonts; both corresponding OFL license notices and the font README remain tracked.
- [x] Traced the Better Auth CLI wrapper to scripts/auth-schema.config.ts; verified dotenv/SQLite backup-restore tools, Prisma configuration, Tailwind PostCSS, ESLint/Next config and the CI workflow have explicit callers or framework roles. The focused test:db command remains a useful direct developer command even though the full npm test suite is the CI gate.
- [x] Reviewed the browser smoke route matrix: 21 public route/locale targets are checked across desktop, laptop, tablet and mobile viewport groups; direction, overflow, the dedicated Market layout, Call detail content and About/Market asset loading/scope have explicit assertions. Existing reviewer-feedback screenshots were reviewed under Phase 15.
- [ ] Finish the class-by-class CSS selector-to-markup review. Existing CSS uses layered route styles and responsive overrides; selectors without an obvious literal match require inspection of dynamic class composition and framework/rendered entrypoints before any removal.
- [ ] Do not remove any additional runtime module, package or CSS rule based only on a zero-result text search. Complete the remaining selector review before closing Priority 2.
