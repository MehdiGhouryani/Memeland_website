"""Telegram admin member lookup, blocking and VIP-helper role actions."""
from telegram import Update
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import ADMIN_IDS, SEP
from signal_bot.db import users_repo, staff_repo
from signal_bot.services import access, conversation_state
from signal_bot.site import auth as site_auth
from signal_bot.services.notify import safe_send_message
from signal_bot.keyboards.keyboards import back_main_kb, user_manage_kb
from signal_bot.logger import logger
from signal_bot.utils import esc


def parse_target_id(raw):
    """Accept positive ASCII SQLite identifiers only."""
    value = str(raw or "")
    if not value or not value.isascii() or not value.isdigit():
        return None
    target_id = int(value)
    return target_id if 0 < target_id <= 2**63 - 1 else None


async def handle_callback(q, context, user, is_admin, data):
    """Handle admin member actions; return False for unrelated callbacks."""
    if not (
        data == "adm_users"
        or data.startswith(("block_", "unblock_", "vip_add_", "vip_remove_"))
    ):
        return False
    await _dispatch_callback(q, context, user, is_admin, data)
    return True


async def _dispatch_callback(q, context, user, is_admin, data):
    if data == "adm_users":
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
        target_id = parse_target_id(data[len("block_"):])
        if target_id is None:
            await q.answer("شناسه کاربر نامعتبر است.", show_alert=True)
            return
        if target_id == user.id:
            await q.answer("نمی‌توانی حساب خودت را مسدود کنی.", show_alert=True)
            return
        users_repo.set_blocked(target_id, True)
        logger.info(f"UserBlock: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔒  کاربر {target_id} بلاک شد.")

    elif data.startswith("unblock_"):
        if not is_admin:
            return
        target_id = parse_target_id(data[len("unblock_"):])
        if target_id is None:
            await q.answer("شناسه کاربر نامعتبر است.", show_alert=True)
            return
        if target_id == user.id:
            await q.answer("نمی‌توانی از مسیر مدیریت، وضعیت حساب خودت را تغییر دهی.", show_alert=True)
            return
        users_repo.set_blocked(target_id, False)
        logger.info(f"UserUnblock: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔓  کاربر {target_id} آنبلاک شد.")

    elif data.startswith("vip_add_"):
        if not is_admin:
            return
        target_id = parse_target_id(data[len("vip_add_"):])
        if target_id is None:
            await q.answer("شناسه کاربر نامعتبر است.", show_alert=True)
            return
        if target_id == user.id:
            await q.answer("نمی‌توانی خودت را به VIP Helper ارتقا دهی.", show_alert=True)
            return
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
        target_id = parse_target_id(data[len("vip_remove_"):])
        if target_id is None:
            await q.answer("شناسه کاربر نامعتبر است.", show_alert=True)
            return
        if target_id == user.id:
            await q.answer("نمی‌توانی نقش خودت را از این مسیر تغییر دهی.", show_alert=True)
            return
        staff_repo.remove_vip_helper(target_id)
        site_auth.unsync_staff_row_from_bot(target_id)  # ⚠️ هماهنگی با وب‌اپ
        logger.info(f"VipDel: uid={target_id} by={user.id}")
        await q.edit_message_text(f"🔻  دسترسی VIP Helper کاربر {target_id} حذف شد.")

    else:
        return


async def handle_step_find_user(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    if user.id not in ADMIN_IDS:
        return
    target_id = parse_target_id(text.strip())
    if target_id is not None:
        row = users_repo.find_by_id(target_id)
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
