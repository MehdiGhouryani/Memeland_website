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
