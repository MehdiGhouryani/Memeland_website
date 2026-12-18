# AI Context Map

This file is a navigation index, not a product contract or task roadmap. Start from [AGENTS.md](../AGENTS.md), then [PROJECT.md](../PROJECT.md). Load only the row that matches the task.

## Repository snapshot

- Website: Next.js App Router / React / TypeScript / Tailwind / Prisma / SQLite.
- Bot: Python Telegram application under `bot/`.
- Web tests: `tests/`.
- Bot tests: `bot/tests/`.
- CI workflow: `.github/workflows/ci.yml`; website and Bot Regression are separate jobs.

## Task → source → test map

| Task | Start with source | Follow into | Focused verification |
|---|---|---|---|
| Public Home / About / navigation | `src/app/page.tsx`, `src/app/about/page.tsx`, `src/components/site-header.tsx`, `src/components/site-footer.tsx` | `src/lib/i18n/messages.ts`, `src/lib/metadata.ts`, `src/app/globals.css`, `src/styles/` | `tests/home-responsive-contracts.test.mjs`, `tests/public-navigation-contracts.test.mjs`, `scripts/lib/homepage-visual-smoke.mjs`, `scripts/lib/mobile-navigation-smoke.mjs` |
| Public Article / Research | `src/app/research/` | `src/modules/content/public-dal.ts`, `src/modules/content/contracts.ts`, typed public messages | `tests/public-content-contracts.test.mjs`, `tests/research-article-detail-contracts.test.mjs`, `tests/research-directory-layout-contracts.test.mjs` |
| Opportunity / Update | `src/app/projects/`, `src/app/updates/` | `src/modules/content/public-dal.ts`, `src/modules/content/project-contracts.ts`, `src/modules/content/project-service.ts` | `tests/project-contract.test.mjs`, `tests/project-workflow-contracts.test.mjs`, `tests/opportunity-detail-layout-contracts.test.mjs`, `tests/updates-directory-layout-contracts.test.mjs` |
| Public / Alpha Plus Calls and Market | `src/app/market/`, `src/app/calls/` | `src/modules/calls/`, `src/modules/content/public-call-dal.ts`, `src/modules/content/call-contracts.ts`, `src/lib/member-session.ts` | `tests/call-contracts.test.mjs`, `tests/market-card-layout-contracts.test.mjs`, `tests/member-entitlements.test.mjs` |
| Admin Articles / Categories | `src/app/admin/articles/`, matching `src/app/api/admin/articles/` routes | `src/modules/content/article-service.ts`, `src/modules/content/contracts.ts`, `src/lib/admin-api.ts`, `src/lib/admin-session.ts`, `src/modules/identity/permissions.ts` | `tests/article-write-contracts.test.mjs`, authenticated browser smoke |
| Source Library / editor source picker | `src/app/admin/sources/`, `src/app/api/admin/sources/`, source-picker callers in Article, Opportunity, Update and Call editor pages | `src/modules/content/source-reference-service.ts`, `src/modules/content/article-workflow-error.ts`, `src/modules/content/contracts.ts`, `src/lib/admin-api.ts`, `src/lib/admin-session.ts`, `src/modules/identity/permissions.ts` | `tests/public-content-contracts.test.mjs`, `tests/project-workflow-contracts.test.mjs`, `tests/source-reference-contracts.test.mjs`, `tests/source-reference-picker-contracts.test.mjs`, authenticated browser smoke |
| Admin Opportunities / Updates | `src/app/admin/projects/`, `src/app/admin/project-updates/`, matching API routes | `src/modules/content/project-service.ts`, `src/modules/content/project-contracts.ts`, permissions and admin session | `tests/project-workflow-contracts.test.mjs`, `tests/content-translation-contracts.test.mjs`, authenticated browser smoke |
| Admin Calls | `src/app/admin/calls/`, `src/app/api/admin/calls/` | `src/modules/content/call-service.ts`, `src/modules/content/call-contracts.ts`, permission boundary | `tests/call-contracts.test.mjs`, authenticated browser smoke |
| Member / Alpha Plus / Admin identity | `src/app/member/`, `src/app/api/member-auth/`, `src/app/api/auth/`, `src/app/admin/members/`, `src/app/admin/team/` | `src/modules/identity/member-service.ts`, `src/modules/identity/admin-team-service.ts`, `src/lib/member-auth.ts`, `src/lib/member-session.ts`, `src/lib/admin-session.ts`, `src/modules/identity/permissions.ts` | `tests/member-entitlements.test.mjs`, `tests/admin-permissions.test.mjs`, `tests/admin-team-management-contracts.test.mjs`, `scripts/smoke-admin-auth.mjs` |
| Performance evidence inventory | `src/app/admin/performance/`; the reviewed baseline has no dedicated Performance API route group, so inspect the page's current data-loading boundary rather than assuming one exists | `src/modules/content/performance-admin-service.ts`, `src/modules/content/performance-admin-contracts.ts`, Prisma schema | `tests/performance-admin-contracts.test.mjs`, `tests/performance-admin-workspace.test.mjs`, `tests/performance-decimal-storage.test.mjs`; read the draft methodology before proposing calculations |
| Permissions / audit / CSRF | `src/lib/admin-api.ts`, `src/lib/admin-session.ts`, `src/modules/identity/permissions.ts`, relevant API route | auth options, service-level guards, audit service and DB constraints | `tests/admin-permissions.test.mjs`, `tests/admin-audit-contracts.test.mjs`, `tests/security-headers.test.mjs`, auth smoke |
| Locale / theme / message copy | `src/proxy.ts`, `src/lib/i18n/`, `src/lib/theme.ts`, `src/app/globals.css`, `src/styles/` | relevant page/components and server/client boundaries | `tests/i18n-contract.test.mjs`, `tests/theme-contracts.test.mjs`, `tests/control-theme-contracts.test.mjs`, `tests/admin-locale-contracts.test.mjs` |
| SEO / canonicals / hreflang / robots / sitemap | `src/lib/metadata.ts`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/sitemap-index.xml/route.ts`, `src/modules/content/sitemap-service.ts` | public page metadata and publication DAL | `tests/sitemap-contract.test.mjs`, `tests/sitemap-contracts.test.mjs`, `tests/open-graph-locale-contracts.test.mjs`, `tests/about-metadata-locale-contracts.test.mjs` |
| SQLite / Prisma / migration | `prisma/schema.prisma`, latest migration, `src/lib/prisma.ts`, `src/lib/database-readiness.ts` | all callers and DB triggers/indices | `tests/domain-schema.test.mjs`, `tests/database.integration.test.mjs`, `tests/sqlite-backup.test.mjs`; run validate/deploy/drift/restore on isolated DB |
| Bot handler or command | `bot/main.py`, `bot/signal_bot/handlers/registration.py`, matching `bot/signal_bot/handlers/*.py` | `bot/signal_bot/services/`, bot-owned DB repositories, callback/text routing and job registration | matching `bot/tests/test_*.py`; full Bot Regression job |
| Bot VIP memberships / admin panel | `bot/signal_bot/handlers/vip_commands.py`, `vip_admin.py`, `vip_access.py`, `vip_views.py`, `handlers/registration.py` | `services/bot_policy.py`, `services/conversation_state.py`, `services/vip_group.py`, transitional `site/vip.py`, `site/auth.py`, `site/feature_controls.py` | `bot/tests/test_vip_admin_panel.py`, `test_vip_admin_panel_actions.py`, `test_admin_permission_parity.py`, `test_navigation_state.py`; full Bot Regression |
| Bot identity / access / conversation state | `bot/signal_bot/services/access.py`, `bot/signal_bot/services/bot_policy.py`, `bot/signal_bot/services/conversation_state.py`, `bot/signal_bot/handlers/common.py`, `bot/signal_bot/handlers/text_router.py` | exact command/callback handler, current adapter calls and session refresh logic | `bot/tests/test_admin_permission_parity.py`, `test_conversation_boundary.py`, `test_signal_conversation_state.py`, role-specific tests |
| Bot notifications / outbox / delivery | `bot/signal_bot/handlers/notifications.py`, `bot/signal_bot/services/outbox.py`, `notify.py`, `notify_render.py` | `bot/signal_bot/db/notify_repo.py`, worker/job registration and retry/dedup logic | `bot/tests/test_announce.py`, `test_announce_gate.py`, `test_notify_infra.py`, `test_notify_wire.py`, `test_durable_sync.py` |
| Mini App profile | `src/components/mini-account.tsx`, `src/app/api/mini/route.ts` | `bot/signal_bot/web/mini_identity.py` | `tests/telegram-members.test.mjs`, `bot/tests/test_mini_identity.py` |
| Telegram synchronization | `src/modules/identity/telegram-sync.ts` | `bot/signal_bot/services/website_sync.py` | `tests/telegram-sync.test.mjs`, `bot/tests/test_website_sync.py` |
| Release preparation and recovery | `memeland.sh`, `ops/tmux_release.py` | `ops/telegram_setup.py`, `ops/runner.py` | `ops/test_tmux.py`, `ops/test_setup.py`, `ops/test_session.py` |
| Bot runtime HTTP surface | `bot/signal_bot/web/ipn_server.py`, `bot/signal_bot/web/runtime_routes.py` | health, root, uploads, signed Mini App verification and middleware | `bot/tests/test_runtime_surface.py`, `bot/tests/test_healthz.py` |
| Deployment / secrets / recovery | `ops/README.md`, `ops/`, `.env.example`, `src/lib/env.ts`, backup/restore scripts | actual service templates and DB path, one-instance SQLite constraint | bot/web security config, `tests/sqlite-backup.test.mjs`; manual staging checklist |

**Map discipline:** paths in this table are starting points, not permission to skip call-site inspection. If a listed test has moved, verify it from the current tree and update this map in the same coherent documentation change.

## Runtime classification and legacy boundaries

Classification is intentionally file-specific. Do not assume every file in a directory shares the same runtime status.

| Path | Status | Meaning / safe handling |
|---|---|---|
| `src/app/**`, `src/modules/**`, `src/components/**`, `src/lib/**` | ACTIVE (subject to each module's own imports) | Main website implementation. Routes should delegate to services/DAL. |
| `bot/main.py`, `bot/signal_bot/handlers/**`, `bot/signal_bot/services/**`, `bot/signal_bot/jobs/**` | ACTIVE with transitional dependencies | Current Telegram runtime; verify handler/job registration before changing a file. |
| `bot/signal_bot/site/routes.py` | TEST_ONLY | Legacy API adapter regression harness. Its own docstring says it is never called by bot runtime; `test_runtime_surface.py` asserts legacy routes are not imported/exposed. |
| `bot/signal_bot/web/runtime_routes.py` | ACTIVE, narrow surface | Current internal bot HTTP surface: health/root/upload routes and optional signed identity verification. Do not add legacy CMS/auth/product endpoints here. |
| `bot/signal_bot/site/auth.py`, `vip.py`, `feature_controls.py` | TRANSITIONAL | Still called by some active handlers, e.g. VIP access/admin. Do not delete until website API ports and callers are migrated. |
| Other `bot/signal_bot/site/**` modules | LEGACY/TRANSITIONAL — verify individually | Some are exercised by isolated adapter tests or still imported. Trace call graph before editing/deleting. |
| `bot/tests/**` | TEST_ONLY | Regression suite; tests may intentionally instantiate isolated legacy adapters not exposed in production. |
| `scripts/smoke-admin-auth.mjs` | ACTIVE test orchestrator | Large browser-smoke driver; it imports focused checks from `scripts/lib/`. Do not split solely due to size; preserve exact E2E sequencing. |

## Large-file guidance

Large files are navigation risks, not automatic defects. These are known candidates for future task-scoped decomposition:

- `src/modules/content/article-service.ts`: Article workflow plus SourceReference/usage functions. Split only around proven ownership boundaries; trace callers and transaction/audit semantics.
- `src/modules/content/project-service.ts`: Opportunity and Project Update workflows. Separate only if API/contracts/tests can remain explicit.
- `bot/signal_bot/site/routes.py`: a large legacy adapter test harness, not active production routing; do not expand as the new API.
- `src/lib/i18n/admin-messages.ts`: typed admin message catalogue and fallback translation; avoid fragmentation without measured benefit.
- `scripts/smoke-admin-auth.mjs`: E2E orchestrator; preserve its shared DB fixtures and execution order when extracting smaller test suites.

No file should be split or deleted based on byte count alone.
