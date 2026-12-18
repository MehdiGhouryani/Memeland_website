"""Exercise the actual PTB callback order with offline updates and no delivery."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from telegram import CallbackQuery, Update, User
from telegram.ext import CallbackQueryHandler

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


async def check():
    from signal_bot.handlers import admin, common, registration, signals, text_router
    from signal_bot.handlers import notifications, profile, signal_submission
    from signal_bot.services import conversation_state as state
    from signal_bot.site import feature_controls

    handlers = []
    registration.register_handlers(SimpleNamespace(add_handler=handlers.append))
    callbacks = [h for h in handlers if isinstance(h, CallbackQueryHandler)]
    user = User(777, "Owner", False)
    context = SimpleNamespace(chat_data={})

    def route(data):
        query = CallbackQuery("id", user, "instance", data=data)
        update = Update(1, callback_query=query)
        matches = [h.callback for h in callbacks if h.check_update(update)]
        fallback = common.unhandled_callback
        assert matches[-1] is fallback
        return matches

    for data, target in (
        ("dir_LONG_ab", signal_submission.direction_callback),
        ("signal_cancel_ab", signals.signals_callback),
        ("menu_profile", profile.profile_callback),
        ("back_main", common.common_callback),
        ("notif_toggle", notifications.notifications_callback),
        ("adm_vip", admin.admin_callback),
        ("adm_broadcast_confirm_ab", admin.admin_callback),
        ("adm_section_members", admin.admin_callback),
    ):
        assert route(data) == [target, common.unhandled_callback], data
    assert route("unknown_action") == [common.unhandled_callback]

    async def click(data):
        query = SimpleNamespace(data=data, from_user=user, answer=AsyncMock(), edit_message_text=AsyncMock())
        update = SimpleNamespace(callback_query=query, effective_chat=SimpleNamespace(type="private"),
                                 effective_user=user)
        await route(data)[0](update, context)
        query.answer.assert_awaited_once()
        return query

    with (patch.object(common.access, "is_vip_helper", return_value=False),
          patch.object(common.bot_policy, "is_blocked", return_value=False),
          patch.object(feature_controls, "is_enabled", return_value=True) as enabled):
        for step in ("choose_channel", "choose_risk", "fast_direction"):
            state.start(context.chat_data, step, step_key="signal_step")
            before = context.chat_data.copy()
            update = SimpleNamespace(effective_chat=SimpleNamespace(type="private"), effective_user=user,
                                     message=SimpleNamespace(text="hello"))
            await text_router.text_handler(update, context)
            assert context.chat_data == before, step

        with patch.object(common.app_settings, "get", return_value="Support"):
            state.start(context.chat_data, "vip_grant_input", vip_target_id=123)
            support = await click("menu_support")
            assert not context.chat_data
            keyboard = support.edit_message_text.await_args.kwargs["reply_markup"]
            assert keyboard.inline_keyboard[0][0].url == "https://t.me/memeland_assist"
        with patch.object(notifications, "_show_panel", new=AsyncMock()), \
                patch.object(notifications, "apply_action", return_value=("", False)):
            state.start(context.chat_data, "broadcast", broadcast_draft="local")
            await click("menu_notifications")
            assert not context.chat_data

        for step in ("vip_grant_input", "vip_extend_input", "vip_search_input", "broadcast"):
            state.start(context.chat_data, step, vip_target_id=123)
            with patch.object(admin.users_repo, "count_users", return_value=0), \
                    patch.object(admin.signals_repo, "count_pending_signals", return_value=0), \
                    patch.object(admin, "admin_kb"):
                await click("menu_admin")
            assert not state.active_step(context.chat_data) and "vip_target_id" not in context.chat_data

        state.start(context.chat_data, "broadcast_confirm", broadcast_token="abc", broadcast_draft="local")
        before = context.chat_data.copy()
        for action in ("cancel", "confirm"):
            await click(f"adm_broadcast_{action}_قدیمی")
            assert context.chat_data == before
        enabled.return_value = False
        with patch.object(admin.admin_broadcast.users_repo, "list_unblocked_user_ids") as recipients:
            query = await click("adm_broadcast_confirm_abc")
            recipients.assert_not_called()
            enabled.assert_called_with("bot.admin.broadcast")
            assert query.answer.await_args.kwargs.get("show_alert")
        with patch.object(admin.admin_broadcast, "admin_section_kb"):
            await click("adm_broadcast_cancel_abc")
        assert not state.active_step(context.chat_data) and state.TOKEN_KEY not in context.chat_data


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(BOT_TOKEN="123456:LOCAL", ADMIN_IDS="777", DB_FILE=str(Path(tmp)/"bot.db"),
                          SITE_DB_FILE=str(Path(tmp)/"site.db"), NOTIFY_DB_FILE=str(Path(tmp)/"notify.db"))
        asyncio.run(check())
        print("PASS: registered routing, navigation, button-only steps and broadcast controls")
