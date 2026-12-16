# Production readiness audit · 2026-12-12

> **Historical snapshot:** this audit describes the repository as inspected on 2026-12-12. It is not a live route inventory or current branch/CI status. Refresh current code and exact-head CI; use [PROJECT.md](../PROJECT.md) for current project status and [AI_CONTEXT_MAP.md](./AI_CONTEXT_MAP.md) for task navigation.

## Starting point

Clean main at c083b607abae17e2c079a719f1223c5778237094. For later hosted evidence, [run 49009619385](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49009619385) on b582bdc passed all 47 steps. See the ledger for follow-up checks. The older documented run 48977355784 has screenshot, performance and client bundle artifacts. Those belong to a different revision. Decisions here use fresh local runs. No live service was changed.

The application uses request-localized Next.js App Router routes, a single persistent SQLite database, Prisma 7.10.1, Next 16.5.0 and React 19.3.1 resolved from the lockfile. Installed 550 packages with Node 22.24.0. Baseline production build succeeded. The initial lint pass reported an unused type and the intentionally independent global error stylesheet. Next changed JSX mode during build. The first regression run included the new backup test. No untouched-source coverage percentage was collected.

The 12 migration files create 34 application tables, 104 indexes including SQLite-generated indexes and 102 triggers. Prisma adds its migration ledger. The previous snapshot check recognized only five tables. The previous restore test used just migration one. Backup validation now depends on the release's migration directory and compares the SQL definitions. Restore historical archives with the matching release. Equivalent schema definitions created by different tooling can fail this strict check.

## Scope and evidence

47 page modules (12 public, 2 member, 33 admin), 49 API handlers and 2 explicit sitemap handlers. Metadata routes robots.ts and sitemap.ts are additional. Locale variants come from the proxy. Admin stays English LTR. Alpha Plus is a Market state. OTP is a login state. The Calls listing redirects to Market. The inventory records source presence. It does not assert that every method, role, error state or interaction has passed.

| Page | Browser coverage target | Source lines |
| --- | --- | ---: |
| `/about` | Public, fa/en | 36 |
| `/admin/articles/[translationId]/edit` | Admin, en · isolated draft | 68 |
| `/admin/articles/[translationId]` | Admin, en | 135 |
| `/admin/articles/[translationId]/preview` | Admin, en · isolated draft | 105 |
| `/admin/articles/[translationId]/revisions/[revisionNumber]` | Admin, en · isolated draft | 132 |
| `/admin/articles/categories` | Admin, en | 90 |
| `/admin/articles/new` | Admin, en | 43 |
| `/admin/articles` | Admin, en | 115 |
| `/admin/audit` | Admin, en | 217 |
| `/admin/calls/[callId]/edit` | Admin, en · isolated draft | 77 |
| `/admin/calls/[callId]` | Admin, en | 164 |
| `/admin/calls/new` | Admin, en | 51 |
| `/admin/calls` | Admin, en | 122 |
| `/admin/login` | Admin, en · sign-in | 40 |
| `/admin/members` | Admin, en | 92 |
| `/admin` | Admin, en | 199 |
| `/admin/performance/[performanceRecordId]` | Admin, en | 194 |
| `/admin/performance` | Admin, en | 152 |
| `/admin/project-updates/[translationId]/edit` | Admin, en · isolated draft | 56 |
| `/admin/project-updates/[translationId]` | Admin, en | 105 |
| `/admin/project-updates/[translationId]/preview` | Admin, en · isolated draft | 74 |
| `/admin/project-updates/[translationId]/revisions/[revisionNumber]` | Admin, en · isolated draft | 126 |
| `/admin/project-updates` | Admin, en | 131 |
| `/admin/projects/[translationId]/edit` | Admin, en · isolated draft | 61 |
| `/admin/projects/[translationId]` | Admin, en | 207 |
| `/admin/projects/[translationId]/preview` | Admin, en · isolated draft | 60 |
| `/admin/projects/[translationId]/revisions/[revisionNumber]` | Admin, en · isolated draft | 124 |
| `/admin/projects/[translationId]/updates/new` | Admin, en | 42 |
| `/admin/projects/new` | Admin, en | 30 |
| `/admin/projects` | Admin, en | 136 |
| `/admin/sources/[sourceReferenceId]` | Admin, en | 198 |
| `/admin/sources` | Admin, en | 122 |
| `/admin/team/[adminId]/sessions` | Admin, en | 37 |
| `/admin/team` | Admin, en | 94 |
| `/calls/[slug]` | Public, fa/en | 204 |
| `/calls` | Legacy redirect, fa/en | 26 |
| `/contact` | Public, fa/en | 41 |
| `/market` | Public, fa/en | 197 |
| `/member/login` | Member, fa/en · sign-in | 35 |
| `/member` | Member, fa/en | 58 |
| `/` | Public, fa/en | 97 |
| `/projects/[slug]` | Public, fa/en | 87 |
| `/projects` | Public, fa/en | 158 |
| `/research/[slug]` | Public, fa/en | 90 |
| `/research` | Public, fa/en | 93 |
| `/track-record` | Public, fa/en | 31 |
| `/updates` | Public, fa/en | 133 |


## Request handlers

| Route | Exported methods |
| --- | --- |
| `/api/admin/articles/[translationId]/approve` | POST |
| `/api/admin/articles/[translationId]/archive` | POST |
| `/api/admin/articles/[translationId]/publish` | POST |
| `/api/admin/articles/[translationId]/request-changes` | POST |
| `/api/admin/articles/[translationId]/restore` | POST |
| `/api/admin/articles/[translationId]` | GET, PATCH |
| `/api/admin/articles/[translationId]/submit` | POST |
| `/api/admin/articles/[translationId]/translations` | POST |
| `/api/admin/articles/categories/[categoryId]/translations` | POST |
| `/api/admin/articles/categories` | GET, POST |
| `/api/admin/articles` | GET, POST |
| `/api/admin/audit` | GET |
| `/api/admin/calls/[callId]/approve` | POST |
| `/api/admin/calls/[callId]/archive` | POST |
| `/api/admin/calls/[callId]/events` | POST |
| `/api/admin/calls/[callId]/publish` | POST |
| `/api/admin/calls/[callId]/request-changes` | POST |
| `/api/admin/calls/[callId]` | GET, PATCH |
| `/api/admin/calls/[callId]/submit` | POST |
| `/api/admin/calls` | GET, POST |
| `/api/admin/members/[memberId]/revoke` | POST |
| `/api/admin/members/invite` | POST |
| `/api/admin/members` | GET, POST |
| `/api/admin/project-updates/[translationId]/approve` | POST |
| `/api/admin/project-updates/[translationId]/archive` | POST |
| `/api/admin/project-updates/[translationId]/publish` | POST |
| `/api/admin/project-updates/[translationId]/request-changes` | POST |
| `/api/admin/project-updates/[translationId]/restore` | POST |
| `/api/admin/project-updates/[translationId]` | GET, PATCH |
| `/api/admin/project-updates/[translationId]/submit` | POST |
| `/api/admin/project-updates` | GET, POST |
| `/api/admin/projects/[translationId]/approve` | POST |
| `/api/admin/projects/[translationId]/archive` | POST |
| `/api/admin/projects/[translationId]/publish` | POST |
| `/api/admin/projects/[translationId]/request-changes` | POST |
| `/api/admin/projects/[translationId]/restore` | POST |
| `/api/admin/projects/[translationId]` | GET, PATCH |
| `/api/admin/projects/[translationId]/submit` | POST |
| `/api/admin/projects/[translationId]/translations` | POST |
| `/api/admin/projects` | GET, POST |
| `/api/admin/sources/[sourceReferenceId]` | PATCH |
| `/api/admin/sources` | GET, POST |
| `/api/admin/team/[adminId]` | PATCH |
| `/api/admin/team/[adminId]/sessions` | GET, POST |
| `/api/admin/team` | GET, POST |
| `/api/auth/[...all]` | GET, POST |
| `/api/health/ready` | GET |
| `/api/health` | GET |
| `/api/member-auth/[...all]` | GET, POST |
| `/sitemap-index.xml` | GET |
| `/sitemaps/[group]/[id]` | GET |


## Baseline observations

- The desktop and throttled mobile profiles contain 12 and 7 cold navigations respectively. Baseline median encoded JS and CSS were 162,985 and 18,346 bytes on both profiles. Median desktop fonts were 250,812 bytes and mobile fonts were 138,844 bytes. English home fetched 362,780 font bytes. The brand was already a 10,540-byte WOFF2 subset.
- The first lab recorded CLS 0.170 for mobile Persian Opportunity detail and 0.140 for mobile English Call detail. A deliberate delayed-font run reproduced the metadata height change on the Opportunity view. Seven mobile routes are lab samples, without field INP. No production traffic, database load distribution or external delivery data was available.
- The checkout selected a moving branch, making a historical event hard to reproduce. CI now checks the event SHA. Baseline snapshots and measured fixes are tracked in the [defect ledger](PRODUCTION_READINESS_PROGRESS.md).
- Git ancestry found 11 other remote branches merged into main and 31 without verified ancestry. Preserve all branches. Squash merges and abandoned work cannot be inferred from ancestry alone.

### Merged branch candidates

- `feat/admin-content-sort-controls`
- `feat/admin-opportunity-preview`
- `feat/article-category-localization`
- `feat/locale-translation-workflows`
- `feat/opportunity-revision-restore`
- `feat/public-listing-canonical-policy`
- `feat/published-content-lastmod-sitemap`
- `feat/source-library-search-usage`
- `feat/source-metadata-audit`
- `feat/source-usage-pagination`
- `feature/project-editorial-workflow`

## Member login follow-up

During a delayed send the editable address could change before the code prompt appeared. The form now keeps the submitted address stable. Browser checks exercise delayed send, failed verification, Persian digits and resend recovery in English and Persian. Automated scans include the OTP error and authenticated account in both themes at 320 and 1440px. Provider delivery, assistive technology and human usability checks remain open.
