"""Loopback-only Mini App identity bridge. Single polling process owns sessions."""
import asyncio
import hmac
import os
import secrets
import time

from aiohttp import web
from signal_bot.services.webapp_auth import verify_webapp_data

TTL = 1800
_sessions = {}
_used = {}
_attempts = {}


def _profile(user):
    from signal_bot.services import bot_policy, vip_group

    uid = user["id"]
    if bot_policy.is_blocked(uid):
        return None
    return {
        "id": str(uid),
        "name": user.get("first_name") or user.get("username") or str(uid),
        **vip_group.membership_summary(uid),
        "staff": bot_policy.can_manage_membership(uid),
    }


def _launch(raw, token, now):
    if not isinstance(raw, str) or len(raw) > 16384:
        return None
    try:
        payload = verify_webapp_data(raw, token, max_age_seconds=300)
    except (ValueError, OverflowError, RecursionError):
        return None
    if not payload or payload["auth_date"] > now + 30:
        return None
    user = payload["user"]
    if not user or not 0 < user["id"] < 2**53:
        return None
    digest = payload["raw_data"]["hash"]
    if digest in _used:
        return None
    _used[digest] = now + 360
    return user


async def identity(request):
    key = os.getenv("MINI_BRIDGE_KEY", "")
    if (request.remote != "127.0.0.1" or len(key) < 32 or
            not hmac.compare_digest(request.headers.get("Authorization", "").encode(),
                                    ("Bearer " + key).encode())):
        raise web.HTTPForbidden()
    try:
        data = await request.json()
    except (ValueError, RecursionError):
        raise web.HTTPBadRequest() from None
    if (not isinstance(data, dict) or set(data) not in (
            {"launch", "tab"}, {"session"}, {"session", "tab"}, {"session", "logout"}, {"session", "tab", "logout"})
            or any(not isinstance(data[k], str) or not 0 < len(data[k]) <= 64
                   for k in ("tab", "session") if k in data)
            or ("logout" in data and data["logout"] is not True)):
        raise web.HTTPBadRequest()
    now = int(time.time())
    for cache in (_used, _sessions, _attempts):
        while cache:
            first = next(iter(cache))
            expiry = cache[first][0] if cache is _sessions else cache[first]
            if expiry > now:
                break
            del cache[first]
    sid = data.get("session")
    if "launch" in data:
        if len(_attempts) >= 100 or len(_sessions) >= 10000:
            raise web.HTTPTooManyRequests()
        _attempts[secrets.token_hex(8)] = now + 1
        user = _launch(data["launch"], request.app["telegram_bot"].token, now)
        if not user:
            raise web.HTTPUnauthorized()
        sid = secrets.token_urlsafe(32)
        _sessions[sid] = (now + TTL, user, data["tab"])
    entry = _sessions.get(sid)
    if not entry or ("tab" in data and entry[2] != data["tab"]):
        raise web.HTTPUnauthorized()
    if data.get("logout"):
        _sessions.pop(sid, None)
        return web.json_response({})
    profile = await asyncio.to_thread(_profile, entry[1])
    if not profile:
        _sessions.pop(sid, None)
        raise web.HTTPForbidden()
    return web.json_response(dict(profile, session=sid, expires=entry[0]),
                             headers={"Cache-Control": "no-store"})
