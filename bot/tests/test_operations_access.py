#!/usr/bin/env python3
"""Operational commands never expose diagnostics to non-owners or groups."""
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
import asyncio

with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(BOT_TOKEN="123456:TEST", ADMIN_IDS="777", DB_FILE=str(Path(tmp)/"bot.db"), SITE_DB_FILE=str(Path(tmp)/"site.db"), NOTIFY_DB_FILE=str(Path(tmp)/"notify.db"))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from signal_bot.handlers import operations

    async def check():
        for uid, chat in [(123, "private"), (777, "group"), (777, "supergroup")]:
            msg = SimpleNamespace(reply_text=AsyncMock(), reply_document=AsyncMock())
            update = SimpleNamespace(effective_user=SimpleNamespace(id=uid), effective_chat=SimpleNamespace(type=chat), message=msg)
            for fn in (operations.handle_logs_command, operations.handle_diag_command, operations.handle_sync_all_command, operations.handle_wipe_sessions_command):
                await fn(update, SimpleNamespace(args=["confirm"]))
            assert not msg.reply_text.called and not msg.reply_document.called
        msg = SimpleNamespace(reply_text=AsyncMock())
        update = SimpleNamespace(effective_user=SimpleNamespace(id=777), effective_chat=SimpleNamespace(type="private"), message=msg)
        with patch.object(operations, "get_recent_logs", return_value="<private & log>"):
            await operations.handle_logs_command(update, SimpleNamespace(args=[]))
        assert "&lt;private &amp; log&gt;" in msg.reply_text.call_args.args[0]
    asyncio.run(check())
    print("PASS: operational access and escaped log rendering")
