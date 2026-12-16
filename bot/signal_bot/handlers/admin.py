"""
دامنه ادمین: پنل مدیریت، تایید سیگنال‌ها، ثبت نتیجه، مدیریت متن واترمارک و لاگ‌های فشرده
"""
from datetime import datetime, timedelta

from telegram import Update
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import SEP, ADMIN_IDS
from signal_bot.db import users_repo, signals_repo, staff_repo
from signal_bot.services import access, conversation_state
from signal_bot.site import auth as site_auth
from signal_bot.services.notify import safe_send_message
from signal_bot.keyboards.keyboards import (
    admin_kb, back_main_kb, user_manage_kb
)
from signal_bot.handlers.common import guard_callback
from signal_bot.handlers import admin_features, admin_signals, admin_broadcast
from signal_bot.logger import logger
from signal_bot.utils import esc


async def admin_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    guard = await guard_callback(update, context)
    if guard is None:
        return
    q, user, is_admin, is_vip_helper = guard
    data = q.data

    # مدیریت اشتراک VIP در همان سرویس مشترک وب‌اپ؛ callbackهای آن از adm_.* عبور می‌کنند.
    if data == "adm_vip" or data.startswith("adm_vip_"):
        from signal_bot.handlers import vip as vip_handlers
        await vip_handlers.vip_admin_callback(update, context, q, user, data)
        return

    # تنظیم دکمه‌ها و قابلیت‌ها: مخصوص شناسه‌های محیطی ADMIN_IDS، نه staff admin.
    if await admin_features.handle_callback(q, user, data):
        return
    if await admin_signals.handle_callback(q, context, user, is_admin, is_vip_helper, data):
        return
    if await admin_broadcast.handle_callback(q, context, user, is_admin, data):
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
