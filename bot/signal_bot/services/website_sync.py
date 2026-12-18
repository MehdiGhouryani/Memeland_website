"""Authenticated website commands and durable change consumption by one bot process."""
import asyncio
import hashlib
from signal_bot.services.bridge_signing import proof
import json
import logging
import os
import secrets
import time

import aiohttp

from signal_bot.services import website_account, research_feed


def enabled():
    return bool(os.getenv("TELEGRAM_SYNC_KEY", "").strip())


def operation(actor, source):
    return hashlib.sha256(f"telegram:{actor}:{source}".encode()).hexdigest()


class Refused(ValueError):
    pass


async def request(action, **fields):
    key = os.getenv("TELEGRAM_SYNC_KEY", "")
    if len(key) < 32 or key == os.getenv("MINI_BRIDGE_KEY") or not website_account.enabled():
        raise Refused("تنظیمات اتصال سایت کامل نیست.")
    port = int(os.getenv("MINI_WEBSITE_PORT", "3000"))
    if not 1 <= port <= 65535:
        raise Refused("پورت سایت نامعتبر است.")
    url = f"http://127.0.0.1:{port}/api/internal/v1/sync"
    body = json.dumps(dict(action=action, **fields), sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    for attempt in range(2):
        prefix = f"{int(time.time())}.{secrets.token_hex(16)}"
        headers = {"Content-Type": "application/json", "X-ML-Sync": proof("sync", key, prefix, body)}
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as client:
                async with client.post(url, data=body.encode(), headers=headers, allow_redirects=False) as response:
                    if response.status == 200:
                        return await response.json()
                    if response.status in (403, 409):
                        reason = (await response.json()).get("error")
                        raise Refused({
                            "NO_HISTORY": "سابقه اشتراک سایت پیدا نشد. ابتدا وضعیت را بررسی کنید.",
                            "CALL_NOT_FOUND": "سیگنال پیدا نشد. نامک را بررسی کنید.",
                            "CONFLICT": "اطلاعات تکراری یا وضعیت سیگنال نامعتبر است.",
                            "ACTIVE": "اشتراک فعال است. از تمدید استفاده کنید.",
                            "LIFETIME": "اشتراک بدون انقضا است.",
                            "INACTIVE": "اشتراک فعالی در سایت وجود ندارد.",
                            "STALE": "اشتراک تغییر کرده است. فهرست را تازه کنید.",
                            "DISABLED": "حساب غیرفعال است.",
                            "UNMAPPED": "حساب مدیریت تلگرام به سایت متصل نیست.",
                        }.get(reason, "سایت این عملیات را مجاز ندانست."))
                    if response.status < 500:
                        raise Refused("درخواست توسط سایت رد شد. تنظیمات و ورودی را بررسی کنید.")
                    raise ConnectionError("Website unavailable")
        except (aiohttp.ClientError, TimeoutError, ConnectionError):
            if attempt:
                raise Refused("پاسخ سایت دریافت نشد. پیش از تکرار، وضعیت را بررسی کنید.") from None
            await asyncio.sleep(0.25)


async def change_vip(actor, target, verb, message, days=None, period=None, callback=None):
    """Submit once per Telegram interaction. Never fall back to a legacy write."""
    from signal_bot.services import vip_group

    try:
        if not 0 < target < 2**53 or (days is not None and not 1 <= days <= 36500):
            raise Refused("شناسه یا تعداد روز نامعتبر است.")
        data = {"actor": str(actor), "target": str(target), "verb": verb}
        if days is not None:
            data["days"] = days
        if period is not None:
            data["expected"] = vip_group.website_version(target, period)
        source = "callback:" + callback if callback else f"message:{message.chat_id}:{message.message_id}"
        result = await request("vip", operation=operation(actor, source), **data)
        expiry = result["expiresAt"]
        suffix = ("\nانقضا · " + expiry) if expiry else ""
        await message.reply_text(f"✅ اشتراک سایت برای {target} به‌روز شد.{suffix}\nهمگام‌سازی گروه در صف است.")
    except Refused as error:
        await message.reply_text(str(error))


async def sync_job(context):
    from signal_bot.services import vip_group

    items = (await request("pending"))["items"]
    for row in items:
        number = row["id"]
        retry = False
        ack = {}
        try:
            change = await request("get", id=number)
            if change.get("kind") == "vip":
                ack["applied"] = change["active"]
                retry = not await vip_group.apply_website(context.bot, change)
            elif change.get("kind") == "article":
                from signal_bot.db import notify_repo
                from signal_bot.services import outbox
                if not notify_repo.broadcast_enabled():
                    retry = True
                else:
                    result = outbox.enqueue("website_article", number, notify_repo.audience_article_all(),
                                            {"change": number, "preview": notify_repo.dry_run()}, respect_cap=True)
                    retry = result["disabled"]
            elif not change.get("skip"):
                retry = not await enqueue_call(number, change)
        except Exception as error:
            logging.warning("WebsiteSync id=%s failed=%s", number, type(error).__name__)
            retry = True
        await request("finish", id=number, retry=retry, **ack)


async def enqueue_call(number, change):
    from signal_bot.db import notify_repo
    from signal_bot.services import announce, outbox

    if not notify_repo.broadcast_enabled():
        return False
    caller = int(change["caller"]) if change.get("caller") else None
    audience = notify_repo.audience_signal_subscribers(caller)
    if change["restricted"] and not notify_repo.dry_run():
        eligible = []
        for offset in range(0, len(audience), 200):
            batch = [str(uid) for uid in audience[offset:offset+200]]
            result = await request("audience", ids=batch)
            eligible.extend(int(uid) for uid in result["ids"] if uid in batch)
        audience = eligible
    payload = {"change": number, "preview": notify_repo.dry_run()}
    outbox.enqueue("website_call", number, audience, payload, respect_cap=True)
    channel = announce._channel_target()
    if channel and not change["restricted"] and not payload["preview"]:
        outbox.enqueue("website_channel", number, [channel], payload)
    return True


async def delivery(kind, chat_id, payload):
    """Never persist a private title or send a private setup into a channel."""
    from signal_bot.db import notify_repo, users_repo
    from signal_bot.services import announce, access

    if not enabled() or not notify_repo.broadcast_enabled():
        raise ConnectionError("Website delivery paused")
    channel = kind == "website_channel"
    preview = bool(payload["preview"])
    if preview != notify_repo.dry_run():
        return None
    if channel:
        if preview or str(chat_id) != str(announce._channel_target()):
            return None
    else:
        if preview and not access.is_admin(chat_id):
            return None
        if users_repo.is_blocked(chat_id):
            return None
    target = {} if channel else {"recipient": str(chat_id)}
    change = await request("get", id=payload["change"], **target)
    if change.get("skip"):
        return None
    if kind == "website_article":
        if change.get("kind") != "article":
            return None
        prefs = notify_repo.get_prefs(chat_id)
        if not preview and (not prefs["articles"] or prefs["bot_blocked"]):
            return None
        base = research_feed.origin(website=True)
        if not base:
            raise ConnectionError("Missing canonical origin")
        language = notify_repo.get_flag(f"article_language:{chat_id}", "fa")
        translations = {row["locale"]: row for row in change["translations"]}
        article = translations.get(language) or translations[change["source"]]
        english = language == "en"
        prefix = "/en" if article["locale"] == "en" else ""
        from urllib.parse import quote
        button = {"text": "Read article" if english else "خواندن مقاله",
                  "url": base + prefix + "/research/" + quote(article["slug"], safe="")}
        buttons = [[button]]
        if not preview:
            buttons.append([{"text": "Mute articles" if english else "لغو اعلان مقاله",
                             "callback_data": "notif_off_articles"}])
        title = ("New article" if english else "مقاله جدید") + " · " + article["locale"].upper()
        return {"text": ("🧪 " if preview else "") + title + "\n" + article["title"], "buttons": buttons}
    if change.get("kind") == "article" or (channel and change["restricted"]):
        return None
    if not channel and not preview:
        prefs = notify_repo.get_prefs(chat_id)
        if not prefs["signals"] or prefs["bot_blocked"]:
            return None
        caller = change.get("caller")
        if prefs["mode"] != "all" and not (caller and notify_repo.is_following(chat_id, int(caller))):
            return None
    base = research_feed.origin(website=True)
    if not base:
        raise ConnectionError("Missing canonical origin")
    if change["restricted"]:
        label = "به‌روزرسانی آلفا پلاس" if change["kind"] == "event" else "سیگنال جدید آلفا پلاس"
        button = {"text": "مشاهده در وب‌اپ", "web_app": base + "/market?channel=ALPHA_PLUS"}
    else:
        label = {"TARGET_REACHED": "هدف محقق شد", "STOP_HIT": "حد ضرر فعال شد",
                 "CLOSED": "معامله بسته شد", "AMENDMENT": "اصلاحیه سیگنال",
                 "ENTRY_FILLED": "ورود انجام شد", "PARTIAL_EXIT": "خروج بخشی از موقعیت"}.get(
                     change["event"], "به‌روزرسانی سیگنال" if change["event"] else "سیگنال جدید")
        label += "\n" + change["title"]
        button = {"text": "مشاهده جزئیات", "url": base + "/calls/" + change["slug"]}
    buttons = [[button]]
    if not channel and not preview:
        buttons.append([{"text": "لغو اعلان سیگنال", "callback_data": "notif_off_signals"}])
    return {"text": ("🧪 آزمایشی\n" if preview else "") + label, "buttons": buttons}


def workspace_button(workspace, label):
    from telegram import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
    base = research_feed.origin(website=True)
    if not base:
        raise Refused("نشانی سایت تنظیم نشده است.")
    return InlineKeyboardMarkup([[InlineKeyboardButton(
        label, web_app=WebAppInfo(url=base + "/?workspace=" + workspace))]])


async def open_calls(user, message, workspace="calls"):
    from signal_bot.services import bot_policy
    if not bot_policy.can_submit_signal(user.id) or bot_policy.is_blocked(user.id):
        return
    if message.chat.type != "private":
        await message.reply_text("مدیریت سیگنال‌ها فقط در گفت‌وگوی خصوصی ربات در دسترس است.")
        return
    try:
        keyboard = workspace_button(workspace, "مدیریت سیگنال‌ها و نتایج")
    except ValueError:
        await message.reply_text("اتصال به سایت در دسترس نیست.")
        return
    await message.reply_text("برای ویرایش، بررسی، انتشار یا ثبت نتیجه، سیگنال را انتخاب کنید.",
                             reply_markup=keyboard)


async def calls_command(update, context):
    if enabled() and update.effective_message and update.effective_user:
        await open_calls(update.effective_user, update.effective_message)


async def submit_signal(user, message, data):
    if message.chat.type != "private":
        await message.reply_text("برای ثبت امن، سیگنال را در گفت‌وگوی خصوصی ربات بفرستید.")
        return
    title = " ".join(str(data[k]) for k in ("coin", "direction") if data.get(k))
    if not title and not (data.get("description") or "").strip():
        await message.reply_text("برای ثبت تحلیل تصویری، متن تحلیل را به کپشن اضافه کنید. تصویر در تلگرام می‌ماند.")
        return
    try:
        source = f"signal:{message.chat_id}:{message.message_id}"
        result = await request("submit", actor=str(user.id), operation=operation(user.id, source),
                               title=title[:180], thesis=data.get("description") or "",
                               risk="LOW" if data.get("risk_level") == "low" else "HIGH")
        keyboard = workspace_button("submission-" + result["submission"], "تکمیل و ارسال برای بررسی")
    except Refused as error:
        await message.reply_text(str(error))
        return
    except ValueError:
        await message.reply_text("نشانی سایت را بررسی کنید. ارسال‌های ذخیره‌شده در پنل سیگنال‌ها در دسترس‌اند.")
        return
    note = " تصویر به سایت منتقل نشد." if data.get("photo_file_id") else ""
    await message.reply_text("ارسال خصوصی در سایت ذخیره شد. پروژه و شرایط ورود و خروج را تکمیل کنید." + note,
                             reply_markup=keyboard)
