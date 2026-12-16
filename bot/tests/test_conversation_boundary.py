#!/usr/bin/env python3
"""Conversation dispatch denies stale, blocked and group state."""
import asyncio
import os
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(BOT_TOKEN="123456:TEST", ADMIN_IDS="777", DB_FILE=str(Path(tmp)/"bot.db"), SITE_DB_FILE=str(Path(tmp)/"site.db"), NOTIFY_DB_FILE=str(Path(tmp)/"notify.db"))
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from signal_bot.handlers import text_router
    from signal_bot.services import bot_policy, conversation_state
    from signal_bot.site import feature_controls

    async def check():
        for uid, chat, blocked, permitted in [(777,"private",False,True),(123,"private",False,False),(777,"group",False,False),(777,"private",True,False)]:
            dispatch = AsyncMock()
            msg = SimpleNamespace(text="draft", reply_text=AsyncMock())
            update = SimpleNamespace(effective_user=SimpleNamespace(id=uid,username="test",full_name="Test"), effective_chat=SimpleNamespace(type=chat), message=msg)
            state = {}
            conversation_state.start(state, "broadcast", broadcast_token="stale")
            context = SimpleNamespace(chat_data=state)
            with patch.dict(text_router.STEP_HANDLERS,{"broadcast":dispatch}), patch.object(bot_policy,"is_blocked",return_value=blocked), patch.object(feature_controls,"is_enabled",return_value=True), patch.object(text_router.users_repo,"register_user"):
                await text_router.text_handler(update,context)
            assert dispatch.called == permitted, (uid,chat,blocked)
            if not permitted and chat=="private":
                assert not context.chat_data
    asyncio.run(check())
    print("PASS: private-only dispatch and stale permission checks")
