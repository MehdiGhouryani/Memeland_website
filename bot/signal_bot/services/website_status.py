"""Read-only website checks shared by the VPS tool and owner command."""
import asyncio
import json

import aiohttp

from signal_bot.services import research_feed


async def _health(base, path, expected):
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=4)) as client:
        async with client.get(base + path, allow_redirects=False) as response:
            if response.status != 200 or response.content_type != "application/json":
                raise ValueError("Unexpected health response")
            body = bytearray()
            async for chunk in response.content.iter_chunked(1024):
                body.extend(chunk)
                if len(body) > 4096:
                    raise ValueError("Oversized health response")
            data = json.loads(body.decode("utf-8"))
            if (not isinstance(data, dict) or data.get("service") != "memeland-website"
                    or data.get("status") != expected):
                raise ValueError("Unexpected service or status")


async def _probe(name, request):
    try:
        items = await asyncio.wait_for(request, timeout=10)
        return True, f"OK {name}" + (f" ({len(items)})" if items is not None else "")
    except asyncio.TimeoutError:
        reason = "timeout"
    except aiohttp.ClientError:
        reason = "connection or upstream failure"
    except (ValueError, RecursionError):
        reason = "unexpected response"
    return False, f"FAIL {name} - {reason}"


async def check():
    try:
        base = research_feed.origin(website=True)
    except ValueError:
        return False, "FAIL MEMELAND_WEBSITE_ORIGIN invalid"
    if not base:
        return False, "FAIL MEMELAND_WEBSITE_ORIGIN unset"
    checks = [
        _probe("health", _health(base, "/api/health", "ok")),
        _probe("ready", _health(base, "/api/health/ready", "ready")),
    ]
    for section in ("research", "market"):
        for lang in ("fa", "en"):
            checks.append(_probe(f"{section}/{lang}", research_feed.latest(base, lang, section)))
    results = await asyncio.gather(*checks)
    return all(ok for ok, _ in results), "\n".join(line for _, line in results)
