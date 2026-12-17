"""Telegram admin workflows for signal review and result management."""
from telegram import Update, InlineKeyboardMarkup
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import ADMIN_IDS, RESULT_LABEL, SEP, SIGNAL_TYPE_LABELS
from signal_bot.db import signals_repo
from signal_bot.services import conversation_state, results
from signal_bot.services.notify import safe_send_message, safe_send_photo
from signal_bot.keyboards.keyboards import (
    back_main_kb, approve_reject_kb, signal_result_kb, btn,
)
from signal_bot.logger import logger
from signal_bot.utils import esc
from signal_bot.handlers.signal_delivery import deliver_approval
from signal_bot.handlers.result_actions import save_selection
from signal_bot.services.results import parse_signal_id


async def _review_feedback(q, text):
    # Telegram requires editing the caption for a photo review.
    if getattr(q.message, "photo", None):
        await q.edit_message_caption(caption=text, reply_markup=None)
    else:
        await q.edit_message_text(text)


async def handle_callback(q, context, user, is_admin, is_vip_helper, data):
    """Handle signal-review callbacks; return False for unrelated actions."""
    if not (
        data in {"adm_pending", "adm_result", "adm_fixresult"}
        or data.startswith(("approve_", "reject_", "setresult_", "fixresult_"))
    ):
        return False
    from signal_bot.services import website_sync
    if website_sync.enabled():
        await website_sync.open_calls(user, q.message)
        return True
    await _dispatch_callback(q, context, user, is_admin, is_vip_helper, data)
    return True


async def _dispatch_callback(q, context, user, is_admin, is_vip_helper, data):
    can_review = is_admin or is_vip_helper

    if data == "adm_pending":
        if not can_review:
            return
        rows = signals_repo.get_pending_signals(limit=10)
        if not rows:
            await q.edit_message_text("سیگنال در انتظاری نیست.", reply_markup=back_main_kb())
            return
        await q.edit_message_text(f"<b>📋  سیگنال‌های در انتظار ({len(rows)})</b>", parse_mode=ParseMode.HTML)
        for row in rows:
            sid, name, uname, coin, direction, entry, sl, tp, desc, created, signal_type, photo_file_id = row
            type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
            dir_part = ""
            if direction:
                emoji = "🟢" if direction == "LONG" else "🔴"
                dir_part = f"  {emoji} {esc(direction)}"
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

    elif data.startswith(("approve_", "reject_")):
        if not can_review:
            return
        action, raw_id = data.split("_", 1)
        sid = parse_signal_id(raw_id)
        if sid is None:
            await _review_feedback(q, "شناسه سیگنال نامعتبر است.")
            return
        row = signals_repo.get_signal_owner(sid)
        decision = "approved" if action == "approve" else "rejected"
        if not row or not signals_repo.set_signal_status(sid, decision, reviewed_by=user.id):
            await _review_feedback(q, f"سیگنال #{sid} دیگر در انتظار بررسی نیست.")
            return
        logger.info("SignalReview: sid=%s decision=%s actor=%s", sid, decision, user.id)
        if decision == "rejected":
            await safe_send_message(context.bot, chat_id=row[0],
                                    text=f"❌ سیگنال #{sid} رد شد.")
            await _review_feedback(q, f"❌ سیگنال #{sid} رد شد.")
            return

        uid, coin, direction = row[:3]
        status = await deliver_approval(context.bot, sid)
        dir_part = ""
        if direction:
            emoji = "🟢" if direction == "LONG" else "🔴"
            dir_part = f"  {emoji} {esc(direction)}"
        await safe_send_message(context.bot, chat_id=uid,
            text=(
                f"🎉  <b>سیگنال #{sid} تأیید شد!</b>\n{SEP}\n\n"
                f"<b>{esc(coin)}</b>{dir_part}\n\n"
                f"وضعیت بررسی در ربات ثبت شد."
            ),
            parse_mode=ParseMode.HTML,
            reply_markup=InlineKeyboardMarkup([[btn("📊  آمار من","menu_stats","primary")]]))
        await _review_feedback(q, f"✅ سیگنال #{sid} تأیید شد. {status}")

    elif data == "adm_result":
        if not is_admin:
            return
        rows = signals_repo.get_open_approved_signals(limit=15)
        if not rows:
            await q.edit_message_text("سیگنال باز تأییدشده‌ای نیست!", reply_markup=back_main_kb())
            return
        await q.edit_message_text("<b>🎯  ثبت نتیجه سیگنال‌ها</b>", parse_mode=ParseMode.HTML)
        for sid, name, coin, direction, entry, signal_type, owner, event_id, closed_at in rows:
            revision = results.result_revision(sid, owner, "open", event_id, closed_at)
            type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
            dir_part = f" {esc(direction)}" if direction else ""
            entry_part = f" @ {esc(str(entry))}" if entry else ""
            await safe_send_message(context.bot, chat_id=q.message.chat_id,
                text=f"<b>#{sid}</b>  {type_label}  {esc(coin)}{dir_part}{entry_part}  —  👤 {esc(name)}",
                reply_markup=signal_result_kb(sid, revision=revision), parse_mode=ParseMode.HTML)

    elif data.startswith(("setresult_", "fixresult_")):
        if is_admin:
            await save_selection(q, context, user, data.split("_", 1)[0])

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
    sid = parse_signal_id(text.strip().removeprefix("#"))
    if sid is None:
        await update.message.reply_text("⚠️  فقط شماره‌ی سیگنال (عدد) رو بفرست.")
        return
    row = results.result_snapshot(sid)
    if not row:
        await update.message.reply_text(f"سیگنال #{sid} پیدا نشد!")
        return
    owner_id, coin, direction, status, result, points, revision = row
    if status != "approved":
        await update.message.reply_text(f"سیگنال #{sid} تأیید نشده، پس نتیجه‌ای براش قابل ثبت نیست.")
        return
    current = f"  (فعلی: {RESULT_LABEL.get(result, result)})" if result != "open" else "  (هنوز باز)"
    dir_part = f" {esc(direction)}" if direction else ""
    await update.message.reply_html(
        f"<b>#{sid}</b>  {esc(coin)}{dir_part}{current}\n\nنتیجه‌ی جدید رو انتخاب کن:",
        reply_markup=signal_result_kb(sid, prefix="fixresult", revision=revision)
    )
