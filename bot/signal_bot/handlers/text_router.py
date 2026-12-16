"""Dispatch private conversation steps through a single permission gate."""
import logging
from telegram import Update
from telegram.ext import ContextTypes
from signal_bot.db import users_repo
from signal_bot.services import bot_policy, conversation_state
from signal_bot.handlers import signal_submission, admin as admin_handlers, admin_signals, admin_broadcast, admin_members, vip_admin

logger = logging.getLogger(__name__)

STEP_HANDLERS = {
    # Full Signal متنی (بند ۴ — وقتی به‌جای عکس، متن می‌فرسته)
    "full_content":       signal_submission.handle_step_full_content,
    # Fast Call (بند ۴ — بدون Entry/TP)
    "fast_coin":          signal_submission.handle_step_fast_coin,
    # ادمین
    "broadcast":          admin_broadcast.handle_step_broadcast,
    "find_user":          admin_members.handle_step_find_user,
    "admin_fix_result_id": admin_signals.handle_step_admin_fix_result_id,
    # مدیریت اشتراک VIP از پنل یکپارچه
    "vip_grant_input": vip_admin.handle_step_vip_grant,
    "vip_extend_input": vip_admin.handle_step_vip_extend,
    "vip_search_input": vip_admin.handle_step_vip_search,
}


async def text_handler(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not bot_policy.is_private(update) or not update.effective_user or not update.message:
        return
    user = update.effective_user
    had_step = bool(context.chat_data.get("signal_step") or context.chat_data.get("step"))
    step = conversation_state.active_step(context.chat_data)
    if not step:
        if had_step:
            await update.message.reply_text("این مرحله منقضی شده است؛ از منو دوباره شروع کن.")
        return
    if bot_policy.is_blocked(user.id):
        context.chat_data.clear()
        return
    # Text must not consume or extend a step waiting for a button.
    if step in {"choose_channel", "choose_risk", "fast_direction", "broadcast_confirm", "broadcast_sending"}:
        return
    from signal_bot.site import feature_controls
    feature_key = feature_controls.feature_key_for_step(step)
    handler = STEP_HANDLERS.get(step)
    if not handler:
        logger.warning("UnknownConversationStep: %r", step)
        context.chat_data.clear()
        return
    if not bot_policy.can_run_step(user.id, step) or (feature_key and not feature_controls.is_enabled(feature_key)):
        context.chat_data.clear()
        await update.message.reply_text("⏸ این عملیات غیرفعال یا غیرمجاز است. مرحله بسته شد.")
        return
    users_repo.register_user(user.id, user.username, user.full_name)
    conversation_state.touch(context.chat_data)
    await handler(update, context, user, update.message.text.strip())
