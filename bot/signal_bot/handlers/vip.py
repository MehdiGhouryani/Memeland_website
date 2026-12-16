"""Compatibility exports for Telegram VIP handlers."""
from signal_bot.config import settings
from signal_bot.site import vip
from signal_bot.site import auth as site_auth
from signal_bot.services import vip_group, conversation_state
from signal_bot.logger import logger
from signal_bot.handlers.vip_access import _admin_id, _require_vip_feature
from signal_bot.handlers.vip_commands import (
    vip_grant, vip_extend, vip_revoke, vip_list, vip_invite,
)
from signal_bot.handlers.vip_admin import (
    _vip_cancel_markup, _parse_vip_callback_int, _show_admin_vip_list,
    vip_admin_callback, handle_step_vip_grant, handle_step_vip_extend,
    handle_step_vip_search,
)
from signal_bot.handlers.vip_views import (
    VIP_STATUS_LABELS as _VIP_STATUS_LABELS,
    VIP_GROUP_LABELS as _VIP_GROUP_LABELS,
    VIP_EVENT_LABELS as _VIP_EVENT_LABELS,
    date_label as _date_label,
    membership_label as _membership_label,
    build_admin_vip_view,
    build_admin_vip_detail,
)
