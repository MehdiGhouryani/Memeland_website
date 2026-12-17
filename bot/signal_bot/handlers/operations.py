"""Operational commands; restricted to owners in private chats."""
import asyncio
import os
import logging

from telegram import Update
from telegram.constants import ParseMode
from telegram.ext import ContextTypes
from signal_bot.config import settings
from signal_bot.services import access, outbox, worker_monitor
from signal_bot.site import auth as site_auth
from signal_bot.utils import esc
from signal_bot.logger import get_recent_logs, log_stats, LOG_FILE


def _authorized(update):
    return bool(update.effective_user and update.effective_chat
                and update.effective_chat.type == "private"
                and access.is_admin(update.effective_user.id))


async def handle_logs_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    لاگ‌های اخیر سرور — با فیلتر.

    قبلاً فقط «N خط آخر» بود. مشکل عملی: لاگ پر از خطوط روتین INFO می‌شه و
    برای پیدا کردن یه خطا باید چند بار /logs 100 می‌زدی و چشمی می‌گشتی.
    حالا:
        /logs            →  ۳۰ خط آخر
        /logs 80         →  ۸۰ خط آخر
        /logs err        →  فقط ERROR
        /logs warn       →  WARNING و بالاتر
        /logs js         →  فقط لاگ‌های کلاینت وب‌اپ
        /logs auth       →  هر خطی که «auth» توش باشه
        /logs err 60     →  ۶۰ خط آخر از ERROR ها
        /logs file       →  ارسال فایل کامل
    """
    user_id = update.effective_user.id
    if not _authorized(update):
        return

    args = [a.lower() for a in (context.args or [])]

    if "file" in args:
        if os.path.exists(LOG_FILE):
            with open(LOG_FILE, "rb") as doc:
                await update.message.reply_document(
                    document=doc, filename="memeland_bot.log", caption="📄 لاگ کامل سرور"
                )
        else:
            await update.message.reply_text("فایل لاگ هنوز ایجاد نشده است.")
        return

    lines_count = 30
    level = None
    contains = None
    _ALIASES = {"err": "E", "error": "E", "warn": "W", "warning": "W", "info": "I", "debug": "D"}

    for a in args:
        if a.isdigit():
            lines_count = min(int(a), 120)
        elif a in _ALIASES:
            level = _ALIASES[a]
        elif a == "js":
            contains = "[js"
        else:
            contains = a

    recent_text = get_recent_logs(lines=lines_count, level=level, contains=contains)
    if len(recent_text) > 3800:
        recent_text = recent_text[-3800:]

    tag = []
    if level:
        tag.append({"E": "خطاها", "W": "هشدار به‌بالا", "I": "info", "D": "debug"}[level])
    if contains:
        tag.append(f"شامل «{contains}»")
    suffix = f" ({'، '.join(tag)})" if tag else ""

    await update.message.reply_text(
        f"📋 <b>آخرین {lines_count} خط لاگ{esc(suffix)}:</b>\n\n<code>{esc(recent_text)}</code>",
        parse_mode=ParseMode.HTML,
    )


async def handle_diag_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    /diag — یه عکس فوری از وضعیت سیستم، بدون نیاز به خوندن لاگ.

    این دستور دقیقاً برای جلوگیری از همون حلقه‌ی «لاگ بگیر، حدس بزن، دوباره
    دیپلوی کن» اضافه شده: هر چیزی که برای جواب دادن به «چرا وب‌اپ کار
    نمی‌کنه» لازمه، یک‌جا و با داده‌ی واقعی نشون داده می‌شه.
    """
    user_id = update.effective_user.id
    if not _authorized(update):
        return

    from signal_bot.site import signals as site_signals
    from signal_bot.site.db import DB_FILE as SITE_DB_FILE

    def ok(v):
        return "✅" if v else "❌"

    try:
        feed_total = site_signals.get_feed(limit=1).get("total", 0)
    except Exception:
        logging.exception("LegacyFeedCountFailed")
        feed_total = "نامشخص"

    in_env = user_id in settings.ADMIN_IDS
    in_staff = site_auth._is_staff_admin(user_id)
    stats = log_stats()

    from signal_bot.services import site_sync, durable_sync
    sync = await asyncio.to_thread(site_sync.sync_health)
    sync_queue_health = await asyncio.to_thread(durable_sync.pending_health)
    sync_pending = sync.get("sync_outbox_pending", {}) or {}
    field_drift = sync.get("field_drift", {}) or {}
    ob = outbox.stats()
    worker_health = worker_monitor.health_snapshot()
    worker_lines = []
    for worker in worker_health["workers"]:
        last_success = worker["last_success_age_sec"]
        last_label = "هنوز اجرا نشده" if last_success is None else f"{last_success}ث"
        line = f"• {worker['name']}: {worker['status']} | آخرین موفق: {last_label}"
        if worker["consecutive_failures"]:
            line += f" | خطاهای پیاپی: {worker['consecutive_failures']}"
        if worker["last_error"]:
            line += f" | {esc(worker['last_error'])[:100]}"
        worker_lines.append(line)
    staff = site_auth.get_staff_list()
    n_admin = sum(1 for r in staff if r["role"] == "admin")
    n_helper = sum(1 for r in staff if r["role"] == "vip_helper")
    n_trader = len(staff) - n_admin - n_helper

    lines = [
        "🩺 <b>وضعیت سیستم</b>",
        "",
        "<b>هویت شما</b>",
        f"• آیدی: <code>{user_id}</code>",
        f"• در ADMIN_IDS ({len(settings.ADMIN_IDS)} نفر): {ok(in_env)}",
        f"• در جدول staff: {ok(in_staff)}",
        "",
        "<b>دیتابیس</b>",
        f"• بات: <code>{esc(os.path.abspath(settings.DB_FILE))}</code>",
        f"• سایت قدیمی: <code>{esc(os.path.abspath(SITE_DB_FILE))}</code>",
        f"• سیگنال در فید سایت: <b>{feed_total}</b>",
        f"• سشن‌های فعال: {site_auth.count_sessions()}",
        "",
        "<b>اتصال به سایت جدید فعال نیست.</b>",
        f"• SITE_URL: <code>{esc(settings.SITE_URL or '—')}</code>",
        "",
        "<b>سینک ربات ↔ پایگاه قدیمی سایت</b>",
        f"• وضعیت: {'✅ همگام' if sync.get('in_sync') else '⚠️ ناهمگام'}",
        f"• سیگنال ربات (approved): {sync.get('bot_approved', '?')}",
        f"• سیگنال سایت: {sync.get('site_total', '?')}",
        f"• در ربات هست/در سایت نیست: {sync.get('bot_missing_in_site', '?')}",
        f"• در سایت هست/در ربات نیست: {sync.get('site_missing_in_bot', '?')}",
        f"• Outbox منتظر: بات {sync_pending.get('bot', '?')} | سایت {sync_pending.get('site', '?')}",
        f"• قدیمی‌ترین Outbox فعال: بات {sync_queue_health['bot']['oldest_active_age_sec']}ث | سایت {sync_queue_health['site']['oldest_active_age_sec']}ث",
        f"• Retryهای فعال: بات {sync_queue_health['bot']['retrying']} (حداکثر تلاش {sync_queue_health['bot']['max_attempts']}) | سایت {sync_queue_health['site']['retrying']} (حداکثر تلاش {sync_queue_health['site']['max_attempts']})",
        (f"• آخرین خطای سینک: {esc(sync_queue_health['bot']['last_error'] or sync_queue_health['site']['last_error'])[:100]}" if (sync_queue_health['bot']['last_error'] or sync_queue_health['site']['last_error']) else ""),
        f"• لینک معیوب/یتیم: {sync.get('link_mismatches', 0) + sync.get('dangling_bot_links', 0) + sync.get('dangling_site_links', 0)}",
        f"• اختلاف فیلدهای مشترک: {sum(field_drift.values())}",
        ("" if sync.get("in_sync") else "• ترمیم: <code>/sync_all apply</code>"),
        "",
        "<b>اعلان‌ها (صف ارسال)</b>",
        f"• ارسال: {'✅ روشن' if ob['enabled'] else '⛔️ خاموش'} | آزمایشی: {'بله' if ob['dry_run'] else 'خیر'}",
        f"• در صف: {ob['pending']} | ارسال‌شده ۲۴ساعت: {ob['sent_24h']} | شکست: {ob['dead']} | بلاک‌کرده: {ob['blocked_users']}",
        f"• بازیابی با نتیجه نامعلوم: {ob['recovered_24h']} در ۲۴ساعت (کل: {ob['recovered_total']})",
        f"• Retry فعال: {ob['retrying']} | قدیمی‌ترین کار فعال: {ob['oldest_active_age_sec']} ثانیه",
        "",
        (f"• آخرین خطای اعلان: {esc(ob['last_error'])[:100]}" if ob['last_error'] else ""),
        "",
        "<b>Workerهای زمان‌بندی‌شده</b>",
        f"• سلامت Scheduler: {worker_health['status']} | Worker حیاتی سالم: {worker_health['required_healthy']}/{worker_health['required_total']}",
        *worker_lines,
        "",
        "<b>کادر و نقش‌ها</b>",
        f"• مدیر: {n_admin} | دستیار: {n_helper} | تریدر ویژه: {n_trader}",
        "",
        "<b>لاگ</b>",
        f"• حجم: {stats.get('size_kb', 0)} کیلوبایت",
        f"• خطا: {stats.get('errors', 0)} | هشدار: {stats.get('warnings', 0)}",
        "",
        "<i>برای جزئیات: /logs err 40</i>",
    ]
    await update.message.reply_text("\n".join(lines), parse_mode=ParseMode.HTML)


async def handle_sync_all_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    /sync_all        →  فقط گزارش می‌دهد، چیزی نمی‌نویسد
    /sync_all apply  →  واقعاً هر دو جهت را همگام می‌کند

    چرا لازم است: سینک لحظه‌ای فقط سیگنال‌های *جدید* را درست می‌کند. هرچه
    پیش از این نسخه ثبت شده، همچنان فقط در یک طرف وجود دارد — همان علامتی
    که دیده شد: «سیگنال‌های قبلی فقط در چت دیده می‌شوند».
    """
    if not _authorized(update):
        return

    from signal_bot.services import site_sync

    args = context.args or []
    apply = len(args) == 1 and args[0].lower() in ("apply", "yes", "اعمال")
    if args and not apply:
        await update.message.reply_text("برای گزارش /sync_all و برای اجرا /sync_all apply را بفرستید.")
        return
    msg = await update.message.reply_text("⏳ در حال بررسی پایگاه قدیمی سایت…")
    try:
        st = await site_sync.reconcile(dry_run=not apply)
    except Exception:
        logging.exception("SyncReconcileFailed")
        await msg.edit_text("❌ بررسی کامل نشد. پیش از تلاش مجدد /sync_all را اجرا کنید.")
        return

    mode = "گزارش اجرا" if apply else "پیش‌نمایش بدون تغییر"
    links = st["links_repaired"] if apply else st["link_repair_candidates"]
    link_label = "پیوندهای ترمیم‌شده" if apply else "پیوندهای قابل ترمیم"
    body = (
        f"<b>{mode} | ربات و پایگاه قدیمی سایت</b>\n"
        "اتصال به سایت جدید در این گزارش بررسی نمی‌شود.\n"
        f"سیگنال‌های تأییدشدهٔ ربات: {st['bot_total']} | سایت: {st['site_total']}\n"
        f"از ربات به سایت: {st['bot_to_site']}\n"
        f"از سایت به ربات: {st['site_to_bot']}\n"
        f"{link_label}: {links}\n"
    )
    failed = (st["bot_failed"] + st["site_failed"] + st["link_repair_failed"]
              + st["result_failed"] + st.get("outbox", {}).get("failed", 0))
    if failed:
        body += f"⚠️ تلاش‌های ناموفق: {failed} (انتقال نتیجه: {st['result_failed']})\n"
    try:
        health = await asyncio.to_thread(site_sync.sync_health)
    except Exception:
        logging.exception("SyncAuditFailed")
        health = {}
    if "error" in health or "in_sync" not in health:
        body += "⚠️ وضعیت نهایی قابل بررسی نیست."
    else:
        pending = sum(health["sync_outbox_pending"].values())
        body += f"رویدادهای در صف یا در حال پردازش: {pending}\n"
        if health["in_sync"] and not failed:
            body += "✅ ممیزی اختلافی پیدا نکرد."
        elif not health["in_sync"]:
            body += "⚠️ اختلاف داده یا رویداد پردازش‌نشده باقی مانده است."
        if not apply and (links or pending or st["bot_to_site"] or st["site_to_bot"]):
            body += "\nبرای اجرای همگام‌سازی: <code>/sync_all apply</code>"
    if apply:
        body += "\nتصاویر سیگنال‌های قدیمی منتقل نمی‌شوند."

    await msg.edit_text(body, parse_mode=ParseMode.HTML)


async def handle_wipe_sessions_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """
    /wipe_sessions confirm

    🔒 پیرو دور اول امنیتی: قبل از اون پچ، مسیر X-Telegram-User-Id هم
    ارتقای کامل دسترسی رو ممکن می‌کرد و هم یه توکن سشن واقعیِ ۳۰روزه صادر
    می‌کرد. آسیب‌پذیری بسته شده، ولی هر توکنی که *قبل* از دیپلوی پچ صادر
    شده، همچنان تو جدول sessions زنده‌ست — و get_session() فرقی بین «توکنِ
    صادرشده از مسیر امن» و «توکنِ صادرشده قبل از فیکس» نمی‌ذاره.
    این دستور همه‌ی سشن‌ها رو یک‌جا باطل می‌کنه (همه باید دوباره وارد وب‌اپ
    بشن، که خودکار و بی‌درده). توصیه: یه‌بار، بلافاصله بعد از دیپلوی پچ
    امنیتی، اجرا بشه.
    """
    user_id = update.effective_user.id
    if not _authorized(update):
        return
    if not context.args or context.args[0].lower() != "confirm":
        await update.message.reply_text(
            "⚠️ این دستور همه‌ی نشست‌های فعال وب‌اپ رو باطل می‌کنه (همه باید "
            "دوباره وارد بشن).\nبرای تأیید:\n<code>/wipe_sessions confirm</code>",
            parse_mode=ParseMode.HTML,
        )
        return
    n = site_auth.count_sessions()
    site_auth.wipe_all_sessions()
    await update.message.reply_text(f"✅ {n} نشست باطل شد. همه باید دوباره وب‌اپ رو باز کنند.")


async def handle_website_status(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Check the current website separately from legacy SQLite diagnostics."""
    if not _authorized(update):
        return
    from signal_bot.services import website_status

    ok, report = await website_status.check()
    title = "✅ اتصال عمومی سایت سالم است" if ok else "⚠️ اتصال عمومی سایت نیاز به بررسی دارد"
    await update.message.reply_text(f"{title}\n{report}", parse_mode=None)


async def handle_vip_check(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if not _authorized(update):
        return
    from signal_bot.services import vip_group

    args = context.args or []
    raw = args[0] if len(args) == 1 else ""
    if (not raw.isascii() or not raw.isdigit() or len(raw) > 16
            or raw.startswith("0") or int(raw) >= 2**53):
        await update.message.reply_text("مثال بررسی اشتراک بدون تغییر داده‌ها\n/vip_check 123456789")
        return
    try:
        report = await vip_group.compare_website_membership(int(raw))
    except Exception as error:
        logging.warning("Membership comparison unavailable (%s)", type(error).__name__)
        report = "مقایسه اشتراک ممکن نشد. اتصال داخلی سایت و ربات را بررسی کنید."
    await update.message.reply_text(report, parse_mode=None)
