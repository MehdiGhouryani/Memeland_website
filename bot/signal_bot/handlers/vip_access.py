"""Shared VIP feature and administrator guards."""
from telegram import Update

from signal_bot.services import bot_policy


async def _require_vip_feature(update: Update) -> bool:
    """Honor the central VIP kill switch for both callbacks and direct commands."""
    from signal_bot.site.feature_controls import is_enabled
    if is_enabled("bot.admin.vip"):
        return True
    message = update.effective_message
    if message:
        await message.reply_text("⏸ مدیریت اشتراک VIP در حال حاضر توسط مدیر غیرفعال شده است.")
    return False


def _admin_id(update: Update):
    """Use the same fail-closed membership-admin policy as conversation routing."""
    user = update.effective_user
    if not user or not bot_policy.can_manage_membership(user.id):
        return None
    return user.id
