"""Shared VIP feature and administrator guards."""
from telegram import Update

from signal_bot.config import settings
from signal_bot.site import auth as site_auth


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
    """اعتبارسنجی با همان فهرست مدیران مشترک بات و وب‌اپ."""
    user = update.effective_user
    if not user:
        return None
    try:
        allowed_admins = site_auth.get_admin_ids()
    except Exception:
        # در صورت خرابی یکی از دیتابیس‌ها، فقط سوپرادمین ENV مجاز بماند.
        allowed_admins = settings.ADMIN_IDS
    return user.id if user.id in allowed_admins else None
