"""Read the public website directory on demand without persisting article copies."""
import asyncio
import json
import os
import re
import unicodedata
from urllib.parse import urlsplit, unquote

import aiohttp

MAX_BYTES = 65536


def origin():
    value = os.getenv("MEMELAND_RESEARCH_ORIGIN", "").strip().rstrip("/")
    if not value:
        return None
    parsed = urlsplit(value)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username is not None
            or value != "https://" + parsed.netloc or not value.isascii()
            or any(c in value for c in '\\<>" ') or parsed.port == 0):
        raise ValueError("Invalid research origin")
    return value


def parse_feed(raw, base, lang):
    if len(raw) > MAX_BYTES or lang not in ("fa", "en"):
        raise ValueError("Invalid feed request")
    data = json.loads(raw.decode("utf-8"))
    if (not isinstance(data, dict) or data.get("version") != "https://jsonfeed.org/version/1.1"
            or data.get("feed_url") != f"{base}/research/feed.json?lang={lang}"
            or not isinstance(data.get("items"), list) or len(data["items"]) > 5):
        raise ValueError("Invalid research feed")
    prefix = base + ("/en" if lang == "en" else "") + "/research/"
    result = {}
    for item in data["items"]:
        if not isinstance(item, dict):
            raise ValueError("Invalid item")
        url, title = item.get("url"), item.get("title")
        if (not isinstance(url, str) or not url.startswith(prefix) or url != item.get("id")
                or len(url) > 2500 or url in result or item.get("language") not in ("fa", "en")
                or not isinstance(title, str) or not 1 <= len(title.strip()) <= 500):
            raise ValueError("Invalid article")
        encoded = url[len(prefix):]
        if not re.fullmatch(r"(?:[A-Za-z0-9-]|%[0-9A-Fa-f]{2})+", encoded):
            raise ValueError("Invalid article encoding")
        slug = unquote(encoded, errors="strict")
        if (not slug or len(slug) > 180 or slug.endswith("-") or "--" in slug
                or unicodedata.category(slug[0])[0] not in "LN"
                or any(c != "-" and unicodedata.category(c)[0] not in "LMN" for c in slug)):
            raise ValueError("Invalid article path")
        result[url] = " ".join(title.split())[:180]
    return result


async def latest(base, lang):
    if lang not in ("fa", "en"):
        raise ValueError("Unsupported language")
    url = f"{base}/research/feed.json?lang={lang}"
    for attempt in range(2):
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=4)) as client:
                async with client.get(url, allow_redirects=False) as response:
                    if response.status in (502, 503, 504):
                        raise aiohttp.ClientConnectionError("Temporary feed failure")
                    if response.status != 200 or response.content_type != "application/feed+json":
                        raise ValueError("Feed unavailable")
                    raw = bytearray()
                    async for chunk in response.content.iter_chunked(4096):
                        raw.extend(chunk)
                        if len(raw) > MAX_BYTES:
                            raise ValueError("Feed too large")
                    return parse_feed(raw, base, lang)
        except (aiohttp.ClientConnectionError, asyncio.TimeoutError):
            if attempt:
                raise
            await asyncio.sleep(0.25)
