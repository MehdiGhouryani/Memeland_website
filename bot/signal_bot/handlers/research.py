"""Public website research in private Telegram chats."""
import asyncio
import logging
from html import escape

import aiohttp
from telegram import InlineKeyboardButton, InlineKeyboardMarkup

from signal_bot.services import bot_policy, research_feed


async def research_command(update, context):
    user, message = update.effective_user, update.effective_message
    if not user or not message or not bot_policy.is_private(update) or bot_policy.is_blocked(user.id):
        return
    args = context.args or []
    if len(args) > 1 or (args and args[0] not in ("fa", "en")):
        await message.reply_text("/research fa  |  /research en")
        return
    lang = args[0] if args else "fa"
    english = lang == "en"
    try:
        base = research_feed.origin()
        if not base:
            await message.reply_text("Research is offline." if english else "اتصال به پژوهش‌های سایت فعال نیست.")
            return
        articles = await research_feed.latest(base, lang)
    except (ValueError, RecursionError, aiohttp.ClientError, asyncio.TimeoutError) as error:
        logging.warning("ResearchFeedUnavailable: %s", type(error).__name__)
        await message.reply_text("Research is temporarily unavailable." if english else "دریافت پژوهش‌ها فعلاً ممکن نیست.")
        return
    if not articles:
        await message.reply_text("No published research yet." if english else "هنوز پژوهشی منتشر نشده است.")
        return
    heading = "Latest research" if english else "تازه‌ترین پژوهش‌های میم‌لند"
    lines = [f"<b>{heading}</b>"]
    for url, title in articles.items():
        lines.append(f'<a href="{escape(url)}">{escape(title)}</a>')
    directory = base + ("/en" if english else "") + "/research"
    button = InlineKeyboardButton("All research" if english else "همهٔ پژوهش‌ها", url=directory)
    await message.reply_text("\n\n".join(lines), parse_mode="HTML", disable_web_page_preview=True,
                             reply_markup=InlineKeyboardMarkup([[button]]))
