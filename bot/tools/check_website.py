#!/usr/bin/env python3
"""Check website connectivity without starting Telegram or loading bot databases."""
import asyncio
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from signal_bot.services import website_status


def main():
    configured = os.environ.get("MEMELAND_ENV_FILE", "").strip()
    load_dotenv(Path(configured).expanduser() if configured else ROOT / ".env", override=False)
    ok, report = asyncio.run(website_status.check())
    print(report)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
