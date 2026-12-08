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
- [ ] Run TypeScript, lint, unit/integration tests, production build and Chromium screenshot smoke for Opportunity create/edit, Update create/edit and Source Library.
- [ ] Review validation errors, selected references from later pages, mobile and desktop layout, and author/reviewer visibility before closing this UX batch.


### 2026-12-08 — Priority 3, browser QA expansion

- [x] First Opportunity UX implementation passes typecheck, lint, test suite and build on commit `c6247ef4026c6b95ce1871443b1aa6bf78f767a3`; existing authenticated Admin/Auth browser smoke and Update workflow pass.
- [x] Extend browser coverage to the Opportunity directory, create form, Source Library page 1 and page 2 at desktop/tablet/mobile.
- [x] Add an invalid-but-browser-valid URL submission to verify the API Zod message is connected to its field and disappears after correction; the invalid draft is not saved.
- [ ] Run the expanded Chromium smoke and inspect the new validation screenshots.
- [ ] Only after expanded browser QA passes, close Phase 14 and continue the author/reviewer UX audit.

- [x] Normalize validation IDs for camelCase fields and align the browser fixture selector with the rendered `aria-describedby` target.


### 2026-12-08 — Priority 3, evidence pagination E2E

- [x] Seed 51 additional temporary SourceReference rows in the CI-only SQLite database.
- [x] Assert Opportunity picker page 1 contains 50 options and a Load More control.
- [x] Click Load More and assert additional options arrive via the authenticated page-2 API response.
- [x] Assert the Source Library first page exposes its Next link and page 2 exposes Previous.
- [ ] Re-run CI and inspect the expanded admin screenshots; keep fixture-only rows isolated to the CI database.
