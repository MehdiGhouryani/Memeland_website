#!/usr/bin/env python3
"""Direct VIP command handlers must fail closed outside private, unblocked chats."""
from __future__ import annotations

import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

TMP = tempfile.TemporaryDirectory(prefix="memeland-vip-command-access-")
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-VIP-COMMAND-ACCESS")
os.environ.setdefault("ADMIN_IDS", "990000001")
os.environ.setdefault("DB_FILE", str(Path(TMP.name) / "signals.db"))
os.environ.setdefault("SITE_DB_FILE", str(Path(TMP.name) / "site.db"))
sys.path.insert(0, str(ROOT))

from signal_bot.handlers import vip_access, vip_commands
from signal_bot.services import conversation_state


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
    original_blocked = vip_access.bot_policy.is_blocked
    from signal_bot.site import feature_controls
    original_enabled = feature_controls.is_enabled
    try:
        vip_access.bot_policy.is_blocked = lambda _uid: False

        # CommandHandler is registered without a ChatType.PRIVATE filter;
        # each command must enforce the private boundary itself.
        cases = (
            (vip_commands.vip_grant, ["960000001", "30"]),
            (vip_commands.vip_extend, ["960000001", "30"]),
            (vip_commands.vip_revoke, ["960000001"]),
            (vip_commands.vip_list, []),
            (vip_commands.vip_invite, ["960000001"]),
        )
        for handler, args in cases:
            message = FakeMessage()
            update = SimpleNamespace(
                effective_user=SimpleNamespace(id=990000001),
                effective_chat=SimpleNamespace(type="group"),
                effective_message=message,
                message=message,
            )
            context = SimpleNamespace(args=args, bot=SimpleNamespace())
            await handler(update, context)
            check(
                f"{handler.__name__} rejects group-chat invocation",
                bool(message.replies)
                and "گفت‌وگوی خصوصی" in message.replies[0],
            )

        # Blocked users cannot use the direct command path even when their
        # identity still exists in the administrator store.
        vip_access.bot_policy.is_blocked = lambda _uid: True
        blocked_message = FakeMessage()
        blocked_update = SimpleNamespace(
            effective_user=SimpleNamespace(id=990000002),
            effective_chat=SimpleNamespace(type="private"),
            effective_message=blocked_message,
            message=blocked_message,
        )
        allowed = await vip_access._require_vip_feature(blocked_update)
        check("blocked private user is denied without exposing VIP state",
              allowed is False and not blocked_message.replies)

        # A private, unblocked caller remains subject to the VIP kill switch.
        vip_access.bot_policy.is_blocked = lambda _uid: False
        feature_controls.is_enabled = lambda key: False
        disabled_message = FakeMessage()
        disabled_update = SimpleNamespace(
            effective_user=SimpleNamespace(id=990000001),
            effective_chat=SimpleNamespace(type="private"),
            effective_message=disabled_message,
            message=disabled_message,
        )
        allowed = await vip_access._require_vip_feature(disabled_update)
        check("VIP feature kill switch blocks private direct commands",
              allowed is False and bool(disabled_message.replies)
              and "غیرفعال" in disabled_message.replies[0])

        feature_controls.is_enabled = lambda key: key == "bot.admin.vip"
        enabled_message = FakeMessage()
        enabled_update = SimpleNamespace(
            effective_user=SimpleNamespace(id=990000001),
            effective_chat=SimpleNamespace(type="private"),
            effective_message=enabled_message,
            message=enabled_message,
        )
        allowed = await vip_access._require_vip_feature(enabled_update)
        check("private, unblocked caller passes only when VIP is enabled",
              allowed is True)
        state = {}
        context = SimpleNamespace(args=[], chat_data=state)
        with patch.object(vip_access.bot_policy, "can_manage_membership", return_value=True) as permitted, \
                patch.object(vip_commands.vip, "list_active", return_value=[]) as listing:
            for handler, _ in cases:
                for step in vip_access.bot_policy.MEMBERSHIP_STEPS:
                    conversation_state.start(state, step, vip_target_id=123, vip_page=2)
                    # Even a usage response replaces the previous form.
                    await handler(enabled_update, context)
                    check(f"{handler.__name__} closes {step}", state == {"vip_page": 2})

            conversation_state.start(state, "fast_coin", step_key="signal_step")
            before = state.copy()
            await vip_commands.vip_list(enabled_update, context)
            check("signal conversation survives VIP listing", state == before)

            conversation_state.start(state, "vip_extend_input", vip_target_id=123)
            before = state.copy()
            listing.reset_mock()
            permitted.return_value = False
            await vip_commands.vip_list(enabled_update, context)
            listing.assert_not_called()
            check("denied command leaves state untouched", state == before)
    finally:
        vip_access.bot_policy.is_blocked = original_blocked
        feature_controls.is_enabled = original_enabled


def main():
    try:
        asyncio.run(main_async())
    finally:
        TMP.cleanup()


if __name__ == "__main__":
    main()
