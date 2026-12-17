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
            for fn in (operations.handle_vip_check, operations.handle_website_status, operations.handle_logs_command, operations.handle_diag_command, operations.handle_sync_all_command, operations.handle_wipe_sessions_command):
                await fn(update, SimpleNamespace(args=["confirm"]))
            assert not msg.reply_text.called and not msg.reply_document.called
        msg = SimpleNamespace(reply_text=AsyncMock())
        update = SimpleNamespace(effective_user=SimpleNamespace(id=777), effective_chat=SimpleNamespace(type="private"), message=msg)
        from signal_bot.services import vip_group, website_account
        with patch.object(vip_group.vip_service, "membership_snapshot", return_value=(False, None)) as snapshot, \
                patch.object(website_account, "lookup", return_value={"active": True, "expiresAt": None}) as lookup:
            await operations.handle_vip_check(update, SimpleNamespace(args=["0"]))
            snapshot.assert_not_called()
            lookup.assert_not_called()
            await operations.handle_vip_check(update, SimpleNamespace(args=["123456789"]))
            assert "متفاوت" in msg.reply_text.call_args.args[0]
            lookup.return_value = {"active": False, "expiresAt": None}
            await operations.handle_vip_check(update, SimpleNamespace(args=["123456789"]))
            assert "یکسان" in msg.reply_text.call_args.args[0]
            lookup.side_effect = TimeoutError()
            await operations.handle_vip_check(update, SimpleNamespace(args=["123456789"]))
            assert "ممکن نشد" in msg.reply_text.call_args.args[0]
        with patch("signal_bot.services.website_status.check", return_value=(False, "FAIL ready")):
            await operations.handle_website_status(update, SimpleNamespace(args=[]))
            assert "FAIL ready" in msg.reply_text.call_args.args[0]
        with patch.object(operations, "get_recent_logs", return_value="<private & log>"):
            await operations.handle_logs_command(update, SimpleNamespace(args=[]))
        assert "&lt;private &amp; log&gt;" in msg.reply_text.call_args.args[0]
        from signal_bot.services import site_sync, durable_sync
        from signal_bot.db import signals_repo
        from signal_bot.site import signals

        row = dict(id=1, owner_telegram_id=777, coin="BTC", direction="LONG",
                   note="", channel="alt", risk_level="low", created_at="2026-01-01",
                   caller_name="test", outcome_status="win", result="TP")
        links = dict(link_repair_candidates=0, links_repaired=0, link_repair_failed=0)
        with (
            patch.object(site_sync, "_repair_reciprocal_links", return_value=links),
            patch.object(signals_repo, "get_sync_snapshot", return_value=([], [])),
            patch.object(signals, "get_unlinked_rows", return_value=[]) as rows,
            patch.object(signals, "count_all", return_value=0),
            patch.object(durable_sync, "pending_counts", return_value={"bot": 1}),
            patch.object(durable_sync, "process_pending_events", return_value={"failed": 0}) as drain,
            patch.object(site_sync, "push_signal_from_site", return_value=True),
            patch.object(durable_sync, "event_status", return_value="pending") as result,
            patch.object(site_sync, "sync_health") as audit,
        ):
            async def report(args):
                msg.reply_text.reset_mock()
                await operations.handle_sync_all_command(update, SimpleNamespace(args=args))
                return msg.reply_text.return_value.edit_text.call_args.args[0]

            await operations.handle_sync_all_command(update, SimpleNamespace(args=["apply", "extra"]))
            audit.assert_not_called()
            audit.return_value = dict(in_sync=False, sync_outbox_pending={"bot": 1})
            body = await report([])
            assert "✅" not in body and "/sync_all apply" in body
            audit.return_value = dict(in_sync=False, error="internal detail")
            body = await report([])
            assert "✅" not in body and "internal detail" not in body and "⚠️" in body
            drain.assert_not_called()
            audit.return_value = dict(in_sync=True, sync_outbox_pending={"bot": 0})
            assert "✅" in await report([])
            rows.return_value = [row]
            body = await report(["apply"])
            result.assert_called_once_with("site", 1, "signal.result")
            assert "✅" not in body and "انتقال نتیجه: 1" in body
    asyncio.run(check())
    print("PASS: operational access and escaped log rendering")
