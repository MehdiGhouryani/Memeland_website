#!/usr/bin/env python3
"""Regression tests for admin member actions, IDs and text routing."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

TMP = tempfile.TemporaryDirectory(prefix="memeland-admin-members-")
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-ADMIN-MEMBERS")
os.environ["ADMIN_IDS"] = "980000001"
os.environ["DB_FILE"] = str(Path(TMP.name) / "bot.db")
os.environ["SITE_DB_FILE"] = str(Path(TMP.name) / "site.db")
sys.path.insert(0, str(ROOT))

from signal_bot.handlers import admin_members, admin as admin_handlers, text_router


class FakeQuery:
    def __init__(self, data):
        self.data = data
        self.answers = []
        self.edits = []
        self.edit_message_text = AsyncMock()

    async def answer(self, *args, **kwargs):
        self.answers.append((args, kwargs))

    async def edit(self, text, **kwargs):
        self.edits.append((text, kwargs))


def check(name, condition):
    if not condition:
        raise AssertionError(name)
    print(f"PASS: {name}")


async def main_async():
    check("positive ASCII user IDs parse", admin_members.parse_target_id("42") == 42)
    check("zero and negative IDs are rejected",
          admin_members.parse_target_id("0") is None
          and admin_members.parse_target_id("-1") is None)
    check("non-ASCII and overflowing IDs are rejected",
          admin_members.parse_target_id("۴۲") is None
          and admin_members.parse_target_id(str(2**63)) is None)

    q = FakeQuery("block_bad")
    with patch.object(admin_members.users_repo, "set_blocked") as set_blocked:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("malformed block callback is rejected before persistence",
              handled and not set_blocked.called and bool(q.answers))

    q = FakeQuery("block_980000001")
    with patch.object(admin_members.users_repo, "set_blocked") as set_blocked:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("admin cannot block their own account",
              handled and not set_blocked.called and bool(q.answers))

    q = FakeQuery("vip_add_980000001")
    with patch.object(admin_members.staff_repo, "add_vip_helper") as add_helper:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("admin cannot grant themselves VIP Helper",
              handled and not add_helper.called and bool(q.answers))

    q = FakeQuery("block_42")
    with patch.object(admin_members.users_repo, "set_blocked") as set_blocked:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("admin can block another user",
              handled and set_blocked.call_args.args == (42, True))

    q = FakeQuery("vip_add_42")
    with patch.object(admin_members.staff_repo, "add_vip_helper") as add_helper, \
         patch.object(admin_members.site_auth, "sync_staff_row_from_bot") as sync_staff, \
         patch.object(admin_members, "safe_send_message", AsyncMock()) as send_message:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}, bot=SimpleNamespace()), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("admin can grant VIP Helper to another user",
              handled and add_helper.called and sync_staff.called and send_message.called)

    q = FakeQuery("vip_remove_42")
    with patch.object(admin_members.staff_repo, "remove_vip_helper") as remove_helper, \
         patch.object(admin_members.site_auth, "unsync_staff_row_from_bot") as unsync_staff:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            True, q.data,
        )
        check("admin can revoke VIP Helper from another user",
              handled and remove_helper.called and unsync_staff.called)

    q = FakeQuery("block_42")
    with patch.object(admin_members.users_repo, "set_blocked") as set_blocked:
        handled = await admin_members.handle_callback(
            q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
            False, q.data,
        )
        check("non-admin cannot execute member actions",
              handled and not set_blocked.called and not q.answers)

    q = FakeQuery("unknown_action")
    handled = await admin_members.handle_callback(
        q, SimpleNamespace(chat_data={}), SimpleNamespace(id=980000001),
        False, q.data,
    )
    check("unrelated callbacks remain with the parent router", not handled)

    check("find-user text step is routed to the member domain",
          text_router.STEP_HANDLERS["find_user"] is admin_members.handle_step_find_user)

    q = FakeQuery("adm_users")
    update = SimpleNamespace(
        callback_query=q,
        effective_chat=SimpleNamespace(type="private"),
    )
    with patch.object(admin_handlers, "guard_callback", AsyncMock(
        return_value=(q, SimpleNamespace(id=980000001), True, False)
    )), patch.object(admin_handlers.admin_features, "handle_callback", AsyncMock(return_value=False)), \
         patch.object(admin_handlers.admin_signals, "handle_callback", AsyncMock(return_value=False)), \
         patch.object(admin_handlers.admin_broadcast, "handle_callback", AsyncMock(return_value=False)), \
         patch.object(admin_handlers.admin_members, "handle_callback", AsyncMock(return_value=True)) as route:
        await admin_handlers.admin_callback(update, SimpleNamespace(chat_data={}))
        check("admin router delegates member callbacks to the member domain",
              route.await_count == 1 and route.await_args.args[-1] == "adm_users")


def main():
    try:
        asyncio.run(main_async())
    finally:
        TMP.cleanup()


if __name__ == "__main__":
    main()
