# Telegram bot

This folder contains the Telegram bot runtime within the MemeLand monorepo.

## AI/developer entrypoints

- Start at [repository AGENTS.md](../AGENTS.md), then use [AI Context Map](../docs/AI_CONTEXT_MAP.md) for the exact handler/service/test chain.
- [PROJECT.md](../PROJECT.md) contains the shared product, security and architecture invariants.
- [HANDOFF.md](../HANDOFF.md) contains only the current bot phase and immediate next task.
- [Unified integration plan](../docs/UNIFIED_INTEGRATION_PLAN.md) is a planning reference; it is not permission to bypass the current P2 phase gates.

## Layout

- `main.py`: bootstrap and polling lifecycle.
- `signal_bot/handlers/`: Telegram command, callback and text entrypoints.
- `signal_bot/services/`: access policy, conversation state, notifications, delivery, parsing, media and transitional adapters.
- `signal_bot/jobs/`: worker and scheduled-task registration.
- `signal_bot/db/`: bot-owned delivery/runtime persistence and transitional repositories.
- `signal_bot/site/`: mixed transitional/legacy website adapters; see its local README before editing.
- `signal_bot/web/`: small active internal HTTP surface (health, root retirement response and local uploads).
- `tests/`, `tools/`: bot regression and maintenance tools.

## Local verification (no live bot)

From repository root:

```sh
cd bot
python -m pip install -r requirements.txt
python -m compileall -q main.py signal_bot tests tools
for file in tests/test_*.py; do python "$file" || exit 1; done
```

Do not use production credentials, start duplicate polling or send real notifications in tests. CI's **Bot Regression** job is the acceptance gate; refresh its exact-head result rather than relying on a copied run ID.
