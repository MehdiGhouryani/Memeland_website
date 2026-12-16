"""Telegram UI and workflow for superadmin feature controls."""
from telegram import InlineKeyboardMarkup
from telegram.constants import ParseMode

from signal_bot.site import auth as site_auth
from signal_bot.logger import logger
from signal_bot.keyboards.keyboards import btn
from signal_bot.utils import esc


_FEATURE_GROUPS = {
    "main": "منوی اصلی",
    "caller": "منوی سیگنال‌دهنده",
    "admin": "ابزارهای پنل ادمین",
}


def feature_group_keyboard():
    rows = [
        [btn("📱 منوی اصلی ربات", "adm_features_group_main", "primary")],
        [btn("🎙️ منوی سیگنال‌دهنده", "adm_features_group_caller", "primary")],
        [btn("⚙️ ابزارهای پنل ادمین", "adm_features_group_admin", "primary")],
        [btn("🧾 تاریخچه تغییرات", "adm_features_history", "primary")],
        [btn("🔙 بازگشت به پنل ادمین", "menu_admin", "primary")],
    ]
    return InlineKeyboardMarkup(rows)


def _feature_group_items(group_key):
    from signal_bot.site.feature_controls import FEATURE_CATALOG
    from signal_bot.services.bot_policy import RETIRED_FEATURES

    group = _FEATURE_GROUPS.get(group_key)
    if not group:
        return []
    return [
        item for item in FEATURE_CATALOG
        if item.get("surface") == "bot"
        and item.get("group") == group
        and not item.get("protected")
        and item["key"] not in RETIRED_FEATURES
    ]


def _build_feature_group_view(group_key):
    from signal_bot.site import feature_controls

    group = _FEATURE_GROUPS.get(group_key)
    if not group:
        raise ValueError("گروه قابلیت‌ها نامعتبر است.")
    items = _feature_group_items(group_key)
    if not items:
        raise ValueError("قابلیتی در این گروه تعریف نشده است.")

    lines = [
        f"<b>🧩 مدیریت قابلیت‌ها — {esc(group)}</b>",
        "نمایش و اجازه‌ی اجرا مستقل هستند. خاموش‌کردن اجرا، دسترسی واقعی قابلیت را هم متوقف می‌کند.",
        "",
    ]
    rows = []
    for item in items:
        state = feature_controls.get_feature_state(item["key"], "all")
        version = state["version"]
        visible = bool(state["visible"])
        enabled = bool(state["enabled"])
        lines.append(
            f"<b>{esc(item['title'])}</b>\n"
            f"نمایش: {'✅ قابل‌مشاهده' if visible else '🚫 پنهان'}  |  "
            f"عملکرد: {'🟢 فعال' if enabled else '⏸ غیرفعال'}"
        )
        rows.append([
            btn(
                "👁 پنهان کن" if visible else "👁 نمایش بده",
                f"adm_ft_v_{item['key']}_{version}",
                "primary",
            ),
            btn(
                "⏸ غیرفعال کن" if enabled else "▶ فعال کن",
                f"adm_ft_e_{item['key']}_{version}",
                "danger" if enabled else "success",
            ),
        ])
    lines.extend([
        "",
        "⚠️ دکمه‌های شروع، بازگشت، لغو و ورود پنل ادمین محافظت شده‌اند و در این فهرست قابل تغییر نیستند.",
    ])
    rows.append([btn("🔙 بازگشت به دسته‌بندی‌ها", "adm_features", "primary")])
    return "\n".join(lines), InlineKeyboardMarkup(rows)


def _superadmin_feature_access(user):
    return bool(user and getattr(user, "id", None) is not None
                and site_auth._is_super_admin(getattr(user, "id", None)))


def _parse_feature_callback(data, prefix):
    payload = str(data or "")[len(prefix):]
    key, separator, version_text = payload.rpartition("_")
    if not separator or not version_text.isdecimal():
        return None, None
    try:
        version = int(version_text)
    except (TypeError, ValueError, OverflowError):
        return None, None
    return key, version


async def _show_feature_group(q, group_key, notice=None):
    try:
        text, markup = _build_feature_group_view(group_key)
    except ValueError:
        await q.edit_message_text(
            "گروه قابلیت‌ها نامعتبر است.",
            reply_markup=feature_group_keyboard(),
        )
        return
    except Exception:
        logger.exception("FeatureControlBotViewFailed")
        await q.edit_message_text(
            "تنظیمات قابلیت‌ها موقتاً در دسترس نیست؛ وضعیت قبلی حفظ شده است.",
            reply_markup=feature_group_keyboard(),
        )
        return
    if notice:
        text = f"⚠️ {esc(notice)}\n\n{text}"
    await q.edit_message_text(text, reply_markup=markup, parse_mode=ParseMode.HTML)


async def handle_callback(q, user, data):
    """Handle feature-control callbacks; return False for unrelated actions."""
    if not (
        data in {"adm_features", "adm_features_history"}
        or data.startswith((
            "adm_features_group_", "adm_ft_cancel_", "adm_ft_confirm_e_",
            "adm_ft_v_", "adm_ft_e_",
        ))
    ):
        return False

    if data == "adm_features":
        if not _superadmin_feature_access(user):
            await q.edit_message_text("⛔️ این بخش فقط برای سوپرادمین است.")
            return
        await q.edit_message_text(
            "<b>🧩 مدیریت قابلیت‌ها و دکمه‌ها</b>\n"
            "یک بخش را انتخاب کن. می‌توانی نمایش یک دکمه را مخفی کنی یا عملکرد آن را جداگانه متوقف کنی.\n\n"
            "این تنظیم‌ها در دیتابیس مشترک بات و وب‌اپ ذخیره می‌شوند.",
            reply_markup=feature_group_keyboard(),
            parse_mode=ParseMode.HTML,
        )
        return

    if data == "adm_features_history":
        if not _superadmin_feature_access(user):
            await q.edit_message_text("⛔️ مشاهده تاریخچه فقط برای سوپرادمین مجاز است.")
            return
        from signal_bot.site import feature_controls
        try:
            items = feature_controls.list_feature_history(20)
        except feature_controls.FeatureControlUnavailable:
            logger.exception("FeatureControlHistoryBotViewFailed")
            await q.edit_message_text(
                "تاریخچه تغییرات فعلاً در دسترس نیست؛ تنظیمات فعلی دست‌نخورده باقی مانده‌اند.",
                reply_markup=feature_group_keyboard(),
            )
            return

        lines = [
            "<b>🧾 تاریخچه تغییرات قابلیت‌ها</b>",
            "آخرین ۲۰ تغییر ثبت‌شده — اطلاعات از گزارش ممیزی دیتابیس خوانده شده است.",
            "",
        ]
        if not items:
            lines.append("هنوز تغییری در قابلیت‌ها ثبت نشده است.")
        else:
            for entry in items:
                details = entry.get("details") or {}
                before = details.get("before") or {}
                after = details.get("after") or {}
                item = feature_controls.FEATURE_BY_KEY.get(entry.get("key"), {})
                title = item.get("title") or entry.get("key") or "قابلیت نامشخص"
                audience = details.get("audience") or "all"
                before_text = (
                    f"نمایش {'روشن' if before.get('visible') else 'خاموش'} / "
                    f"اجرا {'روشن' if before.get('enabled') else 'خاموش'}"
                )
                after_text = (
                    f"نمایش {'روشن' if after.get('visible') else 'خاموش'} / "
                    f"اجرا {'روشن' if after.get('enabled') else 'خاموش'}"
                )
                lines.append(
                    f"<b>{esc(title)}</b>\n"
                    f"مخاطب: <code>{esc(audience)}</code> · مدیر: <code>{int(entry.get('updated_by') or 0)}</code>\n"
                    f"{esc(before_text)} ← {esc(after_text)}\n"
                    f"<i>{esc(entry.get('created_at') or '')}</i>"
                )
                lines.append("")
        await q.edit_message_text(
            "\n".join(lines),
            reply_markup=InlineKeyboardMarkup([[
                btn("🔙 بازگشت به مدیریت قابلیت‌ها", "adm_features", "primary")
            ]]),
            parse_mode=ParseMode.HTML,
        )
        return

    if data.startswith("adm_features_group_"):
        if not _superadmin_feature_access(user):
            await q.edit_message_text("⛔️ این بخش فقط برای سوپرادمین است.")
            return
        group_key = data[len("adm_features_group_"):]
        await _show_feature_group(q, group_key)
        return

    if data.startswith("adm_ft_cancel_"):
        if not _superadmin_feature_access(user):
            await q.edit_message_text("⛔️ دسترسی ندارید.")
            return
        group_key = data[len("adm_ft_cancel_"):]
        await _show_feature_group(q, group_key)
        return

    if data.startswith("adm_ft_confirm_e_") or data.startswith("adm_ft_v_") or data.startswith("adm_ft_e_"):
        if not _superadmin_feature_access(user):
            await q.edit_message_text("⛔️ دسترسی ندارید.")
            return

        from signal_bot.site import feature_controls
        is_confirm = data.startswith("adm_ft_confirm_e_")
        is_visible = data.startswith("adm_ft_v_")
        prefix = "adm_ft_confirm_e_" if is_confirm else "adm_ft_v_" if is_visible else "adm_ft_e_"
        feature_key, expected_version = _parse_feature_callback(data, prefix)
        item = feature_controls.FEATURE_BY_KEY.get(feature_key or "")
        if not item or item.get("surface") != "bot" or item.get("protected"):
            await q.edit_message_text("قابلیت نامعتبر یا محافظت‌شده است.")
            return

        group_key = next(
            (key for key, title in _FEATURE_GROUPS.items() if title == item.get("group")),
            None,
        )
        if not group_key:
            await q.edit_message_text("گروه قابلیت نامعتبر است.")
            return

        notice = None
        try:
            state = feature_controls.get_feature_state(feature_key, "all")
            if state["version"] != expected_version:
                raise feature_controls.FeatureControlConflict(
                    "وضعیت این دکمه تغییر کرده است؛ فهرست تازه شد."
                )

            if not is_confirm and not is_visible and state["enabled"]:
                confirm_data = f"adm_ft_confirm_e_{feature_key}_{expected_version}"
                cancel_data = f"adm_ft_cancel_{group_key}"
                await q.edit_message_text(
                    f"<b>تأیید توقف قابلیت</b>\n\n"
                    f"عملکرد «{esc(item['title'])}» برای همه‌ی کاربران متوقف می‌شود. "
                    "دکمه می‌تواند همچنان نمایش داده شود، اما مسیر اجرا مسدود خواهد شد.\n\n"
                    "ادامه می‌دهی؟",
                    reply_markup=InlineKeyboardMarkup([[
                        btn("⛔ بله، غیرفعال کن", confirm_data, "danger"),
                        btn("انصراف", cancel_data, "primary"),
                    ]]),
                    parse_mode=ParseMode.HTML,
                )
                return

            if is_visible:
                feature_controls.update_feature_control(
                    feature_key,
                    audience="all",
                    visible=not state["visible"],
                    updated_by=int(user.id),
                    expected_version=expected_version,
                )
                notice = "وضعیت نمایش ذخیره شد."
            else:
                target_enabled = False if is_confirm else not state["enabled"]
                feature_controls.update_feature_control(
                    feature_key,
                    audience="all",
                    enabled=target_enabled,
                    updated_by=int(user.id),
                    expected_version=expected_version,
                )
                notice = "عملکرد قابلیت فعال شد." if target_enabled else "عملکرد قابلیت غیرفعال شد."
        except feature_controls.FeatureControlConflict as exc:
            notice = str(exc)
        except feature_controls.FeatureControlValidationError as exc:
            notice = str(exc)
        except feature_controls.FeatureControlUnavailable:
            logger.exception("FeatureControlBotUpdateFailed")
            await q.edit_message_text(
                "ذخیره تنظیمات ممکن نشد؛ هیچ تغییری تأیید نشده است.",
                reply_markup=feature_group_keyboard(),
            )
            return
        await _show_feature_group(q, group_key, notice=notice)
        return

    return True
