"""Telegram command handlers for manual VIP membership operations."""
from telegram import Update
from telegram.ext import ContextTypes

from signal_bot.site import vip
from signal_bot.services import vip_group, website_sync
from signal_bot.logger import logger
from signal_bot.handlers.vip_access import _admin_id, _require_vip_feature, _clear_pending_vip_input
from signal_bot.handlers.vip_views import membership_label as _membership_label


async def _begin_vip_command(update, context):
    if not await _require_vip_feature(update):
        return None

    admin_id = _admin_id(update)
    if admin_id is None:
        await update.effective_message.reply_text("⛔️ دسترسی فقط برای ادمین سامانه.")
        return None
    _clear_pending_vip_input(context)
    return admin_id


async def vip_grant(update: Update, context: ContextTypes.DEFAULT_TYPE):
    admin_id = await _begin_vip_command(update, context)
    if admin_id is None:
        return
    if len(context.args or []) != 2:
        await update.effective_message.reply_text("فرمت: /vip_grant <telegram_id> <days>")
        return
    try:
        telegram_id, days = int(context.args[0]), int(context.args[1])
        if not 0 < telegram_id <= 2**63 - 1:
            raise ValueError("شناسه تلگرام نامعتبر است.")
        if website_sync.enabled():
            return await website_sync.change_vip(admin_id, telegram_id, "grant", update.effective_message, days)
        item = vip.grant(telegram_id, days, granted_by=admin_id,
                         message_id=getattr(update.effective_message, "message_id", None))
    except (TypeError, ValueError) as exc:
        await update.effective_message.reply_text(f"⚠️ {exc}")
        return
    except Exception:
        logger.exception("VipGrantFailed")
        await update.effective_message.reply_text("❌ خطای داخلی هنگام اعطای اشتراک؛ جزئیات در لاگ ثبت شد.")
        return
    group_status = await vip_group.issue_invite(context.bot, item)
    suffix = {
        "sent": " لینک دعوت تک‌مصرف برای کاربر ارسال شد.",
        "failed": " عضویت فعال است، اما ارسال لینک دعوت ناموفق بود و جاب دوباره تلاش می‌کند.",
        "disabled": "",
    }.get(group_status, "")
    await update.effective_message.reply_text(
        f"✅ عضویت VIP اعطا شد — شناسه: {telegram_id} — {_membership_label(item)}{suffix}"
    )


async def vip_extend(update: Update, context: ContextTypes.DEFAULT_TYPE):
    admin_id = await _begin_vip_command(update, context)
    if admin_id is None:
        return
    if len(context.args or []) != 2:
        await update.effective_message.reply_text("فرمت: /vip_extend <telegram_id> <days>")
        return
    try:
        telegram_id, days = int(context.args[0]), int(context.args[1])
        if not 0 < telegram_id <= 2**63 - 1:
            raise ValueError("شناسه تلگرام نامعتبر است.")
        if website_sync.enabled():
            return await website_sync.change_vip(admin_id, telegram_id, "extend", update.effective_message, days)
        item = vip.extend(telegram_id, days, granted_by=admin_id,
                         message_id=getattr(update.effective_message, "message_id", None))
    except (TypeError, ValueError) as exc:
        await update.effective_message.reply_text(f"⚠️ {exc}")
        return
    except Exception:
        logger.exception("VipExtendFailed")
        await update.effective_message.reply_text("❌ خطای داخلی هنگام تمدید اشتراک؛ جزئیات در لاگ ثبت شد.")
        return
    group_status = await vip_group.issue_invite(context.bot, item)
    suffix = {
        "sent": " لینک دعوت تک‌مصرف جدید ارسال شد.",
        "failed": " تمدید ثبت شد، اما ارسال لینک دعوت ناموفق بود و جاب دوباره تلاش می‌کند.",
        "disabled": "",
    }.get(group_status, "")
    await update.effective_message.reply_text(
        f"✅ عضویت VIP تمدید شد — شناسه: {telegram_id} — {_membership_label(item)}{suffix}"
    )


async def vip_revoke(update: Update, context: ContextTypes.DEFAULT_TYPE):
    admin_id = await _begin_vip_command(update, context)
    if admin_id is None:
        return
    if len(context.args or []) != 1:
        await update.effective_message.reply_text("فرمت: /vip_revoke <telegram_id>")
        return
    try:
        telegram_id = int(context.args[0])
        if not 0 < telegram_id <= 2**63 - 1:
            raise ValueError("شناسه تلگرام نامعتبر است.")
        if website_sync.enabled():
            return await website_sync.change_vip(admin_id, telegram_id, "revoke", update.effective_message)
        item = vip.revoke(telegram_id, granted_by=admin_id, reason="manual revoke via Telegram",
                          message_id=getattr(update.effective_message, "message_id", None))
    except (TypeError, ValueError) as exc:
        await update.effective_message.reply_text(f"⚠️ {exc}")
        return
    except Exception:
        logger.exception("VipRevokeFailed")
        await update.effective_message.reply_text("❌ خطای داخلی هنگام لغو اشتراک؛ جزئیات در لاگ ثبت شد.")
        return
    group_status = await vip_group.remove_membership(context.bot, item)
    suffix = " کاربر از گروه خارج شد." if group_status == "removed" else (
        " خروج گروهی ناموفق بود و جاب دوباره تلاش می‌کند."
        if group_status == "failed" else ""
    )
    await update.effective_message.reply_text(
        f"✅ عضویت VIP کاربر {telegram_id} لغو شد.{suffix}"
    )


async def vip_list(update: Update, context: ContextTypes.DEFAULT_TYPE):
    admin_id = await _begin_vip_command(update, context)
    if admin_id is None:
        return
    try:
        items = vip.list_active()
    except Exception:
        logger.exception("VipListFailed")
        await update.effective_message.reply_text("❌ دریافت فهرست VIP با خطا مواجه شد؛ جزئیات در لاگ ثبت شد.")
        return
    if not items:
        await update.effective_message.reply_text("در حال حاضر عضویت VIP فعالی وجود ندارد.")
        return

    lines = ["👑 عضویت‌های فعال VIP", "━━━━━━━━━━━━━━━━━━"]
    for item in items[:35]:
        lines.append(f"• {item['telegram_id']} — {_membership_label(item)}")
    if len(items) > 35:
        lines.append(f"و {len(items) - 35} عضویت دیگر در فهرست وجود دارد.")
    await update.effective_message.reply_text("\n".join(lines))



async def vip_invite(update: Update, context: ContextTypes.DEFAULT_TYPE):
    admin_id = await _begin_vip_command(update, context)
    if admin_id is None:
        return
    if len(context.args or []) != 1:
        await update.effective_message.reply_text("فرمت: /vip_invite <telegram_id>")
        return
    try:
        telegram_id = int(context.args[0])
        if not 0 < telegram_id <= 2**63 - 1:
            raise ValueError("شناسه تلگرام نامعتبر است.")
        item = vip.get_active(telegram_id)
        if not item:
            await update.effective_message.reply_text("برای این کاربر عضویت VIP فعالی پیدا نشد.")
            return
    except (TypeError, ValueError) as exc:
        await update.effective_message.reply_text(f"⚠️ {exc}")
        return
    except Exception:
        logger.exception("VipInviteLookupFailed")
        await update.effective_message.reply_text("❌ دریافت عضویت با خطا مواجه شد؛ جزئیات در لاگ ثبت شد.")
        return

    result = await vip_group.issue_invite(context.bot, item, force=True)
    messages = {
        "sent": "✅ لینک دعوت تازه به‌صورت خصوصی ارسال شد.",
        "already_member": "✅ کاربر همین حالا عضو گروه VIP است؛ لینک تازه لازم نیست.",
        "disabled": "⚠️ شناسه گروه VIP تنظیم نشده است.",
        "failed": "❌ عملیات دعوت ناموفق بود؛ خطا در لاگ ثبت شد.",
        "inactive": "⚠️ این دوره‌ی عضویت دیگر فعال نیست.",
        "already_sent": "ℹ️ لینک معتبر قبلی از قبل ارسال شده است.",
    }
    await update.effective_message.reply_text(messages.get(result, "عملیات دعوت انجام نشد."))


async def vip_repair(update, context):
    message = update.effective_message
    if not website_sync.enabled() or message.chat.type != "private":
        return
    actor = await _begin_vip_command(update, context)
    if not actor:
        return
    if len(context.args) != 1 or not context.args[0].isascii() or not context.args[0].isdigit():
        await message.reply_text("/vip_repair TELEGRAM_ID")
        return
    source = f"repair:{message.chat_id}:{message.message_id}"
    try:
        await website_sync.request("repair", actor=str(actor), target=context.args[0],
                                   operation=website_sync.operation(actor, source))
    except website_sync.Refused as error:
        await message.reply_text(str(error))
        return
    await message.reply_text("همگام‌سازی دوباره در صف قرار گرفت. تاریخ اشتراک سایت تغییری نکرد.")


async def vip_diff(update, context):
    from signal_bot.services import website_account
    actor = await _begin_vip_command(update, context)
    if not actor or not website_sync.enabled():
        return
    cursor = context.args[0] if context.args else ""
    if len(context.args) > 1 or (cursor and not (cursor.isascii() and cursor.isdigit())):
        await update.effective_message.reply_text("/vip_diff [ID]")
        return
    try:
        page = await website_sync.request("report", owner=str(actor), local=vip.projection_ids(cursor),
                                          **({"cursor": cursor} if cursor else {}))
    except website_sync.Refused as error:
        await update.effective_message.reply_text(str(error))
        return
    lines = []
    for item in page["items"]:
        uid = item["target"]
        local, expiry = vip.membership_snapshot(int(uid))
        if local == item["active"]:
            if not local or expiry == website_account.expiration(item):
                continue
            reason = "اختلاف تاریخ انقضا"
        elif item["active"]:
            reason = "فقط سایت فعال است"
        else:
            reason = ("تعلیق سایت" if item["suspended"] else "لغوشده در سایت" if item["revoked"]
                      else "منقضی در سایت" if item["expired"] else "فقط ربات فعال است")
        lines.append(f"{uid} · {reason}")
    lines.insert(0, f"بررسی {len(page['items'])} حساب · {len(lines)} مغایرت")
    if page["next"]:
        lines.append("/vip_diff " + page["next"])
    await update.effective_message.reply_text("\n".join(lines))
