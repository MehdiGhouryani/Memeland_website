"""Market directory and account handoff never infer website membership."""
import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-MARKET")
os.environ.setdefault("ADMIN_IDS", "990000001")
from signal_bot.handlers import profile, research
from signal_bot.services import research_feed as feed

BASE = "https://example.test"
RAW = (ROOT.parent / "tests/fixtures/market-feed.json").read_bytes()


class MarketTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.reply = AsyncMock()
        self.user = SimpleNamespace(id=12345678)
        self.update = SimpleNamespace(effective_user=self.user,
                                      effective_chat=SimpleNamespace(type="private"),
                                      effective_message=SimpleNamespace(reply_text=self.reply))
        self.ctx = SimpleNamespace(args=["en"])
        for mock in (patch.dict(os.environ, MEMELAND_WEBSITE_ORIGIN=BASE),
                     patch.object(research.bot_policy, "is_blocked", return_value=False)):
            mock.start()
            self.addCleanup(mock.stop)

    async def test_directory(self):
        items = feed.parse_feed(RAW, BASE, "en", "market")
        with patch.object(feed, "latest", side_effect=[items, {}]) as fetch:
            await research.market_command(self.update, self.ctx)
            fetch.assert_awaited_once_with(BASE, "en", "market")
            text = self.reply.await_args.args[0]
            self.assertIn("TEST #1 · Example &lt;A&gt; &amp; B", text)
            self.assertIn("/en/calls/example-1", text)
            await research.market_command(self.update, self.ctx)
            self.assertNotIn("TEST", self.reply.await_args.args[0])

    async def test_account(self):
        with patch.object(feed, "latest") as fetch:
            await research.account_command(self.update, self.ctx)
            buttons = self.reply.await_args.kwargs["reply_markup"].inline_keyboard
            self.assertEqual([row[0].url for row in buttons],
                             [BASE + "/en/member", BASE + "/en/market?channel=ALPHA_PLUS"])
            fetch.assert_not_called()
            self.reply.reset_mock()
            self.update.effective_chat.type = "group"
            await research.account_command(self.update, self.ctx)
            await research.market_command(self.update, self.ctx)
            self.reply.assert_not_called()

    async def test_private_website_membership(self):
        with patch.dict(os.environ, MINI_BRIDGE_KEY="a" * 40), patch.object(
                research.website_account, "lookup", return_value={"active": True, "expiresAt": None}) as lookup:
            await research.account_command(self.update, self.ctx)
            lookup.assert_awaited_once_with(self.user.id)
            self.assertIn("Alpha Plus", self.reply.await_args.args[0])
            rows = self.reply.await_args.kwargs["reply_markup"].inline_keyboard
            self.assertEqual(rows[1][0].web_app.url, BASE + "/en/market?channel=ALPHA_PLUS")
            lookup.return_value = {"active": False, "expiresAt": None}
            await research.account_command(self.update, self.ctx)
            self.assertIn("Standard", self.reply.await_args.args[0])
            lookup.side_effect = TimeoutError()
            await research.account_command(self.update, self.ctx)
            self.assertIn("unavailable", self.reply.await_args.args[0])
            self.update.effective_chat.type = "group"
            lookup.reset_mock()
            await research.account_command(self.update, self.ctx)
            lookup.assert_not_called()

    async def test_profile(self):
        query = SimpleNamespace(data="menu_profile", edit_message_text=AsyncMock())
        with patch.object(profile, "guard_callback", return_value=(query, self.user, None, None)), \
                patch.object(profile, "profile_headline_text") as legacy:
            await profile.profile_callback(self.update, self.ctx)
            rows = query.edit_message_text.await_args.kwargs["reply_markup"].inline_keyboard
            self.assertEqual(rows[0][0].url, BASE + "/member")
            self.assertEqual(rows[-1][0].callback_data, "back_main")
            os.environ["MEMELAND_WEBSITE_ORIGIN"] = "http://example.test"
            await profile.profile_callback(self.update, self.ctx)
            self.assertIn("ممکن نیست", query.edit_message_text.await_args.args[0])
            legacy.assert_not_called()

    def test_isolation(self):
        for raw in (RAW.replace(b"/calls/", b"/research/"), RAW.replace(b"/en/", b"/"),
                    RAW.replace(b"example-1", b"%2Fprivate"), RAW.replace(b"lang=en", b"lang=fa")):
            with self.assertRaises(ValueError):
                feed.parse_feed(raw, BASE, "en", "market")
        with self.assertRaises(ValueError):
            feed.parse_feed(RAW, BASE, "en")
        with patch.dict(os.environ, MEMELAND_WEBSITE_ORIGIN="", MEMELAND_RESEARCH_ORIGIN=BASE):
            self.assertIsNone(feed.origin(website=True))
            self.assertEqual(feed.origin(), BASE)


if __name__ == "__main__":
    unittest.main()
