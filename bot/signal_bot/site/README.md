# `signal_bot.site` — transitional / legacy boundary

This package is **not the current website backend** and is not a single homogeneous dead-code folder.

## Verified runtime boundary

- `bot/signal_bot/web/runtime_routes.py` is the narrow active bot HTTP surface. `bot/signal_bot/web/ipn_server.py` registers it.
- `routes.py` is **TEST_ONLY**: its own module docstring describes a legacy adapter regression harness; it is not registered by the bot runtime. `bot/tests/test_runtime_surface.py` asserts that legacy routes are not imported or exposed.
- `auth.py`, `vip.py` and `feature_controls.py` are **TRANSITIONAL**: current handler paths still call them (including VIP access/admin and feature gating). They cannot be removed until the corresponding website API ports and all callers/tests are migrated.
- Other files in this package must be classified individually by current imports, runtime registration and tests. Directory membership alone does not establish whether code is active, transitional or unused.

## Rules for AI agents

1. Do not add new public web-app, CMS, auth, Member, staff, VIP or Call product endpoints here.
2. Do not use this package as the canonical website data store or connect it to the website SQLite database.
3. Do not delete the package or bulk-remove files. Trace imports, test harnesses, callback flows and migration dependencies first.
4. Replace transitional calls only through a documented, authenticated, versioned, fail-closed website interface with idempotency and negative tests.
5. Keep `routes.py` isolated to regression tests; never register it in the current bot runtime.
