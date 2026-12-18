"""Read only the website's shared USD snapshot. Feed delivery is independent."""
import asyncio
import math
import os
import time

import aiohttp


def format_snapshot(data, now):
    if not isinstance(data, dict) or data.get("stale") is not False:
        return ""
    at = data.get("at")
    if type(at) is not int or not -30000 <= now * 1000 - at < 300000:
        return ""
    prices = data.get("prices")
    if not isinstance(prices, dict):
        return ""
    lines = []
    for ticker in ("BTC", "ETH", "SOL"):
        price = prices.get(ticker)
        if type(price) not in (float, int) or not 0 < price < 1e12 or not math.isfinite(price):
            return ""
        lines.append(f"{ticker}  ${price:,.2f}")
    stamp = time.strftime("%H:%M UTC", time.gmtime(at / 1000))
    return "\n".join(lines + [f'<a href="https://www.coinlore.com/">CoinLore</a> · {stamp}'])


async def summary():
    port = os.getenv("MINI_WEBSITE_PORT")
    if not port:
        return ""
    try:
        url = f"http://127.0.0.1:{int(port)}/api/market/quotes"
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=2)) as session:
            async with session.get(url, allow_redirects=False) as response:
                if response.status == 200:
                    return format_snapshot(await response.json(), time.time())
    except (ValueError, aiohttp.ClientError, asyncio.TimeoutError, OverflowError):
        pass
    return ""
