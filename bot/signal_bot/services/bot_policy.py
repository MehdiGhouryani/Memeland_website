"""Central Telegram entry policy; legacy authority is a temporary adapter."""
from signal_bot.services import access

RETIRED_FEATURES = frozenset({
    "bot.main.ranking", "bot.main.active_signals", "bot.caller.prize_pool",
    "bot.ranking.leaderboard", "bot.ranking.hall_of_fame",
    "bot.ranking.my_rewards", "bot.ranking.prize_pool",
    "bot.admin.season_controls", "bot.admin.donations", "bot.admin.export",
})
SUBMISSION_FEATURE = "bot.main.submit_signal"
ADMIN_SIGNAL_FEATURES = frozenset({SUBMISSION_FEATURE, "bot.main.caller_hub", "bot.caller.my_signals", "bot.caller.report_result"})
SUBMISSION_DENIED = "ثبت سیگنال فقط برای مدیران مجاز است."


def can_submit_signal(user_id):
    return access.is_admin(user_id)


def is_private(update):
    return getattr(getattr(update, "effective_chat", None), "type", None) == "private"


def is_staff_admin(user_id):
    from signal_bot.site import auth
    return auth._is_staff_admin(user_id)


def can_manage_membership(user_id):
    """Return whether a user may manage VIP membership, with ENV-only fallback."""
    try:
        uid = int(user_id)
    except (TypeError, ValueError, OverflowError):
        return False
    if uid <= 0:
        return False
    if access.is_admin(uid):
        return True
    try:
        from signal_bot.site import auth
        allowed_admins = auth.get_admin_ids()
    except Exception:
        # Keep explicit ENV superadmins available; DB-backed staff fail closed.
        return False
    for raw in allowed_admins:
        try:
            if int(raw) == uid:
                return True
        except (TypeError, ValueError, OverflowError):
            continue
    return False


def is_blocked(user_id):
    from signal_bot.db import users_repo
    return users_repo.is_blocked(user_id) and not access.is_admin(user_id)


OWNER_STEPS = frozenset({"full_content", "fast_coin", "broadcast", "find_user", "admin_fix_result_id"})
MEMBERSHIP_STEPS = frozenset({"vip_grant_input", "vip_extend_input", "vip_search_input"})


def can_run_step(user_id, step):
    if step in OWNER_STEPS:
        return access.is_admin(user_id)
    if step in MEMBERSHIP_STEPS:
        return can_manage_membership(user_id)
    return False
