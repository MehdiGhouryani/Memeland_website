# Telegram bot

Imported from [MEMELAND @ 92b1138](https://github.com/MehdiGhouryani/MEMELAND/commit/92b11382e2035b3e2e185fcc29b76d7828f24114); source [CI](https://github.com/MehdiGhouryani/MEMELAND/actions/runs/49687431304) passed before import.

## Local verification

From the monorepo root:

```sh
cd bot
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m compileall -q main.py signal_bot tests tools
for file in tests/test_*.py; do python "$file" || exit 1; done
```

The shared GitHub workflow runs the full retained suite independently of website tests. Do not use production credentials or run a second Telegram polling instance. The old standalone deploy scripts and their layout-specific test were deliberately not imported; P2 supplies Compose.

## Boundary

- Bot: Telegram handlers, notification preferences/outbox, support, media, diagnostics.
- Website: canonical users, roles, entitlements, research and Calls (target ownership).
- Temporary: local product adapters under `signal_bot/site/` and legacy reconciliation; replace with scoped APIs during the integration phases. Runtime HTTP exposes only readiness, retirement response and transitional media.
- No payment, reward, token-price engine, legacy frontend, production records or secrets imported.

This is an integration baseline, not release-ready. Follow [PROJECT.md](../PROJECT.md) for phase gates. No separate implementation roadmap.
