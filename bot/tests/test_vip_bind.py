"""First-time binding requires a main Telegram owner and explicit group permissions."""
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace as NS
import unittest
from unittest.mock import AsyncMock, patch

tmp = tempfile.TemporaryDirectory()
os.environ.update(ADMIN_IDS="123", BOT_TOKEN="123:test", SITE_DB_FILE=tmp.name+"/site.db",
                  DB_FILE=tmp.name+"/bot.db", VIP_GROUP_ID="")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from signal_bot.services import vip_group, bot_policy
from signal_bot.site import db


class Binding(unittest.IsolatedAsyncioTestCase):
    async def test_only_intended_group(self):
        db.init_db()
        admin = NS(status="administrator")
        me = NS(status="administrator", can_invite_users=True, can_restrict_members=False)
        bot = NS(id=42, get_chat_member=AsyncMock(side_effect=lambda chat, uid: me if uid == 42 else admin))
        ctx = NS(bot=bot)
        msg = NS(sender_chat=None, reply_text=AsyncMock())
        update = NS(effective_chat=NS(id=-100, type="supergroup"), effective_user=NS(id=456),
                    effective_message=msg)
        with patch.object(bot_policy, "is_blocked", return_value=False):
            await vip_group.bind_group(update, ctx)
            bot.get_chat_member.assert_not_awaited()
            update.effective_user.id = 123
            await vip_group.bind_group(update, ctx)
            self.assertFalse(vip_group.group_enabled())
            me.can_restrict_members = True
            await vip_group.bind_group(update, ctx)
            self.assertEqual(vip_group._configured_group_id(), -100)
            update.effective_chat.id = -200
            await vip_group.bind_group(update, ctx)
            self.assertEqual(vip_group._configured_group_id(), -100)


if __name__ == "__main__":
    unittest.main()
