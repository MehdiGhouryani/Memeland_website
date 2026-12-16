"""Offline concurrency, retry and period-change tests with real VIP storage."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sqlite3
import sys
import tempfile
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

tmp = tempfile.TemporaryDirectory()
os.environ.update(BOT_TOKEN="123456:LOCAL", ADMIN_IDS="801,802", DB_FILE=f"{tmp.name}/bot.db",
                  SITE_DB_FILE=f"{tmp.name}/site.db", NOTIFY_DB_FILE=f"{tmp.name}/notify.db")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from signal_bot.config import settings
from signal_bot.db import connection
from signal_bot.handlers import admin, vip_admin, vip_commands, vip_views
from signal_bot.jobs import scheduled
from signal_bot.services import vip_group
from signal_bot.site import db, vip

connection.init_db()
db.init_db()
vip.init_db()


def grant(uid):
    return vip.grant(uid, 1, granted_by=801)


def fake_bot():
    return SimpleNamespace(
        get_chat_member=AsyncMock(return_value=SimpleNamespace(status="left")),
        create_chat_invite_link=AsyncMock(return_value=SimpleNamespace(invite_link="local-link")),
        revoke_chat_invite_link=AsyncMock(), send_message=AsyncMock(),
        ban_chat_member=AsyncMock(), unban_chat_member=AsyncMock(),
    )


def race():
    period = grant(1001)

    def renew(index):
        try:
            vip.extend(1001, 3, 801 + index % 2, expected_membership_id=period["id"])
            return True
        except vip.MembershipChanged:
            return False

    with ThreadPoolExecutor(max_workers=6) as pool:
        assert sum(pool.map(renew, range(12))) == 1
    assert vip.get_active(1001)["id"] != period["id"]
    print("PASS one renewal per displayed period under concurrent submissions")

    def retry(_):
        try:
            vip.extend(1001, 1, 801, message_id=456)
            return True
        except ValueError as exc:
            assert "قبلاً" in str(exc)
            return False

    with ThreadPoolExecutor(max_workers=6) as pool:
        assert sum(pool.map(retry, range(12))) == 1
    vip.extend(1001, 1, 802, message_id=456)
    with closing(vip.get_db()) as conn:
        assert conn.execute("SELECT COUNT(*) FROM vip_events WHERE event='telegram_request'").fetchone()[0] == 2
    print("PASS duplicate command suppression is durable and scoped by actor")

    with patch.object(vip, "_record_message", side_effect=sqlite3.OperationalError("interrupted")):
        try:
            vip.grant(1002, 1, 801, message_id=457)
            raise AssertionError("write unexpectedly succeeded")
        except sqlite3.OperationalError:
            pass
    assert vip.get_active(1002) is None
    vip.grant(1002, 1, 801, message_id=457)
    print("PASS command receipt and membership change roll back together")


async def panel():
    period = grant(1003)
    actor = SimpleNamespace(id=801)
    msg = SimpleNamespace(message_id=300, reply_text=AsyncMock())
    update = SimpleNamespace(effective_chat=SimpleNamespace(type="private"), effective_user=actor,
                             message=msg, effective_message=msg)
    context = SimpleNamespace(chat_data={}, bot=fake_bot())
    _, keyboard = vip_views.build_admin_vip_detail(period["id"])
    actions = [b.callback_data for row in keyboard.inline_keyboard for b in row]
    assert all(len(value.encode()) <= 64 for value in actions)

    async def click(action):
        data = next(x for x in actions if x.startswith("adm_vip_" + action + "_"))
        q = SimpleNamespace(data=data, from_user=actor, message=msg, answer=AsyncMock(),
                            edit_message_text=AsyncMock())
        update.callback_query = q
        await admin.admin_callback(update, context)
        q.answer.assert_awaited_once()
        return q

    await click("extend")
    assert context.chat_data["vip_period_id"] == period["id"]
    replacement = vip.extend(1003, 5, 802)
    await vip_admin.handle_step_vip_extend(update, context, actor, "30")
    assert vip.get_active(1003)["id"] == replacement["id"]
    assert "vip_period_id" not in context.chat_data and "step" not in context.chat_data
    for action in ("extend", "invite", "revoke"):
        msg.reply_text.reset_mock()
        q = await click(action)
        q.edit_message_text.assert_not_awaited()
        msg.reply_text.assert_awaited_once()
    context.bot.create_chat_invite_link.assert_not_awaited()
    print("PASS stale buttons and in-flight panel input cannot target a replacement period")

    with patch.object(vip_group, "issue_invite", AsyncMock(return_value="sent")) as issue:
        context.args = ["1003", "7"]
        await vip_commands.vip_extend(update, context)
        extended = vip.get_active(1003)
        await vip_commands.vip_extend(update, context)
        assert vip.get_active(1003)["id"] == extended["id"]
        issue.assert_awaited_once()
        msg.message_id += 1
        context.args = ["1003"]
        with patch.object(vip_group, "remove_membership", AsyncMock(return_value="removed")) as remove:
            await vip_commands.vip_revoke(update, context)
            replacement = grant(1003)
            await vip_commands.vip_revoke(update, context)
            remove.assert_awaited_once()
            assert vip.get_active(1003)["id"] == replacement["id"]
    print("PASS replayed direct commands cannot renew twice or revoke a later grant")


async def lifecycle():
    original = grant(1004)
    bot = fake_bot()
    assert await vip_group.issue_invite(bot, dict(original, telegram_id=1003)) == "inactive"
    bot.get_chat_member.assert_not_awaited()

    async def replace(**kwargs):
        vip.extend(1004, 1, 802)
        return SimpleNamespace(invite_link="discard")

    bot.create_chat_invite_link.side_effect = replace
    assert await vip_group.issue_invite(bot, original) == "inactive"
    bot.send_message.assert_not_awaited()
    bot.revoke_chat_invite_link.assert_awaited_once_with(chat_id=-100123, invite_link="discard")
    print("PASS concurrent renewal during invite creation discards the obsolete link")

    bot = fake_bot()
    item = grant(1005)
    bot.send_message.side_effect = RuntimeError("offline")
    assert await vip_group.issue_invite(bot, item) == "failed"
    assert not vip.get_membership(item["id"])["tg_invite_link"]
    bot.send_message.side_effect = None
    outcomes = await asyncio.gather(*(vip_group.issue_invite(bot, item) for _ in range(5)))
    assert outcomes.count("sent") == 1 and outcomes.count("already_sent") == 4
    assert bot.create_chat_invite_link.await_args.kwargs["expire_date"] <= datetime.fromisoformat(item["expires_at"])
    bot.revoke_chat_invite_link.side_effect = RuntimeError("offline")
    assert await vip_group.issue_invite(bot, item, force=True) == "failed"
    assert vip.get_membership(item["id"])["tg_invite_link"] == "local-link"
    assert bot.create_chat_invite_link.await_count == 2
    bot.revoke_chat_invite_link.side_effect = None
    vip.extend(1005, 1, 802)
    await vip_group.reconcile_group_actions(bot)
    assert not vip.get_membership(item["id"])["tg_invite_link"]
    print("PASS failed delivery cleanup, bounded lifetime and one invite after retry")

    bot = fake_bot()
    grant(1006)
    retired = vip.revoke(1006, 801)
    grant(1006)
    assert await vip_group.remove_membership(bot, retired) == "not_applicable"
    bot.ban_chat_member.assert_not_awaited()
    assert not any(m["id"] == retired["id"] for m in vip.list_pending_group_removals())
    print("PASS queued removal skips re-granted members")

    grant(1007)
    retired = vip.revoke(1007, 801)
    bot.unban_chat_member.side_effect = RuntimeError("offline")
    assert await vip_group.remove_membership(bot, retired) == "failed"
    assert vip.pending_unbans(-100123)
    grant(1007)
    bot.unban_chat_member.side_effect = None
    await vip_group.reconcile_group_actions(bot)
    await vip_group.reconcile_group_actions(bot)
    assert not vip.pending_unbans(-100123)
    bot.ban_chat_member.assert_awaited_once()
    assert bot.unban_chat_member.await_count == 2
    assert vip.get_active(1007) and vip.has_event(retired["id"], "removed")
    print("PASS second-stage group retry completes without removing the new member again")


async def notification():
    item = grant(1008)
    with closing(vip.get_db()) as conn:
        conn.execute("UPDATE vip_memberships SET expires_at=? WHERE id=?",
                     ((datetime.now(timezone.utc) - timedelta(minutes=10)).isoformat(), item["id"]))
        conn.commit()
    bot = fake_bot()

    async def renew(*args):
        vip.extend(1008, 1, 802)
        return "member"

    with (patch.object(settings, "VIP_GRACE_HOURS", 6),
          patch.object(vip_group, "group_enabled", return_value=False),
          patch.object(scheduled, "_vip_display_name", side_effect=renew),
          patch.object(scheduled.site_auth, "get_admin_ids", return_value=[801]),
          patch.object(settings, "VIP_WARN_DAYS", [])):
        await scheduled.vip_expiry_job(SimpleNamespace(bot=bot))
    assert vip.get_active(1008)["id"] != item["id"]
    bot.send_message.assert_not_awaited()
    print("PASS expiry notice rechecks membership after asynchronous lookup")


async def main():
    with patch.object(vip_group, "_configured_group_id", return_value=-100123), \
            patch.object(settings, "VIP_GRACE_HOURS", 0):
        await panel()
        await lifecycle()
        await notification()


if __name__ == "__main__":
    try:
        race()
        asyncio.run(main())
    finally:
        tmp.cleanup()
