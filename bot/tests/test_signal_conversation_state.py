#!/usr/bin/env python3
"""Regression coverage for expiring and token-bound signal conversations."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

TMP = tempfile.TemporaryDirectory(prefix="memeland-signal-flow-")
os.environ.update(
    BOT_TOKEN="123456:LOCAL-SIGNAL-FLOW",
    ADMIN_IDS="777",
    DB_FILE=str(Path(TMP.name) / "bot.db"),
    SITE_DB_FILE=str(Path(TMP.name) / "site.db"),
)
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from signal_bot.services import conversation_state
from signal_bot.handlers import signal_submission, signals, common


class FakeQuery:
    def __init__(self, data):
        self.data = data
        self.from_user = SimpleNamespace(id=777)
        self.message = SimpleNamespace(chat_id=777)
        self.answers = []
        self.edits = []

    async def answer(self, *args, **kwargs):
        self.answers.append((args, kwargs))

    async def edit_message_text(self, text, **kwargs):
        self.edits.append((text, kwargs))


async def main():
    state = {}
    token = conversation_state.start(
        state, "fast_direction", step_key="signal_step",
        pending_type="fast", coin="PEPE",
    )
    assert conversation_state.is_active(
        state, "fast_direction", step_key="signal_step", token=token,
    )
    assert not conversation_state.is_active(
        state, "fast_direction", step_key="signal_step",
        token=token, now=state[conversation_state.STARTED_AT_KEY] + conversation_state.TTL_SECONDS + 1,
    )
    assert state == {}

    context = SimpleNamespace(chat_data={})
    current_token = conversation_state.start(
        context.chat_data, "fast_direction", step_key="signal_step",
        pending_type="fast", coin="PEPE",
    )
    old_token = "0" * 12
    q = FakeQuery(f"dir_LONG_{old_token}")
    update = SimpleNamespace(
        callback_query=q,
        effective_chat=SimpleNamespace(type="private"),
    )
    submitted = AsyncMock()

    async def guarded(_update, _context):
        await q.answer()
        return q, q.from_user, True, False

    old_guard = signal_submission.guard_callback
    old_submit = signal_submission.submit_signal
    signal_submission.guard_callback = guarded
    signal_submission.submit_signal = submitted
    try:
        await signal_submission.direction_callback(update, context)
        assert len(q.answers) == 1
        assert not submitted.await_count
        assert context.chat_data[conversation_state.TOKEN_KEY] == current_token
        assert q.edits and "قدیمی" in q.edits[-1][0]

        with patch.object(common, "guard_callback", guarded):
            q = FakeQuery("cancel")
            update.callback_query = q
            await common.common_callback(update, context)
            assert context.chat_data[conversation_state.TOKEN_KEY] == current_token

        with patch.object(signals, "guard_callback", guarded):
            snapshot = context.chat_data.copy()
            for data in ("signal_cancel_قدیمی", f"signal_cancel_{old_token}",
                         f"fastcall_skipdir_extra_{current_token}"):
                q = FakeQuery(data)
                update.callback_query = q
                await signals.signals_callback(update, context)
                assert len(q.answers) == 1 and q.edits
                assert context.chat_data == snapshot
                submitted.assert_not_awaited()
            q = FakeQuery(f"signal_cancel_{current_token}")
            update.callback_query = q
            await signals.signals_callback(update, context)
            assert not context.chat_data and len(q.answers) == 1
            context.chat_data.update(snapshot)

        q = FakeQuery(f"dir_SHORT_{current_token}")
        update.callback_query = q

        async def guarded_current(_update, _context):
            await q.answer()
            return q, q.from_user, True, False

        signal_submission.guard_callback = guarded_current
        await signal_submission.direction_callback(update, context)
        assert len(q.answers) == 1
        submitted.assert_awaited_once_with(
            q, context, q.from_user, signal_type="fast", require_flow=True,
        )
    finally:
        signal_submission.guard_callback = old_guard
        signal_submission.submit_signal = old_submit
        TMP.cleanup()


if __name__ == "__main__":
    asyncio.run(main())
    print("PASS: expired state, stale callback rejection and single callback acknowledgement")
