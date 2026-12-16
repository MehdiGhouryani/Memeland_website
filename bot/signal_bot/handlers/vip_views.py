"""Rendering helpers for Telegram VIP membership views."""
from datetime import datetime

from telegram import InlineKeyboardMarkup

from signal_bot.site import vip
from signal_bot.site import auth as site_auth
from signal_bot.keyboards.keyboards import btn
from signal_bot.utils import esc


VIP_STATUS_LABELS = {
    "all": "همه",
    "active": "فعال",
    "expired": "منقضی",
    "revoked": "لغوشده",
    "pending": "در انتظار",
}
VIP_GROUP_LABELS = {
    "member": "عضو گروه",
    "left": "خارج‌شده",
    "removed": "حذف‌شده",
    "invited": "دعوت‌شده",
    "not_joined": "هنوز وارد نشده",
    "unknown": "نامشخص",
}
VIP_EVENT_LABELS = {
    "telegram_request": "پیام مدیریت ثبت شد",
    "granted": "اشتراک اعطا شد",
    "renewed": "اشتراک تمدید شد",
    "revoked": "اشتراک لغو شد",
    "expired": "اشتراک منقضی شد",
    "expiry_notification_pending": "اعلان انقضا در صف قرار گرفت",
    "expiry_notifications_superseded": "اعلان انقضا با تمدید جدید لغو شد",
    "expiry_notifications_complete": "اعلان‌های انقضا تکمیل شد",
    "expired_notified": "اعلان انقضا ارسال شد",
    "warn_3d": "هشدار سه‌روزه ارسال شد",
    "invite_issued": "لینک دعوت صادر شد",
    "joined": "عضویت در گروه ثبت شد",
    "rejoined": "ورود مجدد به گروه ثبت شد",
    "left": "کاربر گروه را ترک کرد",
    "removed": "کاربر از گروه حذف شد",
    "group_unban_pending": "تکمیل خروج از گروه در انتظار اجراست",
}


def date_label(value):
    if not value:
        return "مادام‌العمر"
    try:
        return datetime.fromisoformat(value).astimezone().strftime("%Y-%m-%d")
    except (TypeError, ValueError):
        return value


def membership_label(item):
    if item.get("expires_at") is None:
        expiry = "مادام‌العمر"
    else:
        expiry = date_label(item["expires_at"])
    days = item.get("days_remaining")
    remaining = "بدون انقضا" if days is None else f"{days} روز باقی‌مانده"
    return f"#{item['id']} · پلن {item['plan_key']} · {remaining} · انقضا: {expiry}"


def build_admin_vip_view(status="all", query="", page=1):
    """ساخت نمای فهرست VIP از همان داده‌ای که پنل وب‌اپ مصرف می‌کند."""
    status = status if status in VIP_STATUS_LABELS else "all"
    query = str(query or "").strip()
    result = vip.list_admin_memberships(
        status=status, query=query, page=page, page_size=4
    )
    summary = result["summary"]
    lines = [
        "<b>👑 مدیریت اشتراک VIP</b>",
        "━━━━━━━━━━━━━━━━━━",
        (
            f"فعال: <b>{summary['active']}</b>  ·  "
            f"منقضی: <b>{summary['expired']}</b>  ·  "
            f"لغوشده: <b>{summary['revoked']}</b>"
        ),
        f"فیلتر: <b>{VIP_STATUS_LABELS[status]}</b>"
        + (f"  ·  جست‌وجو: <code>{esc(query)}</code>" if query else ""),
        "",
    ]
    rows = []

    for item in result["items"]:
        uid = int(item["telegram_id"])
        membership_id = int(item["id"])
        try:
            display_name, username = site_auth._resolve_identity(uid)
        except Exception:
            display_name, username = None, None
        identity = display_name or (f"@{username}" if username else f"کاربر {uid}")
        status_label = VIP_STATUS_LABELS.get(item["status"], item["status"])
        group_label = VIP_GROUP_LABELS.get(item.get("group_status"), "نامشخص")
        lines.append(
            f"• <b>{esc(identity)}</b>  ·  <code>{uid}</code>\n"
            f"  {membership_label(item)}\n"
            f"  وضعیت: <b>{status_label}</b>  ·  گروه: {group_label}"
        )
        rows.append([btn(
            f"📄 جزئیات {uid} · دوره #{membership_id}",
            f"adm_vip_detail_{membership_id}",
        )])
        if item["status"] == "active":
            rows.append([
                btn("➕ تمدید", f"adm_vip_extend_{uid}_{membership_id}"),
                btn("✉️ دعوت", f"adm_vip_invite_{uid}_{membership_id}"),
                btn("⛔ لغو", f"adm_vip_revoke_{uid}_{membership_id}"),
            ])
        lines.append("")

    if not result["items"]:
        lines.append("موردی مطابق این فیلتر پیدا نشد.\n")

    rows.append([
        btn("همه", "adm_vip_status_all"),
        btn("فعال", "adm_vip_status_active"),
    ])
    rows.append([
        btn("منقضی", "adm_vip_status_expired"),
        btn("لغوشده", "adm_vip_status_revoked"),
        btn("در انتظار", "adm_vip_status_pending"),
    ])
    rows.append([
        btn("➕ اعطای VIP", "adm_vip_grant"),
        btn("🔎 جست‌وجو", "adm_vip_search"),
        btn("🧹 پاک‌کردن جست‌وجو", "adm_vip_clear"),
    ])

    page = result["page"]
    pages = result["pages"]
    if pages > 1:
        nav = []
        if page > 1:
            nav.append(btn("◀️ قبلی", f"adm_vip_page_{page - 1}"))
        nav.append(btn(f"{page}/{pages}", "adm_vip"))
        if page < pages:
            nav.append(btn("بعدی ▶️", f"adm_vip_page_{page + 1}"))
        rows.append(nav)
    rows.append([btn("🔙 پنل ادمین", "menu_admin")])
    return "\n".join(lines), InlineKeyboardMarkup(rows)


def build_admin_vip_detail(membership_id):
    """نمای جزئیات و تاریخچه‌ی دوره‌ی VIP."""
    item = vip.get_membership(membership_id)
    if not item:
        raise ValueError("دوره‌ی VIP پیدا نشد.")
    uid = int(item["telegram_id"])
    try:
        display_name, username = site_auth._resolve_identity(uid)
    except Exception:
        display_name, username = None, None
    identity = display_name or (f"@{username}" if username else f"کاربر {uid}")
    status_label = VIP_STATUS_LABELS.get(item["status"], item["status"])
    lines = [
        "<b>📄 جزئیات اشتراک VIP</b>",
        "━━━━━━━━━━━━━━━━━━",
        f"کاربر: <b>{esc(identity)}</b>",
        f"شناسه تلگرام: <code>{uid}</code>",
        f"دوره: <code>#{item['id']}</code>  ·  پلن: <b>{esc(item['plan_key'])}</b>",
        f"وضعیت: <b>{status_label}</b>",
        f"شروع: <code>{esc(item['started_at'] or '—')}</code>",
        f"پایان: <code>{esc(item['expires_at'] or 'مادام‌العمر')}</code>",
        f"مدت باقی‌مانده: <b>{item.get('days_remaining') if item.get('days_remaining') is not None else 'بدون انقضا'}</b>",
        "",
        "<b>تاریخچه‌ی اخیر</b>",
    ]
    events = vip.list_membership_events(membership_id, limit=8)
    if not events:
        lines.append("هنوز رویدادی ثبت نشده است.")
    for event in events:
        label = VIP_EVENT_LABELS.get(event["event"], event["event"])
        stamp = (event.get("created_at") or "")[:16].replace("T", " ")
        lines.append(f"• {esc(label)}  <code>{esc(stamp)}</code>")
        if event.get("detail"):
            lines.append(f"  <i>{esc(event['detail'][:100])}</i>")

    rows = []
    if item["status"] == "active":
        rows.append([
            btn("➕ تمدید", f"adm_vip_extend_{uid}_{membership_id}"),
            btn("✉️ ارسال دعوت", f"adm_vip_invite_{uid}_{membership_id}"),
            btn("⛔ لغو اشتراک", f"adm_vip_revoke_{uid}_{membership_id}"),
        ])
    rows.append([btn("🔙 بازگشت به فهرست", "adm_vip")])
    return "\n".join(lines), InlineKeyboardMarkup(rows)
