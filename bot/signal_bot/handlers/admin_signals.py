"""Telegram admin workflows for signal review and result management."""
from telegram import Update, InlineKeyboardMarkup
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import ADMIN_IDS, RESULT_LABEL, SEP, SIGNAL_TYPE_LABELS
from signal_bot.db import signals_repo, users_repo
from signal_bot.services import conversation_state, image_upload, results, site_sync
from signal_bot.services.notify import safe_send_message, safe_send_photo
from signal_bot.keyboards.keyboards import (
    back_main_kb, approve_reject_kb, signal_result_kb, btn,
)
from signal_bot.logger import logger
from signal_bot.utils import esc


def parse_signal_id(raw):
    """Accept only positive ASCII SQLite integer identifiers."""
    value = str(raw or "")
    if not value or not value.isascii() or not value.isdigit():
        return None
    signal_id = int(value)
    return signal_id if 0 < signal_id <= 2**63 - 1 else None


async def handle_callback(q, context, user, is_admin, is_vip_helper, data):
    """Handle signal-review callbacks; return False for unrelated actions."""
    if not (
        data in {"adm_pending", "adm_result", "adm_fixresult"}
        or data.startswith(("approve_", "reject_", "setresult_"))
    ):
        return False
    await _dispatch_callback(q, context, user, is_admin, is_vip_helper, data)
    return True


async def _dispatch_callback(q, context, user, is_admin, is_vip_helper, data):
    can_review = is_admin or is_vip_helper

    if data == "adm_pending":
        if not can_review:
            return
        rows = signals_repo.get_pending_signals(limit=10)
        if not rows:
            await q.answer("✅  سیگنال در انتظاری نیست!", show_alert=True)
            return
        await q.edit_message_text(f"<b>📋  سیگنال‌های در انتظار ({len(rows)})</b>", parse_mode=ParseMode.HTML)
        for row in rows:
            sid, name, uname, coin, direction, entry, sl, tp, desc, created, signal_type, photo_file_id = row
            type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
            dir_part = ""
            if direction:
                emoji = "🟢" if direction == "LONG" else "🔴"
                dir_part = f"  {emoji} {direction}"
            price_part = ""
            if entry or sl or tp:
                price_part = f"💵  ورود: <code>{entry or '—'}</code>  🛑 <code>{sl or '—'}</code>  🎯 <code>{tp or '—'}</code>\n"
            desc_line = f"\n📝  {esc(desc[:250])}" if desc else ""
            caption = (
                f"<b>سیگنال #{sid}</b>  {type_label}  —  👤 {esc(name) or '@'+esc(uname)}\n{SEP}\n"
                f"<b>{esc(coin)}</b>{dir_part}\n"
                f"{price_part}"
                f"{desc_line}\n🕐  {created[:16]}"
            )
            if signal_type == "full" and photo_file_id:
                await safe_send_photo(context.bot, chat_id=q.message.chat_id, photo=photo_file_id,
                                      caption=caption, reply_markup=approve_reject_kb(sid), parse_mode=ParseMode.HTML)
            else:
                await safe_send_message(context.bot, chat_id=q.message.chat_id, text=caption,
                                        reply_markup=approve_reject_kb(sid), parse_mode=ParseMode.HTML)

    elif data.startswith("approve_"):
        if not can_review:
            return
        sid = parse_signal_id(data[len("approve_"):])
        if sid is None:
            await q.answer("شناسه سیگنال نامعتبر است.", show_alert=True)
            return
        row = signals_repo.get_signal_owner(sid)
        if not row:
            # ⚠️ فیکس: قبلاً اگه سیگنال پیدا نمی‌شد (مثلاً کلیک دوبار روی
            # تأیید)، بازم پیام «✅ تأیید شد» نشون داده می‌شد بدون این‌که
            # هیچ سینکی به سایت انجام بشه. حالا واقعاً به ادمین می‌گیم.
            await q.edit_message_text(f"⚠️  سیگنال #{sid} پیدا نشد (شاید قبلاً پردازش شده).")
            return

        signals_repo.set_signal_status(sid, "approved", reviewed_by=user.id)
        logger.info(f"SigApprove: sid={sid} by={user.id}")

        uid, coin, direction, photo_file_id, signal_type, description, channel, risk_level = row
        photo_url = None
        if photo_file_id:
            photo_url = await image_upload.upload_telegram_photo(context.bot, photo_file_id, sid)
        # ⚠️ فیکس: قبلاً پیام «تأیید شد» همین‌جا، قبل از تلاش برای سینک به سایت
        # نشون داده می‌شد — یعنی حتی اگه خط زیر شکست می‌خورد، ادمین فکر می‌کرد
        # همه‌چی اوکیه. حالا اول سینک رو امتحان می‌کنیم و بر اساس نتیجه‌ی واقعیش
        # پیام مناسب رو نشون می‌دیم.
        synced = await site_sync.push_signal_created(
            bot_signal_id=sid, owner_telegram_id=uid, coin=coin, direction=direction,
            signal_type=signal_type, note=description or "", photo_url=photo_url, channel=channel,
            caller_name=users_repo.get_full_name(uid), risk_level=risk_level or "low"
        )
        if synced:
            await q.edit_message_text(f"✅  سیگنال #{sid} تأیید شد.")
        else:
            await q.edit_message_text(
                f"✅  سیگنال #{sid} تو ربات تأیید شد، ولی نمایشش تو وب‌سایت با خطا مواجه شد.\n"
                f"برای ترمیم همگام‌سازی، دستور /sync_all apply را اجرا کن."
            )
        dir_part = ""
        if direction:
            emoji = "🟢" if direction == "LONG" else "🔴"
            dir_part = f"  {emoji} {direction}"
        await safe_send_message(context.bot, chat_id=uid,
            text=(
                f"🎉  <b>سیگنال #{sid} تأیید شد!</b>\n{SEP}\n\n"
                f"<b>{esc(coin)}</b>{dir_part}\n\n"
                f"سیگنالت توی فید عمومی و لیدربورد قرار گرفت ✅"
            ),
            parse_mode=ParseMode.HTML,
            reply_markup=InlineKeyboardMarkup([[btn("📊  آمار من","menu_stats","primary")]]))

    elif data.startswith("reject_"):
        if not can_review:
            return
        sid = parse_signal_id(data[len("reject_"):])
        if sid is None:
            await q.answer("شناسه سیگنال نامعتبر است.", show_alert=True)
            return
        row = signals_repo.get_signal_owner(sid)
        signals_repo.set_signal_status(sid, "rejected", reviewed_by=user.id)
        logger.info(f"SigReject: sid={sid} by={user.id}")
        await q.edit_message_text(f"❌  سیگنال #{sid} رد شد.")
        if row:
            uid = row[0]
            await safe_send_message(context.bot, chat_id=uid,
                text=f"❌  <b>سیگنال #{sid} رد شد</b>\n\nبا ادمین در ارتباط باش.",
                parse_mode=ParseMode.HTML)

    elif data == "adm_result":
        if not is_admin:
            return
        rows = signals_repo.get_open_approved_signals(limit=15)
        if not rows:
            await q.answer("سیگنال باز تأییدشده‌ای نیست!", show_alert=True)
            return
        await q.edit_message_text("<b>🎯  ثبت نتیجه سیگنال‌ها</b>", parse_mode=ParseMode.HTML)
        for sid, name, coin, direction, entry, signal_type in rows:
            type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
            dir_part = ""
            if direction:
                emoji = "🟢" if direction == "LONG" else "🔴"
                dir_part = f"  {emoji} {direction}"
            entry_part = f" @ {entry}" if entry else ""
            await safe_send_message(context.bot, chat_id=q.message.chat_id,
                text=f"<b>#{sid}</b>  {type_label}  {esc(coin)}{dir_part}{entry_part}  —  👤 {esc(name)}",
                reply_markup=signal_result_kb(sid), parse_mode=ParseMode.HTML)

    elif data.startswith("setresult_"):
        if not is_admin:
            return
        parts = data[len("setresult_"):].split("_", 1)
        sid = parse_signal_id(parts[0])
        result = parts[1] if len(parts) == 2 else ""
        if sid is None or result not in RESULT_LABEL:
            await q.answer("شناسه یا نتیجه سیگنال نامعتبر است.", show_alert=True)
            return
        outcome = results.apply_result(sid, result, set_by_user_id=user.id)
        if not outcome["ok"]:
            msg = "سیگنال پیدا نشد!" if outcome["error"] == "not_found" else "این سیگنال هنوز تأیید نشده!"
            await q.answer(msg, show_alert=True)
            return
        uid, coin, direction = outcome["owner_id"], outcome["coin"], outcome["direction"]
        logger.info("ResultApply: sid=%s result=%s actor=%s", sid, result, user.id)
        await site_sync.push_signal_result(bot_signal_id=sid, result_key=result, points=outcome["new_points"])
        label = RESULT_LABEL.get(result, result)
        update_note = "" if outcome["is_first_time"] else (
            f"\n<i>اصلاح نتیجه‌ی قبلی: {RESULT_LABEL.get(outcome['old_result'], outcome['old_result'])} → {label}</i>"
        )
        dir_part = f" {esc(direction)}" if direction else ""
        await safe_send_message(
            context.bot, chat_id=uid,
            text=f"✅ <b>نتیجه سیگنال #{sid}</b>\nکوین: <b>{esc(coin)}{dir_part}</b>\nنتیجه: {label}{update_note}",
            parse_mode=ParseMode.HTML,
        )
        await q.edit_message_text(f"✅  نتیجه #{sid} ثبت شد  —  {label}")

    elif data == "adm_fixresult":
        if not is_admin:
            return
        conversation_state.start(context.chat_data, "admin_fix_result_id")
        await q.edit_message_text(
            "🔧  <b>اصلاح نتیجه‌ی یک سیگنال</b>\n\n"
            "شماره‌ی سیگنال رو بفرست (همون #عددی که تو پیام‌ها می‌بینی).\n"
            "برای سیگنال‌های خودگزارش‌دهی‌شده یا نتیجه‌ی قبلاً ثبت‌شده هم کار می‌کنه.",
            parse_mode=ParseMode.HTML, reply_markup=back_main_kb())

    else:
        return


async def handle_step_admin_fix_result_id(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    if user.id not in ADMIN_IDS:
        return
    context.chat_data.clear()
    if not text.strip().lstrip("#").isdigit():
        await update.message.reply_text("⚠️  فقط شماره‌ی سیگنال (عدد) رو بفرست.")
        return
    sid = int(text.strip().lstrip("#"))
    row = signals_repo.get_signal_for_result(sid)
    if not row:
        await update.message.reply_text(f"سیگنال #{sid} پیدا نشد!")
        return
    owner_id, coin, direction, status, result, points = row
    if status != "approved":
        await update.message.reply_text(f"سیگنال #{sid} تأیید نشده، پس نتیجه‌ای براش قابل ثبت نیست.")
        return
    current = f"  (فعلی: {RESULT_LABEL.get(result, result)})" if result != "open" else "  (هنوز باز)"
    dir_part = f" {direction}" if direction else ""
    await update.message.reply_html(
        f"<b>#{sid}</b>  {esc(coin)}{dir_part}{current}\n\nنتیجه‌ی جدید رو انتخاب کن:",
        reply_markup=signal_result_kb(sid)
    )
