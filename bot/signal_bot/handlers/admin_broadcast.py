"""Telegram superadmin broadcast draft, confirmation and delivery workflow."""
import secrets

from telegram import Update, InlineKeyboardMarkup
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import ADMIN_IDS, SEP
from signal_bot.db import users_repo, broadcast_repo
from signal_bot.services import conversation_state
from signal_bot.services.notify import safe_send_message
from signal_bot.keyboards.keyboards import admin_section_kb, back_main_kb, btn
from signal_bot.logger import logger
from signal_bot.utils import esc


async def handle_callback(q, context, user, is_admin, data):
    """Handle broadcast callbacks; return False for unrelated actions."""
    if not (
        data == "adm_broadcast"
        or data.startswith(("adm_broadcast_cancel_", "adm_broadcast_confirm_"))
    ):
        return False
    await _dispatch_callback(q, context, user, is_admin, data)
    return True


async def _dispatch_callback(q, context, user, is_admin, data):
    if data == "adm_broadcast":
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
            or not token or not token.isascii() or not stored_token.isascii()
            or not secrets.compare_digest(token, stored_token)
        ):
            return
        conversation_state.finish(context.chat_data)
        for key in ("broadcast_draft", "broadcast_recipient_count", "broadcast_token"):
            context.chat_data.pop(key, None)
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
            or not token or not token.isascii() or not stored_token.isascii()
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

        await q.edit_message_text(
            result_text,
            reply_markup=admin_section_kb("operations"),
            parse_mode=ParseMode.HTML,
        )

    else:
        return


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
