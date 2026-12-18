"""Offline website projection, delivery and retry regression tests."""
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, patch

tmp = tempfile.TemporaryDirectory()
os.environ.update(BOT_TOKEN="123:TEST", ADMIN_IDS="1", SITE_DB_FILE=tmp.name+"/site.db",
                  DB_FILE=tmp.name+"/local.db", NOTIFY_DB_FILE=tmp.name+"/notify.db",
                  TELEGRAM_SYNC_KEY="s"*32, MINI_BRIDGE_KEY="m"*32,
                  MEMELAND_WEBSITE_ORIGIN="https://memeland.test")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from signal_bot.site import vip
from signal_bot.services import vip_group as group, website_sync as sync, outbox, announce
from signal_bot.db import notify_repo, users_repo

vip.init_db()


class SyncTests(unittest.IsolatedAsyncioTestCase):
    async def test_article_notification_delivery_and_recovery(self):
        from signal_bot.db import notify_db
        from signal_bot.handlers import notifications

        notify_db.init_db()
        notify_repo.set_flag("broadcast_enabled", "1")
        self.addCleanup(notify_repo.set_flag, "broadcast_enabled", "0")
        change = dict(kind="article", source="fa", translations=[
            dict(locale="fa", title="آزمون", slug="test-fa"),
            dict(locale="en", title="Test", slug="test-en")])
        payload = dict(change=44, preview=False)
        with patch.object(users_repo, "is_blocked", return_value=False), \
                patch.object(sync, "request", return_value=change) as request:
            notifications.apply_action(123, "notif_language_en")
            result = await sync.delivery("website_article", 123, payload)
            self.assertEqual(result["buttons"][0][0]["url"], "https://memeland.test/en/research/test-en")
            change["translations"].pop()
            result = await sync.delivery("website_article", 123, payload)
            self.assertEqual(result["buttons"][0][0]["url"], "https://memeland.test/research/test-fa")
            notifications.apply_action(123, "notif_off_articles")
            self.assertIsNone(await sync.delivery("website_article", 123, payload))
            request.return_value = {"skip": True}
            self.assertIsNone(await sync.delivery("website_article", 124, payload))
            request.return_value = change
            self.assertEqual(outbox.enqueue("website_article", 44, [124], payload)["queued"], 1)
            self.assertEqual(outbox.enqueue("website_article", 44, [124], payload)["duplicates"], 1)
            bot = AsyncMock()
            bot.send_message.side_effect = TimeoutError()
            self.assertEqual((await outbox.process_batch(bot, quiet=True))["picked"], 0)
            self.assertEqual((await outbox.process_batch(bot, quiet=False))["dead"], 1)
            self.assertEqual((await outbox.process_batch(bot, quiet=False))["picked"], 0)
            bot.send_message.assert_awaited_once()

    async def test_group_replay_and_recovery(self):
        bot = AsyncMock()
        bot.get_chat_member.return_value = NS(status="left")
        bot.create_chat_invite_link.return_value = NS(invite_link="test-link")
        bot.send_message.side_effect = [ConnectionError(), None]
        grant = dict(target="123", revision=1, active=True, expiresAt=None)
        with patch.object(group, "_configured_group_id", return_value=-100), \
                patch.object(group, "_website_active", return_value=True) as active:
            self.assertFalse(await group.apply_website(bot, grant))
            self.assertTrue(await group.apply_website(bot, grant))
            self.assertTrue(await group.apply_website(bot, grant))
            self.assertEqual(bot.send_message.await_count, 2)
            self.assertTrue(bot.create_chat_invite_link.call_args.kwargs["creates_join_request"])
            self.assertEqual(vip.projection_ids(""), ["123"])
            old = vip.get_active(123)
            bot.id = 1
            join = NS(from_user=NS(id=456), chat=NS(id=-100), approve=AsyncMock(), decline=AsyncMock(),
                      invite_link=NS(creator=NS(id=1), invite_link="test-link"))
            await group.handle_join_request(NS(chat_join_request=join), NS(bot=bot))
            join.decline.assert_awaited_once()
            join.from_user.id = 123
            await group.handle_join_request(NS(chat_join_request=join), NS(bot=bot))
            join.approve.assert_awaited_once()
            vip.project_website_period(dict(grant, revision=2))
            with self.assertRaises(sync.Refused):
                group.website_version(123, old["id"])
            active.return_value = False
            revoke = dict(grant, revision=3, active=False)
            for _ in range(2):
                self.assertTrue(await group.apply_website(bot, revoke))
            bot.ban_chat_member.assert_awaited_once()
            bot.unban_chat_member.assert_awaited_once()
            self.assertIsNone(vip.project_website_period(grant))
            self.assertIsNone(vip.get_active(123))

    async def test_private_audience_and_dispatch(self):
        change = dict(restricted=True, caller=None, kind="call")
        with patch.object(notify_repo, "broadcast_enabled", return_value=True), \
                patch.object(notify_repo, "dry_run", return_value=False), \
                patch.object(notify_repo, "audience_signal_subscribers", return_value=[1, 2]), \
                patch.object(notify_repo, "get_prefs", return_value=dict(signals=True, bot_blocked=False, mode="all")) as prefs, \
                patch.object(users_repo, "is_blocked", return_value=False), \
                patch.object(announce, "_channel_target", return_value=-100), \
                patch.object(outbox, "enqueue") as enqueue, patch.object(sync, "request") as request:
            request.return_value = {"ids": ["2"]}
            await sync.enqueue_call(42, change)
            payload = dict(change=42, preview=False)
            enqueue.assert_called_once_with("website_call", 42, [2], payload, respect_cap=True)
            request.return_value = dict(skip=True)
            self.assertIsNone(await sync.delivery("website_call", 2, payload))
            request.return_value = change
            self.assertIsNone(await sync.delivery("website_channel", -100, payload))
            self.assertIn("web_app", (await sync.delivery("website_call", 2, payload))["buttons"][0][0])
            prefs.return_value["signals"] = False
            self.assertIsNone(await sync.delivery("website_call", 2, payload))

    async def test_worker_outage(self):
        with patch.object(sync, "request") as request:
            request.side_effect = [{"items": [{"id": 5}]}, ConnectionError(), {}]
            await sync.sync_job(NS(bot=None))
            request.assert_awaited_with("finish", id=5, retry=True)


if __name__ == "__main__":
    unittest.main()
