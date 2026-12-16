"""Shared VIP feature and administrator guards."""
from telegram import Update

from signal_bot.services import bot_policy


async def _require_vip_feature(update: Update) -> bool:
    """Enforce private-chat, block and feature gates for every VIP command entry."""
    user = update.effective_user
    message = update.effective_message
    if not bot_policy.is_private(update):
        if message:
            await message.reply_text("برای مدیریت VIP فقط از گفت‌وگوی خصوصی با ربات استفاده کن.")
        return False
    if not user or bot_policy.is_blocked(user.id):
        return False

    from signal_bot.site.feature_controls import is_enabled
    if not is_enabled("bot.admin.vip"):
        if message:
            await message.reply_text("⏸ مدیریت اشتراک VIP در حال حاضر توسط مدیر غیرفعال شده است.")
        return False
    return True


def _admin_id(update: Update):
    """Use the same fail-closed membership-admin policy as conversation routing."""
    user = update.effective_user
    if not user or not bot_policy.can_manage_membership(user.id):
        return None
    return user.id
