"""Telegram signal submission, media intake and one-message commands."""
import logging

from telegram import Update, InlineKeyboardMarkup
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import (
    SEP, ADMIN_IDS, SIGNAL_TYPE_LABELS, DEFAULT_CHANNEL,
    RISK_LEVEL_LABELS, DEFAULT_RISK_LEVEL,
)
from signal_bot.db import signals_repo, users_repo, staff_repo
from signal_bot.services import access, bot_policy, conversation_state
from signal_bot.handlers.signal_delivery import deliver_approval
from signal_bot.services.notify import safe_send_message, safe_send_photo
from signal_bot.keyboards.keyboards import back_main_kb, cancel_kb, direction_kb, approve_reject_kb, btn
from signal_bot.services.signal_parser import (
    detect_direction as _detect_direction,
    extract_channel as _extract_channel,
    extract_risk as _extract_risk,
    parse_signal_text as _parse_signal_text,
)
from signal_bot.utils import esc
from signal_bot.handlers.common import guard_callback


async def check_daily_limit(user):
    """فقط چک می‌کنه؛ خروجی (ok, message). فراخواننده تصمیم می‌گیره پیام رو چطور نشون بده
    (q.answer با alert برای دکمه‌ها، یا reply_text ساده برای دستورهای گروهی)."""
    role  = users_repo.get_role(user.id)
    limit = access.get_daily_limit(role)
    if signals_repo.daily_signal_count(user.id) >= limit:
        return False, f"⛔️ سقف روزانه درجه‌ی شما ({access.get_role_label(role)}): {limit} سیگنال!"
    return True, ""


async def direction_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Finalize only the active, unexpired Fast Call conversation."""
    guard = await guard_callback(update, context)
    if guard is None:
        return
    q, user, _, _ = guard
    direction, separator, token = q.data[4:].rpartition("_")
    if (
        not separator
        or direction not in {"LONG", "SHORT"}
        or not conversation_state.is_active(
            context.chat_data, "fast_direction",
            step_key="signal_step", token=token,
        )
        or context.chat_data.get("pending_type") != "fast"
        or not context.chat_data.get("coin")
    ):
        await q.edit_message_text(
            "این دکمه قدیمی یا منقضی شده است. از منو دوباره شروع کن.",
            reply_markup=back_main_kb(),
        )
        return
    context.chat_data["direction"] = direction
    await submit_signal(q, context, user, signal_type="fast", require_flow=True)


async def photo_handler(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    دریافت عکس. دو حالت:
    ۱) کپشن با /fullsignal شروع بشه → مستقیم به cmd_fullsignal پاس داده می‌شه.
       (⚠️ CommandHandler استاندارد کتابخانه‌ی تلگرام فقط message.text رو برای
        تشخیص دستور چک می‌کنه، نه message.caption — این با بررسی مستقیم سورس
        کتابخانه تأیید شد. پس عکس‌هایی که کپشن‌شون با یه دستور شروع می‌شه، خودمون
        اینجا صریحاً تشخیص می‌دیم و به هندلر دستور مربوطه delegate می‌کنیم.)
    ۲) در غیر این صورت → فلوی معمول Full Signal در دایرکت (بر اساس chat_data).
    """
    if not update.message or not update.effective_user or not update.effective_chat:
        return
    caption = (update.message.caption or "").strip()
    first_token = caption.split(maxsplit=1)[0].lower() if caption else ""
    command, addressed, target = first_token.partition("@")
    if command == "/fullsignal":
        if addressed:
            username = getattr(context.bot, "username", None)
            if not username or target != username.lower():
                return
        await cmd_fullsignal(update, context)
        return

    if update.effective_chat.type != "private":
        return

    user = update.effective_user
    users_repo.register_user(user.id, user.username, user.full_name)
    if not bot_policy.can_submit_signal(user.id):
        return
    if users_repo.is_blocked(user.id) and not access.is_admin(user.id):
        return

    if (
        not conversation_state.is_active(
            context.chat_data, "full_content", step_key="signal_step",
        )
        or context.chat_data.get("pending_type") != "full"
    ):
        await update.message.reply_text("این مرحله منقضی شده یا معتبر نیست؛ از منو دوباره شروع کن.")
        return

    from signal_bot.site.feature_controls import is_enabled
    if not is_enabled("bot.main.submit_signal"):
        context.chat_data.pop("signal_step", None)
        context.chat_data.pop("step", None)
        await update.message.reply_text("⏸ ثبت سیگنال در حال حاضر توسط مدیر غیرفعال شده است.")
        return

    try:
        photo_file_id = update.message.photo[-1].file_id
    except (IndexError, AttributeError) as e:
        logging.warning(f"خطا در خوندن عکس ارسالی کاربر {user.id}: {e}")
        await update.message.reply_text("⚠️  مشکلی توی خوندن عکس پیش اومد، دوباره امتحان کن.")
        return

    coin, direction = _parse_signal_text(caption)
    context.chat_data["coin"]          = coin
    context.chat_data["direction"]     = direction
    context.chat_data["photo_file_id"] = photo_file_id
    context.chat_data["description"]   = caption
    await submit_signal(update.message, context, user, signal_type="full", require_flow=True)


async def submit_signal(q_or_msg, context, user, signal_type: str, *, require_flow=False):
    """ثبت نهایی سیگنال (Full یا Fast) در دیتابیس + اطلاع به کاربر و Admin/VIP Helper."""
    from signal_bot.site import feature_controls
    d     = context.chat_data
    is_cb = hasattr(q_or_msg, "edit_message_text")

    if not bot_policy.can_submit_signal(user.id):
        if is_cb:
            await q_or_msg.edit_message_text(bot_policy.SUBMISSION_DENIED)
        else:
            await q_or_msg.reply_text(bot_policy.SUBMISSION_DENIED)
        return
    if require_flow and (
        not conversation_state.is_active(
            context.chat_data,
            "full_content" if signal_type == "full" else "fast_direction",
            step_key="signal_step",
        )
        or context.chat_data.get("pending_type") != signal_type
    ):
        context.chat_data.clear()
        rejection = "این مرحله منقضی شده یا معتبر نیست؛ از منو دوباره شروع کن."
        if is_cb:
            await q_or_msg.edit_message_text(rejection, reply_markup=back_main_kb())
        else:
            await q_or_msg.reply_text(rejection)
        return
    if not feature_controls.is_enabled("bot.main.submit_signal"):
        context.chat_data.pop("signal_step", None)
        context.chat_data.pop("step", None)
        rejection = "⏸ ثبت سیگنال در حال حاضر توسط مدیر غیرفعال شده است."
        if is_cb:
            await q_or_msg.edit_message_text(rejection)
        else:
            await q_or_msg.reply_text(rejection)
        return

    from signal_bot.services import website_sync
    if website_sync.enabled():
        message = q_or_msg.message if is_cb else q_or_msg
        payload = dict(d)
        context.chat_data.clear()
        return await website_sync.submit_signal(user, message, payload)

    try:
        signal_id = signals_repo.insert_signal(
            user.id,
            coin=d.get("coin") or "—",
            signal_type=signal_type,
            direction=d.get("direction"),
            description=d.get("description", ""),
            photo_file_id=d.get("photo_file_id", ""),
            channel=d.get("channel", DEFAULT_CHANNEL),
            risk_level=d.get("risk_level", DEFAULT_RISK_LEVEL),
        )
    except Exception as e:
        logging.error(f"خطا در ذخیره سیگنال کاربر {user.id}: {e}")
        err_text = "❌  مشکلی توی ثبت سیگنال پیش اومد. دوباره امتحان کن."
        if is_cb:
            await q_or_msg.edit_message_text(err_text, reply_markup=back_main_kb())
        else:
            await q_or_msg.reply_text(err_text)
        context.chat_data.clear()
        return

    # Consume the form before Telegram or storage IO can yield or fail.
    d = dict(d)
    context.chat_data.clear()
    type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
    dir_part = ""
    if d.get("direction"):
        emoji = "🟢" if d["direction"] == "LONG" else "🔴"
        dir_part = f"  {emoji} {d['direction']}"
    risk_level = d.get("risk_level", DEFAULT_RISK_LEVEL)
    risk_part = f"  {RISK_LEVEL_LABELS.get(risk_level, '')}"
    # ⚠️ فیچر جدید (خواسته‌ی شریک): هشدار مدیریت سرمایه فقط برای پرریسک، تا
    # به کاربر یادآوری بشه که برای سود پایدار بهتره رو کم‌ریسک‌ها تمرکز کنه.
    risk_warning = (
        "\n\n⚠️  <b>این سیگنال پرریسکه.</b> برای مدیریت سرمایه، حجم ورودت رو محدود نگه دار."
        if risk_level == "high" else ""
    )

    # ── انتشار خودکار برای رول‌های بالا (Guardian و بالاتر — طبق خواسته‌ی
    # کارفرما: «به افراد مشخص دسترسی بدم که تو سهمیه‌شون بدون تأیید ادمین
    # بذارن»). محدودیت روزانه از قبل در check_daily_limit چک شده؛ اینجا
    # فقط مرحله‌ی بررسی دستی حذف می‌شه، نه خودِ محدودیت.
    role = users_repo.get_role(user.id)
    auto_published = access.is_auto_publish_role(role)
    if auto_published:
        if not signals_repo.set_signal_status(signal_id, "approved", reviewed_by=None):
            context.chat_data.clear()
            message = f"سیگنال #{signal_id} دیگر در انتظار بررسی نیست."
            if is_cb:
                await q_or_msg.edit_message_text(message)
            else:
                await q_or_msg.reply_text(message)
            return
        status = await deliver_approval(context.bot, signal_id)
        text = (
            f"✅  <b>سیگنال #{signal_id} در ربات تأیید شد!</b>\n{SEP}\n\n"
            f"{type_label}  <b>{esc(d.get('coin')) or '—'}</b>{dir_part}{risk_part}\n"
            f"{SEP}\n\n"
            f"🚀  درجه‌ی شما ({esc(access.get_role_label(role))}) نیاز به تأیید ادمین نداره — "
            f"{status}"
            f"{risk_warning}"
        )
    else:
        text = (
            f"✅  <b>سیگنال #{signal_id} ثبت شد!</b>\n{SEP}\n\n"
            f"{type_label}  <b>{esc(d.get('coin')) or '—'}</b>{dir_part}{risk_part}\n"
            f"{SEP}\n\n⏳  منتظر تأیید ادمین/VIP Helper باش..."
            f"{risk_warning}"
        )
    kb = InlineKeyboardMarkup([[btn("🔙  منوی اصلی", "back_main", "primary")]])

    if is_cb:
        await q_or_msg.edit_message_text(text, reply_markup=kb, parse_mode=ParseMode.HTML)
    else:
        await q_or_msg.reply_html(text, reply_markup=kb)

    # اطلاع به Admin/VIP Helper — برای سیگنال‌های منتشرشده‌ی خودکار فقط جنبه‌ی
    # اطلاع‌رسانیه (بدون دکمه‌ی تأیید/رد، چون از قبل منتشر شده و اقدامی لازم نیست).
    try:
        from signal_bot.site import auth as site_auth
        notify_ids = set(site_auth.get_admin_ids())
    except Exception:
        notify_ids = {int(uid) for uid in ADMIN_IDS}
    notify_ids |= {uid for uid, _, _ in staff_repo.list_vip_helpers()}
    header = (f"✅  <b>سیگنال #{signal_id} در ربات خودکار تأیید شد</b>  —  {type_label}\n{SEP}\n"
              if auto_published else
              f"🔔  <b>سیگنال جدید #{signal_id}</b>  —  {type_label}\n{SEP}\n")
    admin_caption = (
        header +
        f"👤  {esc(user.full_name)} (@{esc(user.username) or '—'})  —  {esc(access.get_role_label(role))}\n"
        f"{esc(d.get('coin')) or '—'}{dir_part}{risk_part}"
    )
    if d.get("description"):
        admin_caption += f"\n📝  {esc(d['description'][:300])}"

    review_kb = None if auto_published else approve_reject_kb(signal_id)
    for admin_id in notify_ids:
        if signal_type == "full" and d.get("photo_file_id"):
            await safe_send_photo(context.bot, chat_id=admin_id, photo=d["photo_file_id"],
                                  caption=admin_caption, reply_markup=review_kb,
                                  parse_mode=ParseMode.HTML)
        else:
            await safe_send_message(context.bot, chat_id=admin_id, text=admin_caption,
                                    reply_markup=review_kb, parse_mode=ParseMode.HTML)


async def handle_step_fast_coin(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    # عمداً upper/heuristic نمی‌کنیم — این یه فیلد مشخص و صریحه (نه متن آزاد)،
    # ممکنه آدرس قرارداد (حساس به بزرگی/کوچکی حروف) هم باشه.
    coin = text.strip()[:50]
    context.chat_data["coin"] = coin
    if not conversation_state.set_step(context.chat_data, "fast_direction", step_key="signal_step"):
        context.chat_data.clear()
        await update.message.reply_text("این مرحله منقضی شده؛ از منو دوباره شروع کن.")
        return
    token = context.chat_data.get(conversation_state.TOKEN_KEY)
    await update.message.reply_html(
        f"<b>⚡  Fast Call</b>\n{SEP}\n\n"
        f"🪙  کوین: <b>{esc(coin)}</b>\n\nجهت رو انتخاب کن (اختیاری):",
        reply_markup=direction_kb(token)
    )


async def handle_step_full_content(update: Update, context: ContextTypes.DEFAULT_TYPE, user, text):
    """Full Signal متنی — وقتی کاربر به‌جای عکس، تحلیلش رو تایپ می‌کنه."""
    coin, direction = _parse_signal_text(text)
    context.chat_data["coin"]          = coin
    context.chat_data["direction"]     = direction
    context.chat_data["description"]   = text
    context.chat_data["photo_file_id"] = ""
    await submit_signal(update.message, context, user, signal_type="full")


# ══════════════════════════════════════════════════════════
#  دستورهای گروهی — یک‌پیامی و بدون نیاز به state (برای محیط شلوغ گروه)
# ══════════════════════════════════════════════════════════
async def cmd_fastcall(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """/fastcall COIN [long|short] [alt|dex|stock|irbourse] — قابل استفاده در گروه یا دایرکت."""
    user = update.effective_user
    users_repo.register_user(user.id, user.username, user.full_name)
    if not bot_policy.can_submit_signal(user.id):
        return
    if users_repo.is_blocked(user.id) and not access.is_admin(user.id):
        return

    ok, msg = await check_daily_limit(user)
    if not ok:
        await update.message.reply_text(msg)
        return

    raw = (update.message.text or "").split(maxsplit=1)
    args_text = raw[1].strip() if len(raw) > 1 else ""
    if not args_text:
        await update.message.reply_text(
            "استفاده: /fastcall COIN [long/short] [alt/dex/stock/irbourse] [low/high]\n"
            "مثال: /fastcall PEPE long dex high\n"
            "کانال و سطح ریسک اختیاری‌ان، پیش‌فرض «آلت‌کوین» و «کم‌ریسک»."
        )
        return

    tokens = args_text.split()
    coin = tokens[0][:50]
    direction = _detect_direction(args_text)
    channel, _rest = _extract_channel(tokens[1:])
    risk_level, _rest = _extract_risk(_rest)

    context.chat_data.clear()
    context.chat_data["coin"] = coin
    context.chat_data["direction"] = direction
    context.chat_data["description"] = ""
    context.chat_data["channel"] = channel
    context.chat_data["risk_level"] = risk_level
    await submit_signal(update.message, context, user, signal_type="fast")


async def cmd_fullsignal(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    /fullsignal [کوین] [long/short] [توضیح] — قابل استفاده در گروه یا دایرکت.
    هم به‌صورت متنی تنها، هم به‌صورت کپشنِ یک عکس قابل استفاده‌ست (بدون عکس هم کار می‌کنه).
    """
    user = update.effective_user
    users_repo.register_user(user.id, user.username, user.full_name)
    if not bot_policy.can_submit_signal(user.id):
        return
    if users_repo.is_blocked(user.id) and not access.is_admin(user.id):
        return

    ok, msg = await check_daily_limit(user)
    if not ok:
        await update.message.reply_text(msg)
        return

    raw_text = update.message.text or update.message.caption or ""
    parts = raw_text.split(maxsplit=1)
    args_text = parts[1].strip() if len(parts) > 1 else ""

    photo_file_id = ""
    if update.message.photo:
        try:
            photo_file_id = update.message.photo[-1].file_id
        except (IndexError, AttributeError) as e:
            logging.warning(f"خطا در خوندن عکس /fullsignal کاربر {user.id}: {e}")

    if not photo_file_id and not args_text:
        await update.message.reply_text(
            "لطفاً عکس یا توضیح تحلیلت رو هم بفرست.\n"
            "استفاده: /fullsignal [کوین] [long/short] [توضیح]\n"
            "یا عکس رو با کپشن /fullsignal بفرست."
        )
        return

    coin, direction = _parse_signal_text(args_text)
    context.chat_data.clear()
    context.chat_data["coin"] = coin
    context.chat_data["direction"] = direction
    context.chat_data["description"] = args_text
    context.chat_data["photo_file_id"] = photo_file_id
    # ⚠️ عمداً برخلاف cmd_fastcall، اینجا از args_text کانال استخراج نمی‌کنیم:
    # args_text عیناً می‌شه description (متن آزاد تحلیل)، پس یه match هیوریستیک
    # می‌تونست کلمه‌ای مثل "dex" وسط توضیح واقعی کاربر رو اشتباهی به‌عنوان
    # انتخاب کانال بگیره و از description حذفش کنه. با نبود این خط، channel
    # خودش تو submit_signal روی DEFAULT_CHANNEL می‌مونه — دقیقاً رفتار قبلی.
    await submit_signal(update.message, context, user, signal_type="full")


async def _call_command(update, action):
    import json
    from signal_bot.services.website_sync import Refused, enabled, operation, open_calls, request, workspace_button
    from signal_bot.site.feature_controls import is_enabled

    user, message = update.effective_user, update.effective_message
    if (not enabled() or not user or not message or not bot_policy.is_private(update)
            or not bot_policy.can_submit_signal(user.id) or bot_policy.is_blocked(user.id)
            or not is_enabled("bot.main.submit_signal")):
        return
    parts = (message.text or "").split(maxsplit=1)
    raw = parts[1] if len(parts) == 2 else ""
    if action == "draft":
        if not raw:
            await open_calls(user, message, "new")
            return
        try:
            draft = json.loads(raw)
            if not isinstance(draft, dict):
                raise ValueError()
        except (ValueError, RecursionError):
            await message.reply_text("برای فرم ثبت، /call_draft را بدون متن بفرستید. ورودی پیشرفته باید JSON معتبر باشد.")
            return
        fields = {"draft": draft}
    else:
        pieces = raw.split(maxsplit=2)
        kinds = ("TARGET_REACHED", "STOP_HIT", "ENTRY_FILLED", "PARTIAL_EXIT",
                 "CLOSED", "AMENDMENT", "COMMENTARY", "NOTE")
        if len(pieces) != 3 or pieces[1].upper() not in kinds:
            await message.reply_text("/call_event slug TARGET_REACHED توضیح نتیجه\n" + " · ".join(kinds))
            return
        fields = {"slug": pieces[0], "event": {"eventType": pieces[1].upper(), "body": {
            "schemaVersion": 1, "blocks": [{"type": "paragraph", "content": [
                {"type": "text", "text": pieces[2]}]}]}}}
    try:
        source = f"command:{message.chat_id}:{message.message_id}"
        result = await request(action, actor=str(user.id), operation=operation(user.id, source), **fields)
        title = "پیش‌نویس ثبت شد." if action == "draft" else "رویداد سیگنال ثبت شد."
        await message.reply_text(title, reply_markup=workspace_button("call-" + result["callId"], "مشاهده سیگنال"))
    except Refused as error:
        await message.reply_text(str(error))


async def call_draft(update, context):
    await _call_command(update, "draft")


async def call_event(update, context):
    await _call_command(update, "event")
