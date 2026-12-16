"""Exercise the same HTTP clients used by the bot on a loopback server."""
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from aiohttp import web
from aiohttp.test_utils import TestServer

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from signal_bot.services import website_status


class WebsiteChecks(unittest.IsolatedAsyncioTestCase):
    async def test_no_origin(self):
        for value in ("", "http://example.test", "https://example.test/path"):
            with patch.dict(os.environ, MEMELAND_WEBSITE_ORIGIN=value):
                ok, report = await website_status.check()
                self.assertFalse(ok)
                self.assertNotIn("example.test", report)

    async def test_full_check(self):
        mode = "healthy"

        async def handler(request):
            if request.path.startswith("/api/"):
                ready = request.path.endswith("/ready")
                if ready and mode == "broken":
                    return web.json_response({"status": "not_ready", "detail": "private"}, status=503)
                if ready and mode == "redirect":
                    raise web.HTTPFound("/api/health")
                return web.json_response({"status": "ready" if ready else "ok",
                                          "service": "other" if mode == "wrong" else "memeland-website"})
            if mode == "broken" and request.path.startswith("/market") and request.query["lang"] == "en":
                return web.Response(text="private")
            return web.json_response({"version": "https://jsonfeed.org/version/1.1",
                                      "feed_url": base + request.path_qs, "items": []},
                                     content_type="application/feed+json")

        app = web.Application()
        app.router.add_get("/{path:.*}", handler)
        async with TestServer(app) as server:
            base = str(server.make_url("/")).rstrip("/")
            with patch.object(website_status.research_feed, "origin", return_value=base):
                ok, report = await website_status.check()
                self.assertTrue(ok, report)
                self.assertEqual(report.count("OK "), 6)
                self.assertEqual(report.count("(0)"), 4)
                mode = "broken"
                ok, report = await website_status.check()
                self.assertFalse(ok)
                self.assertIn("FAIL ready", report)
                self.assertIn("FAIL market/en", report)
                self.assertIn("OK research/fa", report)
                self.assertNotIn("private", report)
                for mode in ("redirect", "wrong"):
                    ok, report = await website_status.check()
                    self.assertFalse(ok)
                    self.assertIn("FAIL ready", report)


if __name__ == "__main__":
    unittest.main()
