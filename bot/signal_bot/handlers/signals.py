"""
دامنه سیگنال: منوی ثبت سیگنال (Full Signal / Fast Call)، سیگنال‌های من، فید عمومی
سیگنال‌های فعال (بند ۴ و ۶ نیازمندی‌ها)، ثبت سیگنال گروهی از طریق دستور، و
خودگزارش‌دهی/آپدیت نتیجه توسط خودِ ثبت‌کننده‌ی سیگنال.

پترن ثبت‌نام (CallbackQueryHandler):
  signals_callback   → ^(menu_mysignals|mysig_open|mysig_approved|mysig_rejected|
                          menu_signal|sigtype_full|sigtype_fast|ch_.*|menu_activesignals|
                          fastcall_skipdir|menu_myresults|myresult_.*|selfresult_.*)$
  direction_callback → ^dir_        (فقط برای فینال‌کردن Fast Call از طریق دکمه در دایرکت)

MessageHandler/CommandHandler جدا (در main.py ثبت می‌شن، نه اینجا):
  photo_handler      → filters.PHOTO           (عکس در دایرکت؛ اگه کپشنش با
                                                 /fullsignal شروع بشه، به cmd_fullsignal
                                                 delegate می‌شه — چون CommandHandler
                                                 استاندارد کپشن رو چک نمی‌کنه، فقط text)
  cmd_fastcall       → CommandHandler("fastcall")    (ثبت Fast Call در گروه یا دایرکت)
  cmd_fullsignal     → CommandHandler("fullsignal")  (ثبت Full Signal متنی در گروه یا دایرکت)

⚠️ نکته معماری مهم: مراحل میانیِ فلوی مکالمه‌ای (منتظر عکس/متن هستیم) در
context.chat_data ذخیره می‌شن، نه context.user_data. چون user_data بین همه‌ی
چت‌های یک کاربر (دایرکت + هر گروهی) مشترکه، اگه اونجا ذخیره می‌شد، یک پیام کاملاً
بی‌ربط در یک گروه دیگه می‌تونست به‌عنوان ادامه‌ی یک فلوی نیمه‌کاره در دایرکت
اشتباهی پردازش بشه (این باگ واقعی بود، با تست پیدا شد). chat_data این مشکل رو
از ریشه حل می‌کنه چون مخصوص همون یک چته.

⚠️ نکته‌ی دوم، مرتبط: خودِ chat_data هم بین *کاربرهای مختلفِ همون یک گروه*
مشترکه (مخصوص چته، نه کاربر). برای همین signals_callback و direction_callback
(از طریق common.guard_callback و چک صریح خودشون) فقط تو دایرکت جواب می‌دن —
تا دکمه‌ی یک کاربر تو گروه توسط کاربر دیگه‌ای قابل‌سوءاستفاده نباشه.
دستورهای گروهی (/fastcall و /fullsignal) اصلاً از این state استفاده نمی‌کنن —
هر پیام کاملاً مستقل و یک‌مرحله‌ایه، پس همچنان تو گروه هم کار می‌کنن.
"""
import logging

from telegram import Update
from telegram.ext import ContextTypes
from telegram.constants import ParseMode

from signal_bot.config.settings import SEP, SIGNAL_TYPE_LABELS, PUBLIC_FEED_LIMIT, RESULT_LABEL, CHANNEL_LABELS, RISK_LEVEL_LABELS
from signal_bot.db import signals_repo, users_repo
from signal_bot.services import access, results, site_sync
from signal_bot.services.notify import safe_send_message, safe_send_photo
from signal_bot.formatters.texts import my_signals_text
from signal_bot.keyboards.keyboards import (
    mysignals_filter_kb, signal_menu_kb, back_main_kb, cancel_kb,
    signal_result_kb, my_results_list_kb, channel_picker_kb, risk_picker_kb
)
from signal_bot.utils import esc
from signal_bot.handlers.common import guard_callback
from signal_bot.handlers import signal_submission
from signal_bot.services import bot_policy, conversation_state


async def signals_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    guard = await guard_callback(update, context)
    if guard is None:
        return
    q, user, is_admin, is_vip_helper = guard
    data = q.data

    # ── سیگنال‌های من ─────────────────────────────────────
    if data == "menu_mysignals":
        await q.edit_message_text(
            "<b>📜  سیگنال‌های من</b>\n\nفیلتر رو انتخاب کن:",
            reply_markup=mysignals_filter_kb(), parse_mode=ParseMode.HTML
        )
    elif data == "mysig_open":
        await q.edit_message_text(my_signals_text(user.id, "pending"),
                                  reply_markup=mysignals_filter_kb(), parse_mode=ParseMode.HTML)
    elif data == "mysig_approved":
        await q.edit_message_text(my_signals_text(user.id, "approved"),
                                  reply_markup=mysignals_filter_kb(), parse_mode=ParseMode.HTML)
    elif data == "mysig_rejected":
        await q.edit_message_text(my_signals_text(user.id, "rejected"),
                                  reply_markup=mysignals_filter_kb(), parse_mode=ParseMode.HTML)

    # ── فید عمومی سیگنال‌های فعال (بند ۶) ──────────────────
    elif data == "menu_activesignals":
        await _show_active_signals(q, context)

    # ── منوی ثبت سیگنال: انتخاب نوع (بند ۴) ────────────────
    elif data == "menu_signal":
        role       = users_repo.get_role(user.id)
        limit      = access.get_daily_limit(role)
        used_today = signals_repo.daily_signal_count(user.id)
        remaining  = max(0, limit - used_today)
        publish_note = (
            "بدون نیاز به تأیید — مستقیم منتشر می‌شه ✅" if access.is_auto_publish_role(role)
            else "قبل از انتشار باید Admin/VIP Helper تأییدش کنه ⏳"
        )
        await q.edit_message_text(
            f"<b>📡  ثبت سیگنال جدید</b>\n{SEP}\n\n"
            f"📸  <b>Full Signal</b> — عکس تحلیلت رو بفرست، یا اگه عکس نداری متنی بنویس\n"
            f"⚡  <b>Fast Call</b> — معرفی سریع یه کوین/توکن (بدون Entry/TP)\n\n"
            f"💡  توی گروه هم می‌تونی مستقیم با دستور /fastcall یا /fullsignal ثبت کنی.\n"
            f"{SEP}\n"
            f"🎖  درجه‌ت: <b>{access.get_role_label(role)}</b>  —  {publish_note}\n"
            f"📊  سقف امروز: <b>{used_today}/{limit}</b> استفاده‌شده  ({remaining} باقی‌مونده)\n"
            f"{SEP}",
            reply_markup=signal_menu_kb(), parse_mode=ParseMode.HTML
        )

    elif data == "sigtype_full":
        ok, msg = await signal_submission.check_daily_limit(user)
        if not ok:
            await q.answer(msg, show_alert=True)
            return
        token = conversation_state.start(
            context.chat_data, "choose_channel", step_key="signal_step",
            pending_type="full",
        )
        await q.edit_message_text(
            f"<b>📸  Full Signal</b>\n{SEP}\n\nاول کانال/دسته‌ی این سیگنال رو انتخاب کن:",
            reply_markup=channel_picker_kb(token), parse_mode=ParseMode.HTML
        )

    elif data == "sigtype_fast":
        ok, msg = await signal_submission.check_daily_limit(user)
        if not ok:
            await q.answer(msg, show_alert=True)
            return
        token = conversation_state.start(
            context.chat_data, "choose_channel", step_key="signal_step",
            pending_type="fast",
        )
        await q.edit_message_text(
            f"<b>⚡  Fast Call</b>\n{SEP}\n\nاول کانال/دسته‌ی این سیگنال رو انتخاب کن:",
            reply_markup=channel_picker_kb(token), parse_mode=ParseMode.HTML
        )

    # ── انتخاب کانال (قدم تازه، بین انتخاب نوع سیگنال و پرسیدن محتوا/کوین) ──
    # قبلاً این مفهوم اصلاً وجود نداشت؛ سیگنال‌ها همیشه channel="alt" هاردکد
    # به سایت سینک می‌شدن، فارغ از این‌که واقعاً دکس/بورس بود یا نه.
    elif data.startswith("ch_"):
        channel, separator, token = data[3:].rpartition("_")
        if (
            not separator
            or not conversation_state.is_active(
                context.chat_data, "choose_channel",
                step_key="signal_step", token=token,
            )
        ):
            await q.edit_message_text("این دکمه قدیمی یا منقضی شده است. از منو دوباره شروع کن.", reply_markup=back_main_kb())
            return
        pending = context.chat_data.get("pending_type")
        if pending not in ("full", "fast") or channel not in CHANNEL_LABELS:
            await q.edit_message_text("انتخاب نامعتبر است؛ از منو دوباره شروع کن.", reply_markup=back_main_kb())
            return
        context.chat_data["channel"] = channel
        conversation_state.set_step(context.chat_data, "choose_risk", step_key="signal_step")
        # ⚠️ فیچر جدید: بعد از کانال، سطح ریسک رو می‌پرسیم؛ فقط بعدش می‌ریم
        # سراغ محتوا/کوین. دقیقاً هم‌الگو با قدمِ کانال (که خودش قبلاً همینجوری
        # اضافه شده بود).
        await q.edit_message_text(
            f"{'📸  Full Signal' if pending == 'full' else '⚡  Fast Call'}  ·  {CHANNEL_LABELS[channel]}\n{SEP}\n\n"
            f"سطح ریسک این سیگنال چقدره؟",
            reply_markup=risk_picker_kb(token), parse_mode=ParseMode.HTML
        )

    elif data.startswith("risk_"):
        risk_level, separator, token = data[5:].rpartition("_")
        if (
            not separator
            or not conversation_state.is_active(
                context.chat_data, "choose_risk",
                step_key="signal_step", token=token,
            )
        ):
            await q.edit_message_text("این دکمه قدیمی یا منقضی شده است. از منو دوباره شروع کن.", reply_markup=back_main_kb())
            return
        pending = context.chat_data.get("pending_type")
        if pending not in ("full", "fast") or context.chat_data.get("channel") not in CHANNEL_LABELS:
            await q.edit_message_text("این مرحله منقضی شده. از منو دوباره شروع کن.", reply_markup=back_main_kb())
            return
        if risk_level not in RISK_LEVEL_LABELS:
            await q.edit_message_text("سطح ریسک نامعتبر است؛ از منو دوباره شروع کن.", reply_markup=back_main_kb())
            return
        context.chat_data["risk_level"] = risk_level
        channel = context.chat_data["channel"]
        if pending == "full":
            conversation_state.set_step(context.chat_data, "full_content", step_key="signal_step")
            await q.edit_message_text(
                f"<b>📸  Full Signal</b>  ·  {CHANNEL_LABELS[channel]}  ·  {RISK_LEVEL_LABELS[risk_level]}\n{SEP}\n\n"
                f"عکس تحلیل/سیگنالت رو بفرست، یا اگه عکس نداری، همینجا متنی بنویسش.\n"
                f"می‌تونی اسم کوین و جهت (Long/Short) رو هم داخلش بنویسی — اختیاریه.",
                reply_markup=cancel_kb(), parse_mode=ParseMode.HTML
            )
        else:
            conversation_state.set_step(context.chat_data, "fast_coin", step_key="signal_step")
            await q.edit_message_text(
                f"<b>⚡  Fast Call</b>  ·  {CHANNEL_LABELS[channel]}  ·  {RISK_LEVEL_LABELS[risk_level]}\n{SEP}\n\n"
                f"🪙  اسم کوین/توکن (یا آدرس قرارداد) رو بنویس:\nمثال: <code>PEPE</code>",
                reply_markup=cancel_kb(), parse_mode=ParseMode.HTML
            )

    elif data.startswith("fastcall_skipdir_"):
        token = data.rsplit("_", 1)[-1]
        if (
            not conversation_state.is_active(
                context.chat_data, "fast_direction",
                step_key="signal_step", token=token,
            )
            or context.chat_data.get("pending_type") != "fast"
            or not context.chat_data.get("coin")
        ):
            await q.edit_message_text("این مرحله منقضی شده یا قبلاً تکمیل شده است.", reply_markup=back_main_kb())
            return
        context.chat_data["direction"] = None
        await signal_submission.submit_signal(q, context, user, signal_type="fast", require_flow=True)

    # ── خودگزارش‌دهی/آپدیت نتیجه توسط خودِ ثبت‌کننده ──────────
    # طبق خواسته‌ی کارفرما: کسی که سیگنال داده، خودش نتیجه رو ثبت کنه و امتیاز
    # بگیره؛ اگه بعداً سود بیشتر شد (مثلاً ۲ایکس → ۱۰ایکس)، بتونه دوباره آپدیتش
    # کنه و نتیجه‌ی جدید جایگزین/ملاک بشه. موتور امتیازدهی مشترکه با ادمین
    # (services/results.py) پس دوبار پیاده‌سازی نشده.
    elif data == "menu_myresults":
        rows = signals_repo.get_self_reportable_signals(user.id, limit=15)
        if not rows:
            await q.edit_message_text(
                "هنوز سیگنال تأییدشده‌ای نداری که نتیجه‌ش رو ثبت کنی.",
                reply_markup=back_main_kb()
            )
            return
        await q.edit_message_text(
            f"<b>🎯  ثبت/آپدیت نتیجه‌ی سیگنال‌هام</b>\n{SEP}\n\n"
            f"سیگنالی که می‌خوای نتیجه‌ش رو ثبت یا آپدیت کنی رو انتخاب کن:",
            reply_markup=my_results_list_kb(rows), parse_mode=ParseMode.HTML
        )

    elif data.startswith("myresult_"):
        sid = int(data.split("_", 1)[1])
        row = signals_repo.get_signal_for_result(sid)
        if not row or row[0] != user.id:
            await q.answer("این سیگنال مال شما نیست!", show_alert=True)
            return
        _, coin, direction, status, result, points = row
        if status != "approved":
            await q.answer("این سیگنال هنوز تأیید نشده!", show_alert=True)
            return
        current = f"\nنتیجه‌ی فعلی: {RESULT_LABEL.get(result, result)}" if result != "open" else ""
        dir_part = f" {direction}" if direction else ""
        await q.edit_message_text(
            f"<b>#{sid}</b>  {esc(coin)}{dir_part}{current}\n\nنتیجه رو انتخاب کن:",
            reply_markup=signal_result_kb(sid, prefix="selfresult"), parse_mode=ParseMode.HTML
        )

    elif data.startswith("selfresult_"):
        parts = data.split("_", 2)
        sid, result_key = int(parts[1]), parts[2]
        row = signals_repo.get_signal_for_result(sid)
        if not row or row[0] != user.id:
            await q.answer("این سیگنال مال شما نیست!", show_alert=True)
            return
        outcome = results.apply_result(sid, result_key, set_by_user_id=user.id)
        if not outcome["ok"]:
            await q.answer("این سیگنال هنوز تأیید نشده!", show_alert=True)
            return
        await site_sync.push_signal_result(bot_signal_id=sid, result_key=result_key, points=outcome["new_points"])
        label = RESULT_LABEL.get(result_key, result_key)
        update_note = "" if outcome["is_first_time"] else " (اصلاح شد)"
        await q.edit_message_text(
            f"✅ <b>نتیجه‌ی #{sid} ثبت شد</b>{update_note}\nنتیجه: {label}",
            reply_markup=back_main_kb(), parse_mode=ParseMode.HTML,
        )


async def _show_active_signals(q, context):
    """Public active Calls; no rank or score labels."""
    try:
        rows = signals_repo.get_public_feed(limit=PUBLIC_FEED_LIMIT)
    except Exception as e:
        logging.error(f"خطا در خوندن فید عمومی سیگنال‌ها: {e}")
        await q.answer("⚠️  مشکلی پیش اومد، دوباره امتحان کن.", show_alert=True)
        return

    if not rows:
        await q.edit_message_text(
            f"<b>📶  سیگنال‌های فعال</b>\n{SEP}\n\n📭  فعلاً سیگنال بازی نیست",
            reply_markup=back_main_kb(), parse_mode=ParseMode.HTML
        )
        return

    await q.edit_message_text(f"<b>📶  سیگنال‌های فعال ({len(rows)})</b>", parse_mode=ParseMode.HTML)
    for (sid, uid, name, uname, role, coin, direction, entry, sl, tp,
         signal_type, photo_file_id, description, created) in rows:
        display = esc(name or (f"@{uname}" if uname else "کاربر"))
        type_label = SIGNAL_TYPE_LABELS.get(signal_type, signal_type)
        dir_part = ""
        if direction:
            emoji = "🟢" if direction == "LONG" else "🔴"
            dir_part = f"  {emoji} {direction}"
        price_part = ""
        if entry or sl or tp:
            price_part = f"💵{entry or '—'}  🛑{sl or '—'}  🎯{tp or '—'}\n"
        caption = (
            f"<b>#{sid}</b>  {type_label}  <b>{esc(coin) or '—'}</b>{dir_part}\n"
            f"👤  {display}\n"
            f"{price_part}"
            f"🕐  {created[:16]}"
        )
        if description:
            caption += f"\n📝  {esc(description[:200])}"

        if signal_type == "full" and photo_file_id:
            await safe_send_photo(context.bot, chat_id=q.message.chat_id, photo=photo_file_id,
                                  caption=caption, parse_mode=ParseMode.HTML)
        else:
            await safe_send_message(context.bot, chat_id=q.message.chat_id, text=caption,
                                    parse_mode=ParseMode.HTML)
