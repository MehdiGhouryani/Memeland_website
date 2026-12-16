#!/usr/bin/env python3
"""Deterministic tests for signal text and command argument parsing."""
from pathlib import Path
import os
import sys
import tempfile

TMP = tempfile.TemporaryDirectory(prefix="memeland-signal-parser-")
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-SIGNAL-PARSER")
os.environ["DB_FILE"] = str(Path(TMP.name) / "bot.db")
os.environ["SITE_DB_FILE"] = str(Path(TMP.name) / "site.db")
sys.path.insert(0, str(ROOT))

from signal_bot.config.settings import DEFAULT_CHANNEL, DEFAULT_RISK_LEVEL
from signal_bot.services.signal_parser import (
    detect_direction, extract_channel, extract_risk, parse_signal_text,
)


def check(name, condition):
    if not condition:
        raise AssertionError(name)
    print(f"PASS: {name}")


def main():
    try:
        check("LONG and Persian buy aliases",
              detect_direction("LONG setup") == "LONG"
              and detect_direction("محدوده خرید") == "LONG")
        check("SHORT and Persian sell aliases",
              detect_direction("short setup") == "SHORT"
              and detect_direction("محدوده فروش") == "SHORT")
        check("unknown direction remains unset", detect_direction("neutral") is None)

        channel, rest = extract_channel(["dex", "entry", "now"])
        check("channel extraction preserves remaining tokens",
              channel == "dex" and rest == ["entry", "now"])
        channel, rest = extract_channel(["entry", "now"])
        check("missing channel uses configured default",
              channel == DEFAULT_CHANNEL and rest == ["entry", "now"])

        risk, rest = extract_risk(["highrisk", "setup"])
        check("risk aliases normalize", risk == "high" and rest == ["setup"])
        risk, rest = extract_risk(["کم‌ریسک", "setup"])
        check("Persian risk aliases normalize", risk == "low" and rest == ["setup"])
        risk, rest = extract_risk(["setup"])
        check("missing risk uses configured default",
              risk == DEFAULT_RISK_LEVEL and rest == ["setup"])

        check("coin and direction parse from signal text",
              parse_signal_text("$pepe long") == ("PEPE", "LONG"))
        check("Persian direction works with a valid coin",
              parse_signal_text("SOL خرید") == ("SOL", "LONG"))
        check("non-ASCII first token is not guessed as a coin",
              parse_signal_text("توکن short") == ("", "SHORT"))
        check("invalid coin token does not block direction parsing",
              parse_signal_text("12345 short") == ("", "SHORT"))
        check("empty input yields empty optional fields",
              parse_signal_text("") == ("", None))
    finally:
        TMP.cleanup()


if __name__ == "__main__":
    main()
