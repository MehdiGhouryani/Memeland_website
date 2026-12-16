"""Report approved signal delivery separately from local review and image upload."""
import logging

from signal_bot.db import signals_repo, users_repo
from signal_bot.services import image_upload, site_sync


async def deliver_approval(bot, signal_id):
    # The approval transaction already saved a create event. An upload or
    # immediate delivery failure must not undo the decision or report success.
    try:
        row = signals_repo.get_signal_owner(signal_id)
        if not row:
            return "سیگنال دیگر برای انتقال موجود نیست."
        uid, coin, direction, photo_id, kind, description, channel, risk = row
        photo_url = None
        if photo_id:
            try:
                photo_url = await image_upload.upload_telegram_photo(bot, photo_id, signal_id)
            except Exception:
                logging.exception("Signal image upload failed for %s", signal_id)
        delivered = await site_sync.push_signal_created(
            bot_signal_id=signal_id, owner_telegram_id=uid, coin=coin, direction=direction,
            signal_type=kind, note=description or "", photo_url=photo_url, channel=channel,
            caller_name=users_repo.get_full_name(uid), risk_level=risk or "low",
        )
    except Exception:
        logging.exception("Immediate signal delivery failed for %s", signal_id)
        return "تحویل به پایگاه قدیمی تأیید نشد. وضعیت صف را با /sync_all بررسی کن."
    status = "تحویل به پایگاه قدیمی تأیید شد." if delivered else "تحویل به پایگاه قدیمی هنوز تأیید نشده است."
    if photo_id and not photo_url:
        status += " تصویر منتقل نشد."
    return status
