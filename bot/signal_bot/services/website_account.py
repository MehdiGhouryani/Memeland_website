"""Private, read-only website Alpha Plus lookup from the polling process."""
import asyncio
from datetime import datetime, timezone
import hashlib
import hmac
import os
import secrets
import time

import aiohttp


def enabled():
    return len(os.getenv("MINI_BRIDGE_KEY", "")) >= 32


def _proof(uid, key):
    value = f"{int(time.time())}.{secrets.token_hex(16)}.{uid}"
    mac = hmac.new(key.encode(), ("alpha:v1:" + value).encode(), hashlib.sha256)
    return value + "." + mac.hexdigest()


async def lookup(uid):
    port = int(os.getenv("MINI_WEBSITE_PORT", "3000"))
    if not 1 <= port <= 65535 or not enabled():
        raise ValueError("Invalid local bridge configuration")
    url = f"http://127.0.0.1:{port}/api/internal/v1/alpha"
    headers = {"X-ML-Proof": _proof(uid, os.environ["MINI_BRIDGE_KEY"])}
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=4)) as client:
        async with client.post(url, headers=headers, allow_redirects=False) as response:
            if response.status != 200:
                raise ValueError("Website unavailable")
            data = await response.json()
    if (not isinstance(data, dict) or data.get("version") != 1
            or type(data.get("active")) is not bool or "expiresAt" not in data):
        raise ValueError("Invalid response")
    return data


def expiration(data):
    if data["expiresAt"] is None:
        return None
    expiry = datetime.fromisoformat(data["expiresAt"].replace("Z", "+00:00"))
    if expiry.tzinfo is None or expiry <= datetime.now(timezone.utc):
        raise ValueError("Invalid expiry")
    return expiry.astimezone(timezone.utc)


async def summary(uid, english=False):
    try:
        data = await lookup(uid)
        if not data["active"]:
            return "Website · Standard" if english else "عضویت سایت · عادی"
        title = "Website · Alpha Plus" if english else "عضویت سایت · آلفا پلاس"
        expiry = expiration(data)
        if expiry is None:
            return title + (" · No expiry" if english else " · بدون انقضا")
        label = "Expires" if english else "انقضا"
        return title + f"\n{label} · {expiry.astimezone(timezone.utc):%Y-%m-%d %H:%M} UTC"
    except (ValueError, KeyError, TypeError, AttributeError, OverflowError,
            asyncio.TimeoutError, aiohttp.ClientError):
        return ("Website status unavailable. Try again shortly." if english
                else "وضعیت عضویت سایت فعلاً در دسترس نیست. کمی بعد دوباره امتحان کنید.")
