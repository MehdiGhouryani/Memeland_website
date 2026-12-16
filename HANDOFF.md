# MemeLand Bot — Current Handoff

This file is the bot-specific checkpoint. [PROJECT.md](PROJECT.md) owns product/engineering invariants and release status. [AGENTS.md](AGENTS.md) is the AI entrypoint; [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md) is the task-to-source/test index.

## Latest verified baseline

- Branch: `main`.
- Last fully green exact-head CI before the current bot-hardening changes: [commit `3c76c92`](https://github.com/MehdiGhouryani/Memeland_website/commit/3c76c92d7e6efdda7b12516cfca03bffd7544f2a), [CI run 49855935429](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49855935429).
- That exact-head run passed both Website Verify and Bot Regression, including DB/migration/drift/restore, typecheck, lint, web tests, production build, browser smoke and accessibility jobs.
- Bot Regression discovers every `bot/tests/test_*.py` file and runs each in a separate process.
- P2.3 access foundation exists. P2.4 handler/menu decomposition is **still in progress** and must not be called accepted until remaining handler/runtime boundaries and exact-head CI are reviewed.
- Re-fetch HEAD and CI before relying on these baseline identifiers; the current code changes need their own exact-head CI result.

## Runtime registration and ownership

- Runtime bootstrap: `bot/main.py`.
- Handler registration: `bot/signal_bot/handlers/registration.py`; `handlers/__init__.py` is intentionally empty and is not the registration entrypoint.
- Admin callback routing: `handlers/admin.py` → `handlers/common.py` guard → focused handlers.
- Text steps: `handlers/text_router.py` → central `services/bot_policy.py` → per-step handler.
- VIP commands: `handlers/vip_commands.py`; VIP panel/text workflows: `handlers/vip_admin.py`; presentation: `handlers/vip_views.py`; shared access: `handlers/vip_access.py`.
- `handlers/vip.py` remains a compatibility facade for existing imports/tests. Keep it until every compatibility caller is proven migrated.
- Current Telegram HTTP runtime is `bot/signal_bot/web/runtime_routes.py`; legacy `site/routes.py` is TEST_ONLY. See [bot/site boundary](bot/signal_bot/site/README.md).

## P2.4 current findings and hardening

- Central access policy: `services/bot_policy.py` owns owner-only steps, membership-admin access, private-chat and blocked-user gates.
- VIP panel callbacks must clear an unfinished VIP text workflow before processing a different panel action. A subsequent free-text message must never be consumed by an earlier grant/extend/search form.
- Admin identity resolution must be consistent between VIP callbacks and text-step routing. Explicit ENV superadmins may remain available during a staff-store outage; DB-backed staff must fail closed.
- Keep callback IDs, status filters, page numbers and target IDs validated at Telegram's callback trust boundary.
- Direct VIP commands must continue to honor the `bot.admin.vip` feature gate and shared admin allowlist.
- Keep the compatibility facade and transitional site adapters until callers and API ports are migrated; do not bulk-delete `bot/signal_bot/site`.

## Current runtime boundaries

- **ACTIVE** — `tests/test_registered_workflows.py` exercises registered Telegram callback ordering, fallback, admin navigation, button-only steps and broadcast controls offline. Menu or section navigation closes pending input. Broadcast confirmation rechecks availability while cancellation remains available.
- **TRANSITIONAL** — `tests/test_site_adapter_boundary.py` inventories direct absolute imports outside the site package. Keep the compatibility exports in `handlers/vip.py` separate from runtime callers. The inventory does not detect dynamic imports.
- **TRANSITIONAL** — `site.auth` supplies staff checks, identity labels, session operations, admin recipients and staff mirroring. Check `test_admin_permission_parity.py`, `test_sync_staff.py` and `test_operations_access.py`.
- **TRANSITIONAL** — `site.vip` supplies membership operations, views, expiry and group delivery state. Check `test_vip_admin_panel_actions.py`, `test_vip_command_access.py`, `test_vip_lifecycle.py` and `test_vip_expiry_notifications.py`.
- **TRANSITIONAL** — `site.feature_controls` supplies keyboard visibility and command, callback and text gates. Check `test_feature_controls_bot.py` and `test_registered_workflows.py`.
- **ACTIVE, legacy scope only** — `/sync_all` and the durable worker reconcile bot and legacy site SQLite records. Closed unlinked signals enqueue creation and missing results in one source transaction. `test_durable_sync.py` covers both directions. Passing this suite provides no evidence of delivery to Next.js.

### Signal review and delivery

- Only a pending signal can receive a review decision. The winning approval writes its create event in the same transaction. Both approval paths use `handlers/signal_delivery.py` and report missing images separately.
- Result buttons carry a revision derived from the current signal and result event. Old unversioned selections must be reopened. `setresult` handles first results, `fixresult` uses the correction feature and `selfresult` requires ownership. The database transaction rechecks revision, status and any required ownership.
- `handlers/result_actions.py` verifies the specific event after delivery. A superseded event must not trigger an obsolete owner notification. Reopening from the legacy site clears the bot close time without emitting a return event.
- Run `tests/test_signal_review_delivery.py` for concurrent decisions, interrupted writes, stale selections, photo feedback and recovery with temporary stores. Telegram sends are mocked.

### VIP period consistency

- The panel renders account and period IDs together for extension, invitation and revocation. Reopen older menus. Extension checks the selected period inside the same SQLite transaction as renewal. A corresponding private Telegram message receipt in `vip_events` prevents reapplying a delivered grant, extension or revoke request. A new message is a new request.
- Telegram group work is serialized per user within one bot process. The worker rechecks queued removals and notifications against the current period. The recorded second step of group removal is retried in the same configured group even if a newer period exists. Telegram calls and SQLite writes cannot commit atomically.
- Run `tests/test_vip_period_consistency.py` with the VIP lifecycle, panel, access and expiry suites. These exercise temporary legacy storage with Telegram test doubles. They do not verify Next.js entitlements or a live group.

## Public research feed

GET /research/feed.json?lang=fa (or en) exposes up to five published summaries through the research page's own reader, including its locale fallback. No user data, writes, credentials or subscription decisions. The endpoint is public once deployed. Keep MEMELAND_RESEARCH_ORIGIN unset until release review. For staging use the exact canonical HTTPS origin of APP_URL without a path. Test /research and /research en in private chat after publication, edit and unpublication. Each request fetches anew. Existing Telegram messages are not edited. A failed request never falls back to stored content.

Run `node --test tests/research-feed.test.mjs` and `python3 bot/tests/test_research_feed.py` from repository root. Both use tests/fixtures/research-feed.json. This public reader does not advance the privileged integration gate.

## Public market and member navigation

GET /market/feed.json?lang=fa (or en) exposes five public calls at most via getPublishedCallSummaries. No private reader, account lookup or audience parameter. Telegram /market fetches on demand. The language changes navigation and UI, preserving authored call titles. No automatic delivery or editing old Telegram messages.

Leave MEMELAND_WEBSITE_ORIGIN unset pending release review. In staging set it to the canonical HTTPS origin of APP_URL to enable /market, /account, website profile navigation and /research. It takes precedence over MEMELAND_RESEARCH_ORIGIN. The latter alone only enables research. Both new commands accept fa or en in private chat. Profile in website mode skips the legacy membership display. /member and /market?channel=ALPHA_PLUS use the browser's own website login and entitlement checks. Links include no Telegram identity. This does not associate accounts or authorize Telegram group access.

Run the shared Node feed tests above and python3 bot/tests/test_market_feed.py. Before release verify both locales, anonymous login, ordinary and active members, revocation, and public call withdrawal on staging.

## Immediate next work

1. Verify Website Verify and Bot Regression on the current main SHA. Resolve any failures and review outstanding handler, state and permission findings before accepting P2.4.
2. After acceptance, start P2.5 with reviewed, versioned website API ports. Define authority, bounded schemas, authentication, idempotency, timeout and failure semantics and negative tests before enabling traffic.
3. Migrate each caller with contract tests, then shrink the transitional inventory. Keep production integration disabled pending release review.

No Compose/deployment, production credentials, BotFather URL, DNS, live polling or real notification sends in this phase.

## Safety invariants

- Website owns canonical identity, staff roles, Member/Alpha Plus entitlement and product records. Bot owns Telegram delivery and notification preferences.
- Never treat Telegram chat membership, raw client IDs or `initDataUnsafe` as proof of identity or entitlement.
- No direct website SQLite access, shared credentials, duplicated CMS/auth/product authority, real sends in CI, or simultaneous polling with a production token.
- Do not start production deployment until P2.4/P2.5 gates and human release acceptance are completed.
