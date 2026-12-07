undefined

### 2026-12-08 — Priority 2, audit pass 4 (unused formatter exports)

- [x] Searched all repository source, routes, tests and docs for `formatNumber`, `formatCurrency`, `formatPercent` and `formatDate`.
- [x] Confirmed the first three names occur only in their defining file; retained `formatDate`, which has 10 route/component consumers.
- [x] Removed the three unused numeric formatters and added a regression check for the retained UTC date formatter.
- [x] Kept exact-decimal financial values and schemas unchanged; no conversion through JavaScript `number` was introduced.
- [ ] Continue final repository-wide import/reference and dependency review, then enter the Opportunity author/reviewer UX phase.
