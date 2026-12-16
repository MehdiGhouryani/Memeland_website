#!/usr/bin/env python3
"""Regression coverage for the reduced Telegram surface."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

with tempfile.TemporaryDirectory(prefix="memeland-bot-policy-") as tmp:
    os.environ["BOT_TOKEN"] = "123456:LOCAL-BOT-POLICY"
    os.environ["ADMIN_IDS"] = "990001"
    os.environ["DB_FILE"] = str(Path(tmp) / "signals.db")
    os.environ["SITE_DB_FILE"] = str(Path(tmp) / "site.db")
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from signal_bot.db import connection
    from signal_bot.site import db as site_db, feature_controls
    from signal_bot.handlers import common, signals, signal_submission, text_router
    from signal_bot.services import bot_policy, conversation_state
    from signal_bot.keyboards.keyboards import main_menu_kb, caller_menu_kb, admin_section_kb

    connection.init_db()
    site_db.init_db()

    def callbacks(menu):
        return {b.callback_data for row in menu.inline_keyboard for b in row}

    async def check():
        member = SimpleNamespace(id=990002, username="member", full_name="Member")
        assert bot_policy.can_submit_signal(990001)
        assert not bot_policy.can_submit_signal(member.id)
        assert "menu_signal" not in callbacks(main_menu_kb())
        assert "menu_signal" not in callbacks(main_menu_kb(is_vip_helper=True, is_signal_giver=True))
        assert "menu_caller_hub" not in callbacks(main_menu_kb(is_signal_giver=True))
        assert "menu_signal" not in callbacks(main_menu_kb(is_admin=True))
        assert "menu_signal" in callbacks(admin_section_kb("signals"))
        assert "menu_caller_hub" in callbacks(admin_section_kb("signals"))
        assert "menu_leader" not in callbacks(main_menu_kb(is_admin=True))
        assert "menu_prize" not in callbacks(caller_menu_kb())
        assert "adm_endseason" not in callbacks(admin_section_kb("operations"))
        from signal_bot.keyboards.keyboards import signal_result_kb
        assert all("pt)" not in button.text for row in signal_result_kb(1, revision="0" * 16).inline_keyboard for button in row)
        for key in bot_policy.RETIRED_FEATURES:
            state = feature_controls.get_feature_state(key)
            assert not state["visible"] and not state["enabled"], key
            try:
                feature_controls.update_feature_control(key, enabled=True, updated_by=990001, expected_version=0)
            except feature_controls.FeatureControlValidationError:
                pass
            else:
                raise AssertionError("retired feature enabled: " + key)

        context = SimpleNamespace(chat_data={})
        for callback in ("menu_signal", "sigtype_fast", "fastcall_skipdir", "risk_low", "menu_leader", "menu_prize", "menu_caller_hub", "menu_mysignals", "menu_myresults", "selfresult_1_win_2x"):
            query = SimpleNamespace(data=callback, from_user=member, answer=AsyncMock())
            update = SimpleNamespace(callback_query=query, effective_chat=SimpleNamespace(type="private"))
            assert await common.guard_callback(update, context) is None, callback

        assert text_router.STEP_HANDLERS["fast_coin"] is signal_submission.handle_step_fast_coin
        assert text_router.STEP_HANDLERS["full_content"] is signal_submission.handle_step_full_content

        msg = SimpleNamespace(text="/fastcall PEPE", caption="", photo=[], reply_text=AsyncMock())
        update = SimpleNamespace(effective_user=member, message=msg, effective_chat=SimpleNamespace(type="private"))
        with patch.object(signals.signals_repo, "insert_signal") as insert:
            await signal_submission.cmd_fastcall(update, context)
            await signal_submission.cmd_fullsignal(update, context)
            await signal_submission.photo_handler(update, context)
            await signal_submission.submit_signal(SimpleNamespace(reply_text=AsyncMock()), context, member, "fast")
            insert.assert_not_called()

        conversation_state.start(context.chat_data, "fast_coin", step_key="signal_step", pending_type="fast")
        with patch.dict(text_router.STEP_HANDLERS, {"fast_coin": AsyncMock()}) as handlers:
            await text_router.text_handler(update, context)
            handlers["fast_coin"].assert_not_called()
        assert "signal_step" not in context.chat_data
        print("PASS: retired ranking and restricted signal entrypoints")

    async def check_photo_routing():
        context = SimpleNamespace(bot=SimpleNamespace(username="MemeLandBot"),
                                  chat_data={"signal_step": "full_content"})
        message = SimpleNamespace(caption="", reply_text=AsyncMock())
        update = SimpleNamespace(message=message, effective_user=SimpleNamespace(id=990001),
                                 effective_chat=SimpleNamespace(type="group"))
        with patch.object(signal_submission, "cmd_fullsignal", new_callable=AsyncMock) as submit, \
                patch.object(signal_submission.users_repo, "register_user") as register:
            for caption in ("", "BTC", "/fullsignal@OtherBot BTC", "/fullsignal@ BTC",
                            "/fullsignal@MemeLandBot@OtherBot BTC"):
                message.caption = caption
                await signal_submission.photo_handler(update, context)
            update.effective_chat.type = "private"
            message.caption = "/fullsignal@OtherBot BTC"
            await signal_submission.photo_handler(update, context)
            update.message = None
            await signal_submission.photo_handler(update, context)
            update.message = message
            submit.assert_not_awaited()
            register.assert_not_called()
            message.reply_text.assert_not_awaited()
            assert context.chat_data == {"signal_step": "full_content"}
            update.effective_chat.type = "supergroup"
            for caption in ("/fullsignal BTC", " /FullSignal@MEMELANDBOT BTC"):
                message.caption = caption
                await signal_submission.photo_handler(update, context)
                submit.assert_awaited_once_with(update, context)
                submit.reset_mock()

    asyncio.run(check_photo_routing())
    asyncio.run(check())
