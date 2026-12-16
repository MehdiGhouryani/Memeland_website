"""Shared public feed contract, loopback transport and Telegram rendering."""
import json
import os
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from aiohttp import web
from aiohttp.test_utils import TestServer

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-RESEARCH")
os.environ.setdefault("ADMIN_IDS", "990000001")
from signal_bot.handlers import research
from signal_bot.services import research_feed as feed

BASE = "https://example.test"
RAW = (ROOT.parent / "tests/fixtures/research-feed.json").read_bytes()


class ResearchTests(unittest.IsolatedAsyncioTestCase):
    def test_contract(self):
        self.assertEqual(list(feed.parse_feed(RAW, BASE, "fa").values()), ["پژوهش <A> & B"])
        for url in ["https://other.test/research/a", BASE + "/research/%2F", BASE + "/research/..",
                    BASE + "/research/x?draft=true", BASE + "/en/research/a"]:
            data = json.loads(RAW)
            data["items"][0].update(url=url, id=url)
            with self.assertRaises(ValueError):
                feed.parse_feed(json.dumps(data).encode(), BASE, "fa")
        with self.assertRaises(ValueError):
            feed.parse_feed(RAW, BASE, "en")

    async def test_transport(self):
        calls = []

        async def handler(request):
            calls.append(request.query["lang"])
            if len(calls) == 1:
                return web.Response(status=503)
            if len(calls) == 4:
                raise web.HTTPFound("/redirect")
            if len(calls) == 5:
                return web.Response(body=b"x" * 65537, content_type="application/feed+json")
            data = json.loads(RAW.replace(BASE.encode(), base.encode()))
            if len(calls) == 3:
                data["items"] = []
            return web.json_response(data, content_type="application/feed+json")

        app = web.Application()
        app.router.add_get("/research/feed.json", handler)
        async with TestServer(app) as server:
            base = str(server.make_url("/")).rstrip("/")
            self.assertEqual(len(await feed.latest(base, "fa")), 1)
            self.assertEqual(await feed.latest(base, "fa"), {})
            for _ in range(2):
                with self.assertRaises(ValueError):
                    await feed.latest(base, "fa")
            self.assertEqual(calls, ["fa"] * 5)

    async def test_command(self):
        reply = AsyncMock()
        update = SimpleNamespace(effective_user=SimpleNamespace(id=1),
                                 effective_message=SimpleNamespace(reply_text=reply),
                                 effective_chat=SimpleNamespace(type="group"))
        context = SimpleNamespace(args=[])
        with patch.dict(os.environ, MEMELAND_RESEARCH_ORIGIN=""), patch.object(
                research.bot_policy, "is_blocked", return_value=False) as blocked, patch.object(
                feed, "latest", new_callable=AsyncMock) as fetch:
            await research.research_command(update, context)
            reply.assert_not_awaited()
            update.effective_chat.type = "private"
            blocked.return_value = True
            await research.research_command(update, context)
            reply.assert_not_awaited()
            blocked.return_value = False
            await research.research_command(update, context)
            fetch.assert_not_awaited()
            self.assertIn("فعال نیست", reply.await_args.args[0])
            os.environ["MEMELAND_RESEARCH_ORIGIN"] = BASE
            fetch.return_value = feed.parse_feed(RAW, BASE, "fa")
            await research.research_command(update, context)
            self.assertIn("&lt;A&gt; &amp; B", reply.await_args.args[0])
            context.args = ["en"]
            fetch.return_value = {}
            await research.research_command(update, context)
            fetch.assert_awaited_with(BASE, "en")
            self.assertIn("No published", reply.await_args.args[0])
            fetch.side_effect = ValueError("private")
            await research.research_command(update, context)
            self.assertIn("temporarily unavailable", reply.await_args.args[0])


if __name__ == "__main__":
    unittest.main()
