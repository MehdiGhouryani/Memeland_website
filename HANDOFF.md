# MemeLand Bot — Current Handoff

This file is the bot-specific checkpoint. [PROJECT.md](PROJECT.md) owns product/engineering invariants and release status. [AGENTS.md](AGENTS.md) is the AI entrypoint; [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md) is the task-to-source/test index.

## Latest verified baseline

- Branch: `main`.
- Last fully green exact-head CI before the current bot-hardening changes: [commit `3c76c92`](https://github.com/MehdiGhouryani/Memeland_website/commit/3c76c92d7e6efdda7b12516cfca03bffd7544f2a), [CI run 49855935429](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49855935429).
- That exact-head run passed both Website Verify and Bot Regression, including DB/migration/drift/restore, typecheck, lint, web tests, production build, browser smoke and accessibility jobs.
- Bot regression suite: 47 Python test files at this checkpoint.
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

## Immediate next work

1. Complete the callback/state/access regression pass for VIP and confirm exact-head Bot Regression.
2. Audit `registration.py`, `admin.py`, `common.py`, `text_router.py` and the remaining feature/member/signal handlers as one registered runtime graph; verify specific-before-fallback callback ordering and fail-closed routing.
3. Verify each remaining `site.auth`, `site.vip` and `site.feature_controls` use by live callers. Record each as ACTIVE or TRANSITIONAL with tests; do not delete based on folder names.
4. Close P2.4 only after no unresolved handler duplication, permission mismatch, stale-state path or untested sensitive callback remains and exact-head CI is green.
5. Only then begin P2.5: narrow, authenticated, versioned website API ports with bounded schemas, idempotency, timeouts, failure handling and negative tests.

No Compose/deployment, production credentials, BotFather URL, DNS, live polling or real notification sends in this phase.

## Safety invariants

- Website owns canonical identity, staff roles, Member/Alpha Plus entitlement and product records. Bot owns Telegram delivery and notification preferences.
- Never treat Telegram chat membership, raw client IDs or `initDataUnsafe` as proof of identity or entitlement.
- No direct website SQLite access, shared credentials, duplicated CMS/auth/product authority, real sends in CI, or simultaneous polling with a production token.
- Do not start production deployment until P2.4/P2.5 gates and human release acceptance are completed.
