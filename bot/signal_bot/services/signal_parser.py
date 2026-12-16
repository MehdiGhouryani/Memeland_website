"""Deterministic parsing helpers for Telegram signal inputs."""
import logging

from signal_bot.config.settings import (
    CHANNEL_LABELS, DEFAULT_CHANNEL, DEFAULT_RISK_LEVEL,
)


def detect_direction(text: str):
    """تشخیص جهت از کلیدواژه‌های long/short یا خرید/فروش — برای متن آزاد یا آرگومان دستور."""
    if not text:
        return None
    low = text.lower()
    if "long" in low or "خرید" in text:
        return "LONG"
    if "short" in low or "فروش" in text:
        return "SHORT"
    return None


def extract_channel(tail_tokens):
    """برای /fastcall و /fullsignal: اگه یکی از توکن‌های *بعد از کوین* دقیقاً
    یکی از کلیدهای CHANNEL_LABELS بود (مثلاً "dex")، به‌عنوان کانال برداشته
    می‌شه و از بقیه‌ی متن حذف می‌شه. عمداً فقط تو tail (نه توکن اول که همیشه
    کوینه) می‌گرده تا اسم یه کوین که تصادفاً هم‌نام یه کانال باشه خراب نشه.
    چیزی پیدا نشه → DEFAULT_CHANNEL، دقیقاً همون رفتار قبلی (بدون تغییر).
    برمی‌گردونه (channel, باقی‌مانده‌ی tokenها بدون اون کلمه)."""
    for i, tok in enumerate(tail_tokens):
        if tok.lower() in CHANNEL_LABELS:
            return tok.lower(), tail_tokens[:i] + tail_tokens[i+1:]
    return DEFAULT_CHANNEL, tail_tokens


def extract_risk(tail_tokens):
    """هم‌الگو با _extract_channel، برای فیچر جدید سطح ریسک: اگه یکی از
    توکن‌ها high/low (یا معادل فارسیش) بود، به‌عنوان ریسک برداشته می‌شه.
    پیدا نشه → DEFAULT_RISK_LEVEL (کم‌ریسک) — یعنی /fastcall قدیمی بدون این
    آرگومان دقیقاً مثل قبل رفتار می‌کنه."""
    aliases = {
        "high": "high", "highrisk": "high", "پرریسک": "high",
        "low": "low", "lowrisk": "low", "کم‌ریسک": "low", "کمریسک": "low",
    }
    for i, tok in enumerate(tail_tokens):
        key = aliases.get(tok.lower())
        if key:
            return key, tail_tokens[:i] + tail_tokens[i+1:]
    return DEFAULT_RISK_LEVEL, tail_tokens


def parse_signal_text(text: str):
    """
    استخراج heuristic و کاملاً اختیاری اسم کوین/جهت از متن آزاد (کپشن عکس یا
    تحلیل متنیِ Full Signal). اگه چیزی تشخیص داده نشه، مقادیر خالی/None برمی‌گردن —
    سیگنال بازم ثبت می‌شه، چون طبق بند ۴ نیازمندی‌ها، ارسال «فقط عکس» (یا فقط متن)
    باید کافی باشه.
    """
    coin, direction = "", None
    if not text:
        return coin, direction
    try:
        tokens = text.split()
        if tokens:
            first = tokens[0].strip("#$").upper()
            # isascii هم لازمه چون isalpha() برای حروف فارسی/یونیکد هم True برمی‌گردونه
            if first.isascii() and first.isalpha() and 2 <= len(first) <= 10:
                coin = first
        direction = detect_direction(text)
    except Exception as e:
        # صرفاً یه heuristic روی رشته‌ست؛ اگه به هر دلیلی خطا داد، سیگنال بدون
        # coin/direction استخراج‌شده ثبت می‌شه — نباید کل ثبت سیگنال رو خراب کنه.
        logging.warning(f"خطا در تجزیه متن سیگنال: {e}")
    return coin, direction


