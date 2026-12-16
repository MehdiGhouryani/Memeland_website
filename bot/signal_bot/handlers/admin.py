"""
دامنه ادمین: پنل مدیریت، تایید سیگنال‌ها، ثبت نتیجه، مدیریت متن واترمارک و لاگ‌های فشرده
"""
import secrets
from datetime import datetime, timedelta

from telegram import Update, InlineKeyboardMarkup
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import (
    SEP, ADMIN_IDS, RESULT_LABEL, CHANNEL_ID, SIGNAL_TYPE_LABELS
)
from signal_bot.db import users_repo, signals_repo, staff_repo, broadcast_repo
from signal_bot.services import access, results, site_sync, image_upload, conversation_state
from signal_bot.site import auth as site_auth
from signal_bot.services.notify import safe_send_message, safe_send_photo
from signal_bot.keyboards.keyboards import (
    admin_kb, back_main_kb, approve_reject_kb, signal_result_kb, user_manage_kb, btn
)
from signal_bot.handlers.common import guard_callback
from signal_bot.handlers import admin_features, admin_signals
from signal_bot.logger import logger
from signal_bot.utils import esc


async def admin_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    guard = await guard_callback(update, context)
    if guard is None:
        return
    q, user, is_admin, is_vip_helper = guard
    data = q.data
    can_review = is_admin or is_vip_helper

    # مدیریت اشتراک VIP در همان سرویس مشترک وب‌اپ؛ callbackهای آن از adm_.* عبور می‌کنند.
    if data == "adm_vip" or data.startswith("adm_vip_"):
        from signal_bot.handlers import vip as vip_handlers
        await vip_handlers.vip_admin_callback(update, context, q, user, data)
        return

    # تنظیم دکمه‌ها و قابلیت‌ها: مخصوص شناسه‌های محیطی ADMIN_IDS، نه staff admin.
    if await admin_features.handle_callback(q, user, data):
        return

    if data.startswith("adm_section_"):
        if not is_admin:
            return
        section = data[len("adm_section_"):]
        section_content = {
            "signals": (
                "📡 <b>مدیریت سیگنال‌ها</b>\nتأیید و رد، ثبت نتیجه و اصلاح نتیجه‌ی سیگنال‌ها.",
            ),
            "members": (
                "👥 <b>کاربران و اشتراک‌ها</b>\nمدیریت کاربران، نقش‌ها و اشتراک VIP.",
            ),
            "reports": (
                "📊 <b>گزارش‌ها</b>\nآمار سامانه.",
            ),
            "operations": (
                "📢 <b>اطلاع‌رسانی</b>\nپیام همگانی با تأیید مدیر.",
            ),
        }
        if section not in section_content:
            await q.answer("بخش پنل نامعتبر است.", show_alert=True)
            return
        from signal_bot.keyboards.keyboards import admin_section_kb
        await q.edit_message_text(
            section_content[section][0],
            reply_markup=admin_section_kb(section),
            parse_mode=ParseMode.HTML,
        )

    elif data == "menu_admin":
        if not is_admin:
            await q.answer("⛔️ دسترسی ندارید!", show_alert=True)
            return
        total_users  = users_repo.count_users()
        pending_sigs = signals_repo.count_pending_signals()
        await q.edit_message_text(
            f"<b>⚙️  پنل مدیریت</b>\n{SEP}\n\n"
            f"👥  کاربران: <b>{total_users}</b>\n"
            f"⏳  سیگنال در انتظار: <b>{pending_sigs}</b>\n"
            f"{SEP}",
            reply_markup=admin_kb(), parse_mode=ParseMode.HTML
        )

    elif data == "adm_help":
        if not is_admin:
            return
        await q.edit_message_text(
            f"<b>❓  راهنمای پنل ادمین</b>\n{SEP}\n\n"
            f"📋 <b>در انتظار</b> — تأیید/رد سیگنال (Admin + VIP Helper)\n"
            f"🎯 <b>ثبت نتیجه</b> — برد/باخت سیگنال‌های تأییدشده\n"
            f"📢 <b>همگانی</b> — پیش‌نمایش و تأیید صریح قبل از ارسال به کاربران\n"
            f"📊 <b>آمار</b> — کاربر/سیگنال/VIP Helper\n"
            f"👥 <b>کاربران</b> — جست‌وجو → بلاک/VIP Helper\n"
            f"👑 <b>مدیریت اشتراک VIP</b> — فهرست، فیلتر، جست‌وجو، تمدید، لغو و تاریخچه\n"
            f"{SEP}",
            reply_markup=admin_kb(), parse_mode=ParseMode.HTML
        )

    elif data == "adm_stats":
        if not is_admin:
            return
        total_users = users_repo.count_users()
        total_sigs  = signals_repo.count_total_signals()
        win_sigs    = signals_repo.count_win_signals()
        loss_sigs   = signals_repo.count_loss_signals()
        new_users   = users_repo.count_new_users_since((datetime.now()-timedelta(days=7)).isoformat())
        helpers     = staff_repo.list_vip_helpers()
        helpers_line = ""
        if helpers:
            names = ", ".join(esc(name or ('@'+uname if uname else uid)) for uid, name, uname in helpers)
            helpers_line = f"\n💎  VIP Helper ({len(helpers)}): {names}\n"
        await q.edit_message_text(
            f"<b>📊  آمار کلی ربات</b>\n{SEP}\n\n"
            f"👥  کل کاربران:      <b>{total_users}</b>\n"
            f"👤  کاربر جدید هفتگی: <b>{new_users}</b>\n"
            f"📡  کل سیگنال:       <b>{total_sigs}</b>\n"
            f"✅  سیگنال موفق:     <b>{win_sigs}</b>\n"
            f"❌  سیگنال ضرر:      <b>{loss_sigs}</b>\n"
            f"{helpers_line}\n{SEP}",
            reply_markup=back_main_kb(), parse_mode=ParseMode.HTML
        )

    elif data == "adm_broadcast":
        if not is_admin:
            return
        # Start a fresh draft; never reuse an older preview or its token.
        conversation_state.start(context.chat_data, "broadcast")
        await q.edit_message_text(
            f"<b>📢  پیام همگانی</b>\n{SEP}\n\nمتن پیام رو بفرست.\n"
            "اول پیش‌نمایش می‌بینی و فقط با تأیید جداگانه ارسال می‌شه.",
            reply_markup=back_main_kb(), parse_mode=ParseMode.HTML
        )

    elif data.startswith("adm_broadcast_cancel_"):
        if not is_admin:
            return
        token = data[len("adm_broadcast_cancel_"):]
        stored_token = context.chat_data.get("broadcast_token")
        if (
            not conversation_state.is_active(context.chat_data, "broadcast_confirm")
            or not isinstance(stored_token, str)
            or not token
            or not secrets.compare_digest(token, stored_token)
        ):
            return
        for key in ("step", "broadcast_draft", "broadcast_recipient_count", "broadcast_token"):
            context.chat_data.pop(key, None)
        from signal_bot.keyboards.keyboards import admin_section_kb
        await q.edit_message_text(
            "❌ پیش‌نویس پیام همگانی لغو شد؛ هیچ پیامی ارسال نشد.",
            reply_markup=admin_section_kb("operations"),
        )

    elif data.startswith("adm_broadcast_confirm_"):
        if not is_admin:
            return
        token = data[len("adm_broadcast_confirm_"):]
        stored_token = context.chat_data.get("broadcast_token")
        draft = context.chat_data.get("broadcast_draft")
        if (
            not conversation_state.is_active(context.chat_data, "broadcast_confirm")
            or not isinstance(draft, str)
            or not draft
            or not isinstance(stored_token, str)
            or not token
            or not secrets.compare_digest(token, stored_token)
        ):
            # Stale buttons from older previews can never confirm a newer draft.
            return

        # Reserve in-memory state synchronously, then claim the token in SQLite
        # before any recipient send. The DB primary key prevents replay after
        # process restarts as well as duplicate callback delivery.
        conversation_state.set_step(context.chat_data, "broadcast_sending")
        for key in ("broadcast_draft", "broadcast_recipient_count", "broadcast_token"):
            context.chat_data.pop(key, None)

        all_users = []
        sent = 0
        failed = 0
        attempt_claimed = False
        result_text = ""
        try:
            all_users = users_repo.list_unblocked_user_ids()
            attempt_claimed = broadcast_repo.start_attempt(
                token, user.id, draft, len(all_users)
            )
            if not attempt_claimed:
                result_text = (
                    "⚠️ این پیش‌نویس قبلاً ثبت یا تأیید شده است؛ "
                    "برای جلوگیری از ارسال تکراری دوباره اجرا نمی‌شود."
                )
            else:
                await q.edit_message_text("⏳ تأیید ثبت شد؛ ارسال پیام همگانی آغاز شد...")
                try:
                    for uid in all_users:
                        ok = await safe_send_message(
                            context.bot,
                            chat_id=uid,
                            text=f"📢  <b>پیام از ادمین</b>\n{SEP}\n\n{esc(draft)}",
                            parse_mode=ParseMode.HTML,
                        )
                        if ok:
                            sent += 1
                        else:
                            failed += 1
                except Exception as error:
                    logger.exception("BroadcastSendFailed")
                    broadcast_repo.finish_attempt(
                        token,
                        status="interrupted",
                        sent_count=sent,
                        failed_count=failed,
                        error=str(error),
                    )
                    result_text = (
                        f"⚠️ ارسال با خطای غیرمنتظره متوقف شد.\n"
                        f"ارسال موفق تا این لحظه: <b>{sent}</b> از <b>{len(all_users)}</b>.\n"
                        "این درخواست دوباره اجرا نمی‌شود؛ برای ارسال تازه، پیش‌نویس جدید بساز."
                    )
                else:
                    broadcast_repo.finish_attempt(
                        token,
                        status="completed",
                        sent_count=sent,
                        failed_count=failed,
                    )
                    try:
                        broadcast_repo.insert_broadcast(user.id, draft, sent)
                    except Exception:
                        # Delivery is complete even if the legacy history insert fails.
                        logger.exception("BroadcastHistoryInsertFailed")
                    logger.info(
                        f"Broadcast: sent={sent}/{len(all_users)} failed={failed} by={user.id}"
                    )
                    result_text = (
                        f"✅ پیام همگانی به <b>{sent}</b> از <b>{len(all_users)}</b> کاربر ارسال شد."
                        + (f"\n⚠️ ناموفق: <b>{failed}</b>" if failed else "")
                    )
        except Exception as error:
            logger.exception("BroadcastAttemptFailed")
            if attempt_claimed:
                try:
                    broadcast_repo.finish_attempt(
                        token,
                        status="interrupted",
                        sent_count=sent,
                        failed_count=failed,
                        error=str(error),
                    )
                except Exception:
                    logger.exception("BroadcastAttemptFinalizeFailed")
            result_text = (
                f"⚠️ اجرای پیام همگانی کامل نشد.\n"
                f"ارسال موفق ثبت‌شده در این اجرا: <b>{sent}</b> از <b>{len(all_users)}</b>.\n"
                "برای جلوگیری از ارسال تکراری، این درخواست دوباره اجرا نمی‌شود."
            )
        finally:
            conversation_state.finish(context.chat_data)
            for key in ("broadcast_draft", "broadcast_recipient_count", "broadcast_token"):
                context.chat_data.pop(key, None)

        from signal_bot.keyboards.keyboards import admin_section_kb
        await q.edit_message_text(
            result_text,
            reply_markup=admin_section_kb("operations"),
            parse_mode=ParseMode.HTML,
        )

    elif data == "adm_users":
        if not is_admin:
            return
        conversation_state.start(context.chat_data, "find_user")
        await q.edit_message_text(
            f"<b>👥  مدیریت کاربران</b>\n{SEP}\n\nیوزرنیم یا آیدی کاربر رو بنویس:",
            reply_markup=back_main_kb(), parse_mode=ParseMode.HTML
        )

    elif data.startswith("block_"):
        if not is_admin:
            return
        target_id = int(data.split("_")[1])
        users_repo.set_blocked(target_id, True)
        logger.info(f"UserBlock: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔒  کاربر {target_id} بلاک شد.")

    elif data.startswith("unblock_"):
        if not is_admin:
            return
        target_id = int(data.split("_")[1])
        users_repo.set_blocked(target_id, False)
        logger.info(f"UserUnblock: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔓  کاربر {target_id} آنبلاک شد.")

    elif data.startswith("vip_add_"):
        if not is_admin:
            return
        target_id = int(data.split("_")[2])
        staff_repo.add_vip_helper(target_id, added_by=user.id)
        site_auth.sync_staff_row_from_bot(target_id, "vip_helper")  # ⚠️ هماهنگی با وب‌اپ
        logger.info(f"VipAdd: uid={target_id} by={user.id}")
        await q.edit_message_text(f"✅  کاربر {target_id} به VIP Helper ارتقا یافت.")
        await safe_send_message(context.bot, chat_id=target_id,
            text="💎  <b>تبریک!</b> شما به عنوان VIP Helper منصوب شدید و حالا می‌تونید سیگنال‌های در انتظار رو تأیید/رد کنید.",
            parse_mode=ParseMode.HTML)

    elif data.startswith("vip_remove_"):
        if not is_admin:
            return
        target_id = int(data.split("_")[2])
        staff_repo.remove_vip_helper(target_id)
        site_auth.unsync_staff_row_from_bot(target_id)  # ⚠️ هماهنگی با وب‌اپ
        logger.info(f"VipDel: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔻  دسترسی VIP Helper کاربر {target_id} حذف شد.")

async def cmd_setwatermark(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    /setwatermark TEXT  — تنظیم متن و آیدی واترمارک کپسولی
    /setwatermark off   — غیرفعال‌سازی موقت
    """
    user = update.effective_user
    if user.id not in ADMIN_IDS:
        return
    raw = (update.message.text or "").split(maxsplit=1)
    if len(raw) < 2:
        from signal_bot.services.watermark import get_configured_watermark_text, is_watermark_enabled
        status = "فعال ✅" if is_watermark_enabled() else "غیرفعال ❌"
        await update.message.reply_html(
            f"<b>🖼  تنظیمات واترمارک</b>\n{SEP}\n\n"
            f"متن فعلی: <code>{esc(get_configured_watermark_text())}</code>\n"
            f"وضعیت: <b>{status}</b>\n\n"
            "استفاده:\n"
            "<code>/setwatermark @ChannelID</code>\n"
            "<code>/setwatermark off</code> (جهت غیرفعال‌سازی)"
        )
        return

    from signal_bot.site.kv import kv_set
    val = raw[1].strip()
    if val.lower() == "off":
        kv_set("settings:watermark_enabled", "false")
        logger.info(f"WTM_TOGGLE: disabled by uid={user.id}")
        await update.message.reply_html("❌  واترمارک تصاویر سیگنال <b>غیرفعال</b> شد.")
    else:
        kv_set("settings:watermark_enabled", "true")
        kv_set("settings:watermark_text", val)
        logger.info(f"WTM_SET: '{val}' by uid={user.id}")
        await update.message.reply_html(f"✅  واترمارک کپسولی تنظیم شد:\n<code>{esc(val)}</code>")


async def handle_step_broadcast(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    """Collect a draft and show it; delivery only happens on explicit confirmation."""
    if user.id not in ADMIN_IDS or not conversation_state.is_active(context.chat_data, "broadcast"):
        return

    draft = str(text or "").strip()
    if not draft:
        await update.message.reply_text("متن پیام خالی است؛ یک متن بنویس یا با «بازگشت» خارج شو.")
        return

    # The delivered body is HTML-escaped. Validate the rendered Telegram
    # message size before asking for confirmation to avoid late send failures.
    rendered = f"📢  <b>پیام از ادمین</b>\n{SEP}\n\n{esc(draft)}"
    if len(rendered) > 4096:
        await update.message.reply_text(
            "متن پس از آماده‌سازی از محدودیت تلگرام طولانی‌تر می‌شود. کوتاه‌ترش کن؛ هنوز چیزی ارسال نشده."
        )
        return

    all_users = users_repo.list_unblocked_user_ids()
    preview = (
        "👀 پیش‌نمایش پیام همگانی\n"
        "━━━━━━━━━━━━━━━━━━\n\n"
        f"{draft}\n\n"
        "━━━━━━━━━━━━━━━━━━\n"
        f"گیرندگان فعلی: {len(all_users)} کاربر\n"
        "هنوز هیچ پیامی ارسال نشده است. برای ارسال، «تأیید و ارسال» را بزن."
    )
    if len(preview) > 4096:
        await update.message.reply_text(
            "متن برای نمایش پیش‌نمایش طولانی است. کوتاه‌ترش کن؛ هنوز چیزی ارسال نشده."
        )
        return

    token = secrets.token_hex(8)
    context.chat_data["broadcast_draft"] = draft
    context.chat_data["broadcast_recipient_count"] = len(all_users)
    context.chat_data["broadcast_token"] = token
    if not conversation_state.set_step(context.chat_data, "broadcast_confirm"):
        context.chat_data.clear()
        return
    keyboard = InlineKeyboardMarkup([
        [btn("✅ تأیید و ارسال", f"adm_broadcast_confirm_{token}", "success")],
        [btn("❌ لغو پیش‌نویس", f"adm_broadcast_cancel_{token}", "danger")],
    ])
    await update.message.reply_text(preview, reply_markup=keyboard)


async def handle_step_find_user(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    if user.id not in ADMIN_IDS:
        return
    if text.isdigit():
        row = users_repo.find_by_id(int(text))
    else:
        row = users_repo.find_by_username(text.lstrip("@"))
    if not row:
        await update.message.reply_text("کاربری پیدا نشد!")
        return
    uid, fname, uname, pts, blocked, role = row
    status = "🔒 بلاک" if blocked else "✅ فعال"
    is_vip_now = access.is_vip_helper(uid)
    admin_role_label = access.get_admin_role_label(uid)
    admin_line = f"\nرول مدیریتی: <b>{admin_role_label}</b>" if admin_role_label else ""
    await update.message.reply_html(
        f"<b>👤  کاربر پیدا شد</b>\n{SEP}\n\n"
        f"نام: <b>{esc(fname)}</b>\n"
        f"یوزر: @{esc(uname)}\n"
        f"آیدی: <code>{uid}</code>\n"
        f"وضعیت: {status}"
        f"{admin_line}",
        reply_markup=user_manage_kb(uid, bool(blocked), is_vip_now)
    )
    context.chat_data.clear()
