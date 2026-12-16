#!/usr/bin/env python3
"""Focused regression tests for admin signal callback routing and parsing."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

TMP = tempfile.TemporaryDirectory(prefix="memeland-admin-signals-")
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-ADMIN-SIGNALS")
os.environ["ADMIN_IDS"] = "990001"
os.environ["DB_FILE"] = str(Path(TMP.name) / "bot.db")
os.environ["SITE_DB_FILE"] = str(Path(TMP.name) / "site.db")
sys.path.insert(0, str(ROOT))

from signal_bot.handlers import admin_signals, admin as admin_handlers
from signal_bot.handlers import text_router


class FakeQuery:
    def __init__(self, data):
        self.data = data
        self.message = SimpleNamespace(chat_id=990001)
        self.answers = []
        self.edit_message_text = AsyncMock()

    async def answer(self, *args, **kwargs):
        self.answers.append((args, kwargs))


def check(name, condition):
    if not condition:
        raise AssertionError(name)
    print(f"PASS: {name}")


async def main_async():
    check("positive ASCII signal IDs parse", admin_signals.parse_signal_id("42") == 42)
    check("zero is rejected", admin_signals.parse_signal_id("0") is None)
    check("negative IDs are rejected", admin_signals.parse_signal_id("-1") is None)
    check("non-ASCII IDs are rejected", admin_signals.parse_signal_id("۴۲") is None)
    check("SQLite integer overflow is rejected",
          admin_signals.parse_signal_id(str(2**63)) is None)

    context = SimpleNamespace(chat_data={})
    member = SimpleNamespace(id=990002)
    q = FakeQuery("approve_not-a-number")
    with patch.object(admin_signals.signals_repo, "get_signal_owner") as get_owner:
        handled = await admin_signals.handle_callback(q, context, member, False, True, q.data)
        check("malformed approval callback is handled safely",
              handled and not get_owner.called and q.edit_message_text.await_count == 1 and not q.answers)

    q = FakeQuery("reject_1_extra")
    with patch.object(admin_signals.signals_repo, "set_signal_status") as set_status:
        handled = await admin_signals.handle_callback(q, context, member, False, True, q.data)
        check("reject callback cannot smuggle an extra identifier",
              handled and not set_status.called and q.edit_message_text.await_count == 1 and not q.answers)

    q = FakeQuery("setresult_bad_win_2x")
    with patch.object(admin_signals.results, "apply_result") as apply_result:
        handled = await admin_signals.handle_callback(q, context, member, True, False, q.data)
        check("malformed result callback never reaches result service",
              handled and not apply_result.called and q.edit_message_text.await_count == 1 and not q.answers)

    q = FakeQuery("setresult_42_not-a-result")
    with patch.object(admin_signals.results, "apply_result") as apply_result:
        handled = await admin_signals.handle_callback(q, context, member, True, False, q.data)
        check("unknown result keys are rejected before persistence",
              handled and not apply_result.called and q.edit_message_text.await_count == 1 and not q.answers)

    q = FakeQuery("adm_result")
    with patch.object(admin_signals.signals_repo, "get_open_approved_signals") as get_open:
        handled = await admin_signals.handle_callback(q, context, member, False, True, q.data)
        check("VIP Helper cannot open admin-only result entry",
              handled and not get_open.called and not q.answers)

    q = FakeQuery("unrelated_callback")
    handled = await admin_signals.handle_callback(q, context, member, False, False, q.data)
    check("unrelated callbacks are left for the parent router", not handled)

    check("fix-result text step is routed to the signal domain",
          text_router.STEP_HANDLERS["admin_fix_result_id"]
          is admin_signals.handle_step_admin_fix_result_id)

    q = FakeQuery("adm_pending")
    update = SimpleNamespace(
        callback_query=q,
        effective_chat=SimpleNamespace(type="private"),
    )
    with patch.object(admin_handlers, "guard_callback", AsyncMock(
        return_value=(q, member, True, False)
    )), patch.object(admin_handlers.admin_features, "handle_callback", AsyncMock(return_value=False)), \
         patch.object(admin_handlers.admin_signals, "handle_callback", AsyncMock(return_value=True)) as route:
        await admin_handlers.admin_callback(update, context)
        check("admin router delegates signal callbacks to the signal domain",
              route.await_count == 1 and route.await_args.args[-1] == "adm_pending")


def main():
    try:
        asyncio.run(main_async())
    finally:
        TMP.cleanup()


if __name__ == "__main__":
    main()
