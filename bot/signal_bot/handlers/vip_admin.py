"""Telegram VIP administration panel callbacks and text workflows."""
from telegram import InlineKeyboardMarkup
from telegram.constants import ParseMode

from signal_bot.site import vip
from signal_bot.services import vip_group, conversation_state, website_sync
from signal_bot.logger import logger
from signal_bot.keyboards.keyboards import btn
from signal_bot.handlers.vip_access import _admin_id, _clear_pending_vip_input
from signal_bot.handlers.vip_views import (
    VIP_STATUS_LABELS as _VIP_STATUS_LABELS,
    membership_label as _membership_label,
    build_admin_vip_view,
    build_admin_vip_detail,
)


# ── پنل یکپارچه‌ی مدیریت اشتراک VIP در بات ──────────────────────────────


def _parse_period(data, prefix):
    """Require both the account and the exact period rendered by the panel."""
    if not isinstance(data, str) or not data.startswith(prefix):
        return None
    parts = data[len(prefix):].split("_")
    if len(parts) != 2:
        return None
    uid, mid = (_parse_vip_callback_int(raw, "") for raw in parts)
    return (uid, mid) if uid and mid else None


async def _selected_period(q, data, prefix):
    pair = _parse_period(data, prefix)
    if pair:
        uid, mid = pair
        try:
            active = vip.get_active(uid)
        except Exception:
            logger.exception("VipPanelLookupFailed")
            await q.message.reply_text("بررسی دوره ناموفق بود. دوباره تلاش کن.")
            return None
        if active and active["id"] == mid:
            return active
    await q.message.reply_text("این دکمه قدیمی یا نامعتبر است. فهرست را تازه کن.")
    return None


def _vip_cancel_markup():
    return InlineKeyboardMarkup([[btn("لغو و بازگشت", "adm_vip")]])


def _parse_vip_callback_int(data, prefix, maximum=2**63 - 1):
    """خواندن امن شناسه/صفحه از callback_data ورودی تلگرام."""
    if not isinstance(data, str) or not data.startswith(prefix):
        return None
    raw = data[len(prefix):]
    if not raw or not raw.isascii() or not raw.isdigit() or len(raw) > 19:
        return None
    value = int(raw)
    return value if 1 <= value <= maximum else None


async def _show_admin_vip_list(q, context, *, status=None, query=None, page=None):
    if status is not None:
        context.chat_data["vip_admin_status"] = status
    if query is not None:
        context.chat_data["vip_admin_query"] = query
    if page is not None:
        context.chat_data["vip_admin_page"] = page
    status = context.chat_data.get("vip_admin_status", "all")
    query = context.chat_data.get("vip_admin_query", "")
    page = context.chat_data.get("vip_admin_page", 1)
    try:
        text, keyboard = build_admin_vip_view(status, query, page)
    except ValueError as error:
        await q.message.reply_text(str(error))
        return
    except Exception:
        logger.exception("VipAdminListFailed")
        await q.message.reply_text("❌ دریافت فهرست VIP ناموفق بود.")
        return
    await q.edit_message_text(text, reply_markup=keyboard, parse_mode=ParseMode.HTML)


async def vip_admin_callback(update, context, q, user, data):
    """مسیریاب callbackهای پنل VIP؛ مجوز فقط برای مدیر سامانه است."""
    if _admin_id(update) is None:
        await q.message.reply_text("⛔️ دسترسی مدیریت VIP ندارید.")
        return

    # Any panel navigation/action must close an unfinished VIP text form first.
    _clear_pending_vip_input(context)

    if data == "adm_vip":
        # دکمه‌ی بازگشت/لغو باید مرحله‌ی ورودی جاری را هم پاک کند؛ وگرنه
        # متن بعدی ادمین ممکن است ناخواسته به‌عنوان days یا Telegram ID مصرف شود.
        await _show_admin_vip_list(q, context, page=1)
    elif data.startswith("adm_vip_status_"):
        status = data[len("adm_vip_status_"):]
        if status not in _VIP_STATUS_LABELS:
            await q.message.reply_text("فیلتر وضعیت نامعتبر است.")
            return
        await _show_admin_vip_list(q, context, status=status, page=1)
    elif data == "adm_vip_clear":
        await _show_admin_vip_list(q, context, query="", page=1)
    elif data.startswith("adm_vip_page_"):
        page = _parse_vip_callback_int(data, "adm_vip_page_", maximum=2**31 - 1)
        if page is None:
            await q.message.reply_text("شماره صفحه نامعتبر است.")
            return
        await _show_admin_vip_list(q, context, page=page)
    elif data == "adm_vip_grant":
        conversation_state.start(context.chat_data, "vip_grant_input")
        await q.edit_message_text(
            "<b>➕ اعطای اشتراک VIP</b>\nشناسه تلگرام و تعداد روز را با فاصله بفرست.\n"
            "نمونه: <code>123456789 30</code>",
            reply_markup=_vip_cancel_markup(), parse_mode=ParseMode.HTML,
        )
    elif data == "adm_vip_search":
        conversation_state.start(context.chat_data, "vip_search_input")
        await q.edit_message_text(
            "<b>🔎 جست‌وجوی عضو VIP</b>\nشناسه عددی تلگرام را بفرست.",
            reply_markup=_vip_cancel_markup(), parse_mode=ParseMode.HTML,
        )
    elif data.startswith("adm_vip_detail_"):
        membership_id = _parse_vip_callback_int(data, "adm_vip_detail_")
        if membership_id is None:
            await q.message.reply_text("شناسه‌ی دوره نامعتبر است.")
            return
        try:
            text, keyboard = build_admin_vip_detail(membership_id)
        except ValueError as error:
            await q.message.reply_text(str(error))
            return
        await q.edit_message_text(text, reply_markup=keyboard, parse_mode=ParseMode.HTML)
    elif data.startswith("adm_vip_extend_"):
        item = await _selected_period(q, data, "adm_vip_extend_")
        if not item:
            return
        target_id = item["telegram_id"]
        conversation_state.start(
            context.chat_data, "vip_extend_input", vip_target_id=target_id, vip_period_id=item["id"],
        )
        await q.edit_message_text(
            f"<b>➕ تمدید اشتراک</b>\nشناسه کاربر: <code>{target_id}</code>\n"
            f"دوره #{item['id']} — تعداد روز اضافه را بفرست.",
            reply_markup=_vip_cancel_markup(), parse_mode=ParseMode.HTML,
        )
    elif data.startswith("adm_vip_revoke_yes_"):
        confirmation = _parse_period(data, "adm_vip_revoke_yes_")
        if confirmation is None:
            await q.message.reply_text("تأیید لغو نامعتبر یا قدیمی است.")
            return
        target_id, expected_membership_id = confirmation
        try:
            if website_sync.enabled():
                return await website_sync.change_vip(user.id, target_id, "revoke", q.message,
                                                     period=expected_membership_id, callback=q.id)
            item = vip.revoke(
                target_id,
                granted_by=user.id,
                reason="manual revoke via VIP admin panel",
                expected_membership_id=expected_membership_id,
            )
        except ValueError as error:
            logger.info(
                "VipPanelRevokeRejected: uid=%s membership=%s actor=%s reason=%s",
                target_id, expected_membership_id, user.id, error,
            )
            await q.message.reply_text(
                "⚠️ این تأیید منقضی شده یا دوره عضویت تغییر کرده است. فهرست را تازه کن.",
            )
            return
        except Exception:
            logger.exception("VipPanelRevokeFailed")
            await q.message.reply_text("لغو ناموفق بود؛ خطا در لاگ ثبت شد.")
            return
        try:
            result = await vip_group.remove_membership(context.bot, item)
        except Exception:
            logger.exception("VipPanelRevokeGroupRemovalFailed")
            result = "failed"
        note = "خروج از گروه انجام شد." if result == "removed" else (
            "خروج گروهی در صف تلاش مجدد قرار گرفت." if result == "failed"
            else "وضعیت گروه نیاز به اقدام دیگری ندارد."
        )
        await _show_admin_vip_list(q, context, page=1)
        await context.bot.send_message(
            chat_id=q.message.chat_id,
            text=f"✅ اشتراک VIP کاربر <code>{target_id}</code> لغو شد. {note}",
            parse_mode=ParseMode.HTML,
        )
    elif data.startswith("adm_vip_revoke_"):
        item = await _selected_period(q, data, "adm_vip_revoke_")
        if not item:
            return
        target_id, membership_id = item["telegram_id"], item["id"]
        await q.edit_message_text(
            f"⚠️ <b>لغو اشتراک VIP</b>\n"
            f"کاربر <code>{target_id}</code> · دوره <code>#{membership_id}</code>\n"
            "مطمئنی همین دوره لغو شود؟",
            reply_markup=InlineKeyboardMarkup([[
                btn(
                    "✅ بله، لغو شود",
                    f"adm_vip_revoke_yes_{target_id}_{membership_id}",
                ),
                btn("انصراف", "adm_vip"),
            ]]),
            parse_mode=ParseMode.HTML,
        )
    elif data.startswith("adm_vip_invite_"):
        item = await _selected_period(q, data, "adm_vip_invite_")
        if not item:
            return
        try:
            result = await vip_group.issue_invite(context.bot, item, force=True)
            messages = {
                "sent": "✅ لینک دعوت تازه به‌صورت خصوصی ارسال شد.",
                "already_member": "✅ کاربر هم‌اکنون عضو گروه VIP است.",
                "disabled": "⚠️ شناسه گروه VIP تنظیم نشده است.",
                "failed": "❌ دعوت تازه ارسال نشد. وضعیت دوره و لینک قبلی را بررسی کن.",
                "inactive": "⚠️ عضویت دیگر فعال نیست.",
                "already_sent": "ℹ️ لینک دعوت معتبر قبلی از قبل ارسال شده است.",
            }
            await q.message.reply_text(messages.get(result, "عملیات انجام شد."))
        except Exception:
            logger.exception("VipPanelInviteFailed")
            await q.message.reply_text("عملیات دعوت ناموفق بود. دوباره تلاش کن.")


async def handle_step_vip_grant(update, context, user, text):
    if not conversation_state.is_active(context.chat_data, "vip_grant_input"):
        conversation_state.finish(context.chat_data)
        await update.message.reply_text("این مرحله منقضی شده؛ دوباره از پنل شروع کن.")
        return
    admin_id = _admin_id(update)
    if admin_id is None:
        conversation_state.finish(context.chat_data)
        await update.message.reply_text("⛔️ دسترسی مدیریت VIP ندارید.")
        return
    parts = text.split()
    if len(parts) != 2:
        await update.message.reply_text("فرمت درست: شناسه تلگرام و تعداد روز؛ نمونه: 123456789 30")
        return
    try:
        telegram_id, days = int(parts[0]), int(parts[1])
        if website_sync.enabled():
            _clear_pending_vip_input(context)
            return await website_sync.change_vip(admin_id, telegram_id, "grant", update.message, days)
        item = vip.grant(telegram_id, days, granted_by=admin_id,
                         message_id=getattr(update.message, "message_id", None))
    except (TypeError, ValueError) as error:
        await update.message.reply_text(f"⚠️ {error}")
        return
    except Exception:
        logger.exception("VipPanelGrantFailed")
        await update.message.reply_text("❌ اعطای اشتراک انجام نشد؛ جزئیات در لاگ ثبت شد.")
        return
    _clear_pending_vip_input(context)
    invite_result = await vip_group.issue_invite(context.bot, item)
    suffix = " لینک دعوت برای کاربر ارسال شد." if invite_result == "sent" else (
        " ارسال دعوت ناموفق بود؛ جاب بعداً تلاش می‌کند." if invite_result == "failed" else ""
    )
    await update.message.reply_text(
        f"✅ اشتراک VIP برای {telegram_id} ثبت شد. {_membership_label(item)}{suffix}",
        reply_markup=_vip_cancel_markup(),
    )


async def handle_step_vip_extend(update, context, user, text):
    if not conversation_state.is_active(context.chat_data, "vip_extend_input"):
        conversation_state.finish(context.chat_data)
        await update.message.reply_text("این مرحله منقضی شده؛ دوباره از پنل شروع کن.")
        return
    admin_id = _admin_id(update)
    if admin_id is None:
        conversation_state.finish(context.chat_data)
        context.chat_data.pop("vip_target_id", None)
        context.chat_data.pop("vip_period_id", None)
        await update.message.reply_text("⛔️ دسترسی مدیریت VIP ندارید.")
        return
    target_id = context.chat_data.get("vip_target_id")
    period_id = context.chat_data.get("vip_period_id")
    if not target_id or not period_id:
        conversation_state.finish(context.chat_data)
        context.chat_data.pop("vip_target_id", None)
        context.chat_data.pop("vip_period_id", None)
        await update.message.reply_text("شناسه کاربر برای تمدید موجود نیست؛ دوباره از فهرست انتخاب کن.")
        return
    try:
        days = int(text)
        if website_sync.enabled():
            _clear_pending_vip_input(context)
            return await website_sync.change_vip(admin_id, int(target_id), "extend", update.message,
                                                 days, period=period_id)
        item = vip.extend(int(target_id), days, granted_by=admin_id,
                          expected_membership_id=period_id,
                          message_id=getattr(update.message, "message_id", None))
    except vip.MembershipChanged as error:
        _clear_pending_vip_input(context)
        await update.message.reply_text(str(error), reply_markup=_vip_cancel_markup())
        return
    except (TypeError, ValueError) as error:
        await update.message.reply_text(f"⚠️ {error}")
        return
    except Exception:
        logger.exception("VipPanelExtendFailed")
        await update.message.reply_text("❌ تمدید اشتراک انجام نشد؛ جزئیات در لاگ ثبت شد.")
        return
    _clear_pending_vip_input(context)
    invite_result = await vip_group.issue_invite(context.bot, item)
    suffix = " لینک دعوت تازه ارسال شد." if invite_result == "sent" else (
        " ارسال دعوت ناموفق بود؛ جاب دوباره تلاش می‌کند." if invite_result == "failed" else ""
    )
    await update.message.reply_text(
        f"✅ اشتراک VIP کاربر {target_id} تمدید شد. {_membership_label(item)}{suffix}",
        reply_markup=_vip_cancel_markup(),
    )


async def handle_step_vip_search(update, context, user, text):
    if not conversation_state.is_active(context.chat_data, "vip_search_input"):
        conversation_state.finish(context.chat_data)
        await update.message.reply_text("این مرحله منقضی شده؛ دوباره از پنل شروع کن.")
        return
    if _admin_id(update) is None:
        conversation_state.finish(context.chat_data)
        context.chat_data.pop("vip_target_id", None)
        context.chat_data.pop("vip_period_id", None)
        await update.message.reply_text("⛔️ دسترسی مدیریت VIP ندارید.")
        return
    query = text.strip()
    if not query.isdecimal() or len(query) > 32:
        await update.message.reply_text("فقط شناسه عددی تلگرام را بفرست.")
        return
    conversation_state.finish(context.chat_data)
    context.chat_data["vip_admin_query"] = query
    context.chat_data["vip_admin_page"] = 1
    body, keyboard = build_admin_vip_view(
        context.chat_data.get("vip_admin_status", "all"), query, 1
    )
    await update.message.reply_text(body, reply_markup=keyboard, parse_mode=ParseMode.HTML)
