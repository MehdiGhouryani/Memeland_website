"""Telegram account summary; no ranking or rewards."""
import os

from telegram import Update
from signal_bot.handlers.research import ACCOUNT_FA, account_keyboard
from signal_bot.services import research_feed, website_account, bot_policy
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.formatters.texts import profile_headline_text
from signal_bot.keyboards.keyboards import back_main_kb
from signal_bot.handlers.common import guard_callback


def profile_headline_kb():
    return back_main_kb()


async def profile_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    guard = await guard_callback(update, context)
    if guard is None:
        return
    q, user, _, _ = guard
    if q.data in ("menu_stats", "menu_profile", "menu_profile_details"):
        if os.getenv("MEMELAND_WEBSITE_ORIGIN", "").strip():
            try:
                base = research_feed.origin(website=True)
            except ValueError:
                base = None
            keyboard = profile_headline_kb()
            text = ACCOUNT_FA if base else "اتصال به حساب سایت فعلاً ممکن نیست."
            if base and website_account.enabled():
                if not bot_policy.is_private(update) or bot_policy.is_blocked(user.id):
                    return
                text = await website_account.summary(user.id)
            await q.edit_message_text(
                text,
                reply_markup=account_keyboard(base, extra_rows=keyboard.inline_keyboard) if base else keyboard,
            )
            return
        await q.edit_message_text(
            profile_headline_text(user.id),
            reply_markup=profile_headline_kb(),
            parse_mode=ParseMode.HTML,
        )

