#!/usr/bin/env python3
"""Admin-only notification controls cannot execute from groups or blocked chats."""
from __future__ import annotations

import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace

TMP = tempfile.TemporaryDirectory(prefix="memeland-admin-command-access-")
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-ADMIN-COMMAND-ACCESS")
os.environ.setdefault("ADMIN_IDS", "990000001")
os.environ.setdefault("DB_FILE", str(Path(TMP.name) / "signals.db"))
os.environ.setdefault("NOTIFY_DB_FILE", str(Path(TMP.name) / "notify.db"))
os.environ.setdefault("SITE_DB_FILE", str(Path(TMP.name) / "site.db"))
sys.path.insert(0, str(ROOT))

from signal_bot.handlers import notifications


class FakeMessage:
    def __init__(self):
        self.replies = []

    async def reply_text(self, text, **kwargs):
        self.replies.append(text)


def check(name: str, condition: bool) -> None:
    if not condition:
        raise AssertionError(name)
    print(f"PASS: {name}")


async def main_async():
    original_admin = notifications.access.is_admin
    original_blocked = notifications.bot_policy.is_blocked
    original_set_flag = notifications.notify_repo.set_flag
    original_stats = notifications.outbox.stats
    calls = []
    try:
        notifications.access.is_admin = lambda _uid: True
        notifications.bot_policy.is_blocked = lambda _uid: False
        notifications.notify_repo.set_flag = lambda *args: calls.append(args)
        notifications.outbox.stats = lambda: (_ for _ in ()).throw(
            AssertionError("notifyctl reached outbox from an unauthorized entry")
        )

        group_message = FakeMessage()
        group_update = SimpleNamespace(
            effective_user=SimpleNamespace(id=990000001),
            effective_chat=SimpleNamespace(type="group"),
            effective_message=group_message,
            message=group_message,
        )
        await notifications.notifyctl_command(
            group_update, SimpleNamespace(args=["off"])
        )
        check("notifyctl rejects group-chat execution",
              bool(group_message.replies)
              and "گفت‌وگوی خصوصی" in group_message.replies[0])
        check("group invocation cannot change broadcast settings", not calls)

        notifications.bot_policy.is_blocked = lambda _uid: True
        blocked_message = FakeMessage()
        blocked_update = SimpleNamespace(
            effective_user=SimpleNamespace(id=990000001),
            effective_chat=SimpleNamespace(type="private"),
            effective_message=blocked_message,
            message=blocked_message,
        )
        await notifications.notifyctl_command(
            blocked_update, SimpleNamespace(args=["off"])
        )
        check("blocked private admin is denied silently",
              not blocked_message.replies and not calls)
    finally:
        notifications.access.is_admin = original_admin
        notifications.bot_policy.is_blocked = original_blocked
        notifications.notify_repo.set_flag = original_set_flag
        notifications.outbox.stats = original_stats


def main():
    try:
        asyncio.run(main_async())
    finally:
        TMP.cleanup()


if __name__ == "__main__":
    main()
