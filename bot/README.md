# Telegram bot

Start with [HANDOFF.md](../HANDOFF.md) for the current objective, phase order and resume instructions. [PROJECT.md](../PROJECT.md) is the detailed product and architecture contract.

## Layout

- `main.py`: bootstrap and polling lifecycle.
- `signal_bot/handlers/`: Telegram entrypoints and routing. Admin domains are split into `admin_features.py`, `admin_signals.py`, `admin_broadcast.py` and `admin_members.py`; VIP view rendering is isolated in `vip_views.py`.
- `signal_bot/services/`: access policy, notification delivery, media, signal parsing and transitional sync.
- `signal_bot/jobs/`: worker registration and scheduled tasks.
- `signal_bot/db/`: local storage; legacy product tables are transitional.
- `signal_bot/site/`: legacy adapter awaiting replacement, NOT the new website.
- `signal_bot/web/`: internal HTTP readiness and transitional media.
- `tests/`, `tools/`: regression checks and maintenance.

## Local verification (no live bot)

From the repository root:

```sh
cd bot
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m compileall -q main.py signal_bot tests tools
for file in tests/test_*.py; do python "$file" || exit 1; done
```

Shared CI runs the bot and website independently; latest exact-head run [49783148485](https://github.com/MehdiGhouryani/Memeland_website/actions/runs/49783148485) is green. Do not use production credentials or start duplicate polling. Docker Compose is deferred until the rewrite is accepted. The former standalone deployment scripts and layout-specific test are not part of this repository.

Source provenance: [MEMELAND @ 92b1138](https://github.com/MehdiGhouryani/MEMELAND/commit/92b11382e2035b3e2e185fcc29b76d7828f24114). [Source CI](https://github.com/MehdiGhouryani/MEMELAND/actions/runs/49687431304) passed before import. No production data, credentials or old frontend imported. Production remains HOLD.
