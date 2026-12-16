# MemeLand Bot — Current Handoff

This file is a bot-specific checkpoint only. [PROJECT.md](PROJECT.md) owns the product/engineering contract and release status. [AGENTS.md](AGENTS.md) is the AI entrypoint; [docs/AI_CONTEXT_MAP.md](docs/AI_CONTEXT_MAP.md) routes tasks to source and tests. Do not read the whole repository for a bot-only task.

## Current verified baseline

- Branch: `main`.
- Latest inspected bot commit: `fcd51272486b311a83013156949764021193aa4c` — `refactor(bot): split VIP commands and admin workflows`.
- Exact-head CI: [run 49837634121](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49837634121) succeeded for both website verify and Bot Regression.
- Bot regression suite: 47 test files at the inspected baseline.
- P2.3 access foundation is implemented: central entry policy, private-only sensitive steps, state clearing on denial and owner-only operations.
- P2.4 is **in progress**, not accepted.

## P2.4 current structure

- Handler registration: `bot/signal_bot/handlers/__init__.py`.
- Admin routing and feature/member/signal workflows: `admin.py`, `admin_features.py`, `admin_members.py`, `admin_signals.py`, `admin_broadcast.py`.
- Signal flow: `signal_parser.py` / service parser, `signal_submission.py`, `signals.py`.
- VIP flow: `vip_access.py`, `vip_commands.py`, `vip_admin.py`, `vip_views.py`; `vip.py` remains a compatibility facade.
- Conversation routing: `text_router.py`, `common.py`, `services/conversation_state.py`.

## Immediate next task

1. Inspect the latest `vip_admin.py` and `vip.py` imports/callers after the command/panel split; remove only demonstrably duplicate or obsolete code.
2. Audit VIP callback parsing, feature gates, admin identity fallback and conversation-state lifecycle. Confirm denial clears sensitive pending input and that callback IDs/state are validated at the trust boundary.
3. Keep the compatibility facade until all callers are migrated. Do not delete the `bot/signal_bot/site` directory as a unit.
4. Add focused negative and regression cases to the relevant `bot/tests/test_vip_*.py`, access and conversation-state suites.
5. Run all Bot Regression tests and inspect the exact-head GitHub CI before closing P2.4.

After P2.4 acceptance, P2.5 replaces transitional local product adapters with small fail-closed website API ports. Do not start Compose/deployment before the bot and API boundaries are accepted. No production credentials, live polling, BotFather URL, DNS or deployment changes in this phase.

## Safety

- Website is intended to own canonical identity, roles, Alpha Plus entitlement and product records; bot owns Telegram delivery/preferences.
- Never use Telegram chat membership or a raw client ID as proof of identity or entitlement.
- No direct website SQLite access, shared credentials, duplicated CMS/auth/product authority, real notification sends in CI, or simultaneous polling with a production token.
- Preserve the website's current behavior and approved UX while preparing the integration.
