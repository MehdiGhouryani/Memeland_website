"""Private chat entry points to public feeds and website-owned account pages."""
import asyncio
import logging
from html import escape

import aiohttp
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo

from signal_bot.services import bot_policy, market_quotes, research_feed, website_account

ACCOUNT_FA = "وضعیت و تاریخ انقضای Alpha Plus را پس از ورود به حساب سایت ببینید."
ACCOUNT_EN = "Sign in on the website to check your Alpha Plus status and expiry."


def account_keyboard(base, english=False, extra_rows=()):
    root = base + ("/en" if english else "")
    if website_account.enabled():
        return InlineKeyboardMarkup([
            [InlineKeyboardButton("Open MemeLand" if english else "ورود به میم‌لند",
                                  web_app=WebAppInfo(url=root))],
            [InlineKeyboardButton("Alpha Plus", web_app=WebAppInfo(
                url=root + "/market?channel=ALPHA_PLUS"))],
            *extra_rows,
        ])
    return InlineKeyboardMarkup([
        [InlineKeyboardButton("My account" if english else "حساب من در سایت", url=root + "/member")],
        [InlineKeyboardButton("Alpha Plus", url=root + "/market?channel=ALPHA_PLUS")],
        *extra_rows,
    ])


async def research_command(update, context):
    await _website(update, context, "research")


async def market_command(update, context):
    await _website(update, context, "market")


async def account_command(update, context):
    await _website(update, context, "account")


async def _website(update, context, section):
    user, message = update.effective_user, update.effective_message
    if not user or not message or not bot_policy.is_private(update) or bot_policy.is_blocked(user.id):
        return
    args = context.args or []
    if len(args) > 1 or (args and args[0] not in ("fa", "en")):
        await message.reply_text(f"/{section} fa  |  /{section} en")
        return
    lang = args[0] if args else "fa"
    english = lang == "en"
    market = section == "market"
    try:
        base = research_feed.origin(website=section != "research")
    except ValueError:
        base = None
    if not base:
        await message.reply_text("Website connection is offline." if english else "اتصال به سایت فعال نیست.")
        return
    if section == "account":
        text = (await website_account.summary(user.id, english)
                if website_account.enabled() else ACCOUNT_EN if english else ACCOUNT_FA)
        await message.reply_text(text,
                                 reply_markup=account_keyboard(base, english))
        return
    try:
        if market:
            articles = await research_feed.latest(base, lang, "market")
        else:
            articles = await research_feed.latest(base, lang)
    except (ValueError, RecursionError, aiohttp.ClientError, asyncio.TimeoutError) as error:
        logging.warning("WebsiteFeedUnavailable %s: %s", section, type(error).__name__)
        await message.reply_text("Feed temporarily unavailable." if english else "دریافت اطلاعات سایت فعلاً ممکن نیست.")
        return
    if market:
        heading = "Latest public calls" if english else "تازه‌ترین سیگنال‌های عمومی"
        button_text = "Public market" if english else "بازار عمومی"
    else:
        heading = "Latest research" if english else "تازه‌ترین پژوهش‌های میم‌لند"
        button_text = "All research" if english else "همهٔ پژوهش‌ها"
    lines = [f"<b>{heading}</b>"]
    if market and (snapshot := await market_quotes.summary()):
        lines.insert(0, snapshot)
    if not articles:
        lines.append("No published items yet." if english else "هنوز موردی منتشر نشده است.")
    for url, title in articles.items():
        lines.append(f'<a href="{escape(url)}">{escape(title)}</a>')
    directory = base + ("/en" if english else "") + "/" + section
    button = InlineKeyboardButton(button_text, url=directory)
    await message.reply_text("\n\n".join(lines), parse_mode="HTML", disable_web_page_preview=True,
                             reply_markup=InlineKeyboardMarkup([[button]]))
