"""یکپارچه‌سازی امن ورود و خروج عضویت VIP با گروه تلگرام؛ بدون وابستگی گروهی در صورت خاموش بودن تنظیم."""
import asyncio
import logging
from weakref import WeakValueDictionary
from datetime import datetime, timedelta, timezone

from signal_bot.config import settings
from signal_bot.site import app_settings, vip as vip_service

logger = logging.getLogger(__name__)

# Serialize Telegram operations across all periods for the same account.
_ACTION_LOCKS = WeakValueDictionary()


def _member_lock(telegram_id):
    return _ACTION_LOCKS.setdefault(int(telegram_id), asyncio.Lock())


def membership_summary(uid):
    """Expose only the active status, remaining days and purchase contact."""
    current = vip_service.get_active(uid)
    return {
        "vip": bool(current),
        "days": current.get("days_remaining") if current else None,
        "support": app_settings.get_support_url(),
    }


def _active(uid, mid):
    current = vip_service.get_active(uid)
    return current if current and current["id"] == mid else None


async def _discard_link(bot, group_id, mid, link):
    try:
        await bot.revoke_chat_invite_link(chat_id=group_id, invite_link=link)
        vip_service.clear_invite_link(mid, link)
        return True
    except Exception as error:
        logger.warning("VipLinkCleanupFailed: mid=%s type=%s", mid, type(error).__name__)
        return False


async def _finish_removal(bot, group_id, mid, uid):
    await bot.unban_chat_member(chat_id=group_id, user_id=uid, only_if_banned=True)
    vip_service.record_group_removed(mid, uid)


async def reconcile_group_actions(bot):
    group_id = _configured_group_id()
    if group_id is None or bot is None:
        return
    for mid, uid in vip_service.pending_unbans(group_id):
        async with _member_lock(uid):
            try:
                if not vip_service.has_event(mid, "removed"):
                    await _finish_removal(bot, group_id, mid, uid)
            except Exception as error:
                logger.warning("VipUnbanRetryFailed: mid=%s type=%s", mid, type(error).__name__)
    for item in vip_service.pending_invite_cleanup():
        async with _member_lock(item["telegram_id"]):
            await _discard_link(bot, group_id, item["id"], item["tg_invite_link"])


def _configured_group_id():
    raw = str(app_settings.get("vip_group_id", "") or "").strip()
    if not raw:
        return None
    try:
        return int(raw)
    except ValueError:
        return raw


def group_enabled() -> bool:
    return _configured_group_id() is not None


def _record_failure(membership, purpose: str, error: Exception):
    detail = f"purpose={purpose}; error={type(error).__name__}"
    try:
        vip_service.log_event(
            membership["id"], membership["telegram_id"],
            "group_action_failed", detail=detail, actor=0,
        )
    except Exception as log_error:
        logger.error(
            "VipGroupFailureEventError: mid=%s uid=%s purpose=%s error=%s",
            membership.get("id"), membership.get("telegram_id"), purpose, log_error,
        )
    logger.error(
        "VipGroupActionFailed: mid=%s uid=%s purpose=%s error=%s",
        membership.get("id"), membership.get("telegram_id"), purpose, type(error).__name__,
    )


async def issue_invite(bot, membership: dict, force: bool = False) -> str:
    """دعوت تک‌مصرف؛ عضویت واقعی را می‌سنجد و لینک منقضی/مصرف‌شده را دوباره صادر می‌کند."""
    group_id = _configured_group_id()
    if group_id is None:
        return "disabled"
    if bot is None:
        _record_failure(membership, "invite_bot_unavailable", RuntimeError("bot unavailable"))
        return "failed"

    membership_id = int(membership["id"])
    telegram_id = int(membership["telegram_id"])
    async with _member_lock(telegram_id):
        try:
            current = _active(telegram_id, membership_id)
            if not current:
                return "inactive"

            # خطای API را «عضو نیست» فرض نمی‌کنیم تا دعوت بی‌مورد ساخته نشود.
            managed = current.get("source") == "website"
            if managed and not (await _website_active(telegram_id)):
                return "inactive"
            chat_member = await bot.get_chat_member(chat_id=group_id, user_id=telegram_id)
            if not _active(telegram_id, membership_id):
                return "inactive"
            if _is_member(chat_member):
                vip_service.record_group_join(telegram_id)
                return "already_member"

            recent_invite = vip_service.has_recent_event(membership_id, "invite_issued", 48)
            left_after_invite = vip_service.has_event_after(
                membership_id, "left", "invite_issued"
            )
            if current.get("tg_invite_link") and recent_invite and not left_after_invite and not force:
                return "already_sent"

            old_link = current.get("tg_invite_link")
            if old_link:
                discarded = await _discard_link(bot, group_id, membership_id, old_link)
                if not discarded and recent_invite and not left_after_invite:
                    # Do not replace a potentially valid link when Telegram
                    # has not confirmed that it was revoked.
                    return "failed"
                if not _active(telegram_id, membership_id):
                    return "inactive"

            now = datetime.now(timezone.utc)
            deadline = now + timedelta(hours=48)
            if current["expires_at"]:
                expiry = datetime.fromisoformat(current["expires_at"])
                if expiry.tzinfo is None:
                    expiry = expiry.replace(tzinfo=timezone.utc)
                deadline = min(deadline, expiry if managed else expiry + timedelta(hours=max(0, settings.VIP_GRACE_HOURS)))
                if deadline <= now:
                    return "inactive"
            invite = await bot.create_chat_invite_link(
                chat_id=group_id,
                **({"creates_join_request": True} if managed else {"member_limit": 1}),
                expire_date=deadline,
            )
            invite_link = getattr(invite, "invite_link", None)
            if not invite_link:
                raise RuntimeError("Telegram did not return an invite link")

            try:
                if not _active(telegram_id, membership_id):
                    await _discard_link(bot, group_id, membership_id, invite_link)
                    return "inactive"
                vip_service.store_invite_link(membership_id, telegram_id, invite_link)
                await bot.send_message(
                    chat_id=telegram_id,
                    text=("👑 عضویت VIP شما فعال است.\n"
                          + ("درخواست ورود با همین حساب تلگرام را ارسال کنید. اعتبار لینک حداکثر ۴۸ ساعت است." if managed
                             else "لینک ورود یک‌بارمصرف تا پایان دسترسی و حداکثر ۴۸ ساعت اعتبار دارد.")
                          + f"\n{invite_link}"),
                )
                if not _active(telegram_id, membership_id):
                    await _discard_link(bot, group_id, membership_id, invite_link)
                    return "inactive"
                vip_service.log_event(
                    membership_id, telegram_id, "invite_issued",
                    detail=("manual_reissue" if force else "reissued_or_initial")
                    + f"; member_limit=1; expires_at={deadline.isoformat()}", actor=0,
                )
            except (Exception, asyncio.CancelledError):
                await _discard_link(bot, group_id, membership_id, invite_link)
                raise
            logger.info(
                "VipInviteIssued: uid=%s mid=%s group=%s member_limit=1 force=%s",
                telegram_id, membership_id, group_id, force,
            )
            return "sent"
        except Exception as error:
            _record_failure(membership, "invite_issue_or_delivery", error)
            return "failed"


async def remove_membership(bot, membership: dict) -> str:
    """خروج از گروه با الگوی ban/unban؛ وضعیت VIP مستقل از خطای تلگرام باقی می‌ماند."""
    group_id = _configured_group_id()
    if group_id is None:
        return "disabled"
    if bot is None:
        _record_failure(membership, "remove_bot_unavailable", RuntimeError("bot unavailable"))
        return "failed"

    membership_id = int(membership["id"])
    telegram_id = int(membership["telegram_id"])
    if membership.get("status") not in ("expired", "revoked"):
        return "not_applicable"

    async with _member_lock(telegram_id):
        try:
            if vip_service.has_event(membership_id, "removed"):
                return "already_removed"
            current = vip_service.get_membership(membership_id)
            if not current or current["telegram_id"] != telegram_id:
                return "not_applicable"
            if vip_service.has_event(membership_id, "group_unban_pending", detail=str(group_id)):
                await _finish_removal(bot, group_id, membership_id, telegram_id)
                return "removed"
            if current.get("tg_invite_link") and current["status"] in ("expired", "revoked"):
                await _discard_link(bot, group_id, membership_id, current["tg_invite_link"])
            if not vip_service.is_latest_period(membership_id, telegram_id, ("expired", "revoked")):
                return "not_applicable"
            if not vip_service.has_event(membership_id, current["status"]):
                return "not_applicable"
            if current.get("source") == "website" and await _website_active(telegram_id):
                return "not_applicable"
            await bot.ban_chat_member(chat_id=group_id, user_id=telegram_id)
            try:
                vip_service.log_event(membership_id, telegram_id, "group_unban_pending",
                                      detail=str(group_id), actor=0)
            finally:
                await _finish_removal(bot, group_id, membership_id, telegram_id)
            logger.info(
                "VipGroupRemoved: uid=%s mid=%s group=%s",
                telegram_id, membership_id, group_id,
            )
            return "removed"
        except Exception as error:
            _record_failure(membership, "ban_then_unban", error)
            return "failed"


async def _matches_configured_group(bot, chat_id: int) -> bool:
    configured = _configured_group_id()
    if configured is None:
        return False
    if isinstance(configured, int):
        return int(chat_id) == configured
    try:
        configured_chat = await bot.get_chat(chat_id=configured)
        return int(configured_chat.id) == int(chat_id)
    except Exception as error:
        logger.warning("VipGroupResolveFailed: configured=%s error=%s", configured, error)
        return False


def _is_member(chat_member) -> bool:
    status = getattr(chat_member, "status", None)
    if status in ("member", "administrator", "creator"):
        return True
    return status == "restricted" and bool(getattr(chat_member, "is_member", False))


async def _website_active(uid):
    from signal_bot.services import website_account
    return (await website_account.lookup(uid))["active"]


async def handle_join_request(update, context):
    """Only approve requests for this bot's bound link and the current website member."""
    join = update.chat_join_request
    if not join or not await _matches_configured_group(context.bot, join.chat.id):
        return
    link = join.invite_link
    if not link or link.creator.id != context.bot.id:
        return
    uid = join.from_user.id
    async with _member_lock(uid):
        current = vip_service.get_active(uid)
        if (not current or current.get("source") != "website"
                or current.get("tg_invite_link") != link.invite_link):
            await join.decline()
            return
        try:
            allowed = await _website_active(uid)
        except Exception as error:
            logger.warning("Website join check unavailable: %s", type(error).__name__)
            await join.decline()
            return
        if not allowed or not _active(uid, current["id"]):
            await join.decline()
            return
        await join.approve()
        await _discard_link(context.bot, join.chat.id, current["id"], link.invite_link)
        vip_service.record_group_join(uid)


async def handle_chat_member_update(update, context):
    """ثبت زمان ورود واقعی؛ فقط تغییر عضویت در گروه تنظیم‌شده و برای VIP فعال."""
    change = getattr(update, "chat_member", None)
    if not change or not group_enabled():
        return
    if not await _matches_configured_group(context.bot, change.chat.id):
        return

    old_member = change.old_chat_member
    new_member = change.new_chat_member
    was_member = _is_member(old_member)
    is_member = _is_member(new_member)
    if was_member == is_member:
        return

    user = getattr(new_member, "user", None) or getattr(old_member, "user", None)
    if not user or getattr(user, "is_bot", False):
        return

    try:
        if is_member:
            membership = vip_service.record_group_join(user.id)
            if membership:
                logger.info(
                    "VipGroupJoined: uid=%s mid=%s group=%s",
                    user.id, membership["id"], change.chat.id,
                )
        else:
            recorded = vip_service.record_group_leave(user.id)
            if recorded:
                logger.info(
                    "VipGroupLeft: uid=%s group=%s subscription=active",
                    user.id, change.chat.id,
                )
    except Exception as error:
        logger.error("VipGroupMembershipRecordFailed: uid=%s error=%s", user.id, error)


async def compare_website_membership(uid):
    """Owner diagnostic only. Never grant, revoke, invite or remove members."""
    from signal_bot.services import website_account

    local, group_expiry = await asyncio.to_thread(vip_service.membership_snapshot, uid)
    website = await website_account.lookup(uid)
    web_expiry = website_account.expiration(website)
    active = website["active"]

    def label(is_active, expiry):
        if not is_active:
            return "غیرفعال"
        return "فعال · بدون انقضا" if expiry is None else f"فعال تا {expiry:%Y-%m-%d %H:%M:%S} UTC"

    if active != local:
        result = "وضعیت دسترسی متفاوت است."
    elif active and web_expiry != group_expiry:
        result = "زمان انقضا متفاوت است."
    else:
        result = "وضعیت فعلی یکسان است."
    return (f"شناسه تلگرام · {uid}\nاشتراک گروه · {label(local, group_expiry)}\n"
            f"آلفا پلاس سایت · {label(active, web_expiry)}\n{result}")


def website_version(uid, period):
    from signal_bot.services.website_sync import Refused
    item = vip_service.get_membership(period)
    if (not item or item["telegram_id"] != uid or item["status"] != "active"
            or item["source"] != "website" or not item["order_id"]):
        raise Refused("دوره معتبر سایت پیدا نشد. وضعیت را با /vip_check بررسی کنید.")
    return int(item["order_id"])


async def apply_website(bot, change):
    item = await asyncio.to_thread(vip_service.project_website_period, change)
    if not item:
        return True
    if not group_enabled():
        return False
    await reconcile_group_actions(bot)
    if item["status"] == "active":
        return await issue_invite(bot, item) not in ("failed", "disabled")
    return await remove_membership(bot, item) not in ("failed", "disabled")


async def bind_group(update, context):
    """First-time binding only. No guessing from a bot invitation or a forwarded message."""
    from signal_bot.services import access, bot_policy
    chat, user, message = update.effective_chat, update.effective_user, update.effective_message
    if (not chat or chat.type not in ("group", "supergroup") or not user or not message
            or message.sender_chat or not access.is_admin(user.id) or bot_policy.is_blocked(user.id)):
        return
    admin = await context.bot.get_chat_member(chat.id, user.id)
    if admin.status not in ("creator", "administrator"):
        return
    me = await context.bot.get_chat_member(chat.id, context.bot.id)
    if me.status != "administrator" or not me.can_invite_users or not me.can_restrict_members:
        await message.reply_text("برای اتصال گروه، دسترسی دعوت و محدود کردن اعضا را به ربات بدهید.")
        return
    if group_enabled():
        await message.reply_text("گروه VIP قبلاً تنظیم شده است. این دستور گروه را تغییر نمی‌دهد.")
        return
    app_settings.set("vip_group_id", str(chat.id), updated_by=user.id)
    await message.reply_text("این گروه برای عضویت آلفا پلاس متصل شد.")
