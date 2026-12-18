"""Exercise the actual bot verifier and the loopback session boundary."""
import hashlib
import hmac
import json
import os
import sys
import time
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import urlencode

from aiohttp import web
from aiohttp.test_utils import AioHTTPTestCase

sys.path.insert(0, ".")
from signal_bot.web import mini_identity as mini

TOKEN = "123:local-fixture"
KEY = "test" * 10


def launch(delta=0):
    fields = {"user": json.dumps({"id": 4000000001, "first_name": "Test"}),
              "auth_date": str(int(time.time()) + delta)}
    key = hmac.digest(b"WebAppData", TOKEN.encode(), "sha256")
    text = "\n".join(f"{k}={fields[k]}" for k in sorted(fields))
    fields["hash"] = hmac.new(key, text.encode(), hashlib.sha256).hexdigest()
    return urlencode(fields)


class Identity(AioHTTPTestCase):
    async def get_application(self):
        app = web.Application()
        app["telegram_bot"] = SimpleNamespace(token=TOKEN)
        app.router.add_post("/mini", mini.identity)
        return app

    async def test_membership_summary(self):
        from signal_bot.services import vip_group

        with patch.object(vip_group.vip_service, "get_active") as active, patch.object(
                vip_group.app_settings, "get_support_url", return_value="https://t.me/support"):
            active.return_value = {"days_remaining": 12, "invite_link": "private"}
            self.assertEqual(vip_group.membership_summary(123),
                             {"vip": True, "days": 12, "support": "https://t.me/support"})
            active.return_value = None
            self.assertEqual(vip_group.membership_summary(123),
                             {"vip": False, "days": None, "support": "https://t.me/support"})

    async def test_access(self):
        headers = {"Authorization": "Bearer " + KEY}
        with patch.dict(os.environ, MINI_BRIDGE_KEY=KEY), patch.object(
                mini, "_profile", return_value={"vip": False}) as profile:
            data = {"launch": launch(), "tab": "one"}
            self.assertEqual((await self.client.post("/mini", json=data)).status, 403)

            async def post(body):
                return await self.client.post("/mini", json=body, headers=headers)

            for malformed in [[], {"session": []}, {"launch": launch()}, {"session": "a", "logout": 1}]:
                self.assertEqual((await post(malformed)).status, 400)
            for bad in [launch(-400), launch(100), launch() + "&user=x", "user=1", launch() + "a"]:
                self.assertEqual((await post(dict(data, launch=bad))).status, 401)
            result = await (await post(data)).json()
            self.assertEqual(profile.call_args.args[0]["id"], 4000000001)
            self.assertEqual((await post(data)).status, 401)
            session = {"session": result["session"], "tab": "one"}
            self.assertEqual((await post(dict(session, tab="two"))).status, 401)
            profile.return_value = {"vip": True}
            self.assertTrue((await (await post(session)).json())["vip"])
            self.assertEqual((await post(dict(session, logout=True))).status, 200)
            self.assertEqual((await post(session)).status, 401)


if __name__ == "__main__":
    unittest.main()
