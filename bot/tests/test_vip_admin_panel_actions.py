#!/usr/bin/env python3
"""Exercise real Telegram VIP admin-panel actions against the shared VIP service."""
from __future__ import annotations

import asyncio
import os
import sqlite3
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace

TMP = tempfile.TemporaryDirectory(prefix="memeland-vip-actions-")
ROOT = Path(__file__).resolve().parents[1]
SITE_DB = Path(TMP.name) / "site.db"

os.environ.setdefault("BOT_TOKEN", "123456:LOCAL-VIP-ACTIONS-TEST")
os.environ["ADMIN_IDS"] = "950000001"
os.environ["SITE_DB_FILE"] = str(SITE_DB)
os.environ["DB_FILE"] = str(Path(TMP.name) / "signals.db")
sys.path.insert(0, str(ROOT))

from signal_bot.config import settings
from signal_bot.site import vip
from signal_bot.handlers import vip as vip_handlers
from signal_bot.services import conversation_state


ADMIN_ID = 950000001


def check(name: str, condition: bool) -> None:
    if not condition:
        raise AssertionError(name)
    print(f"PASS: {name}")


class FakeQuery:
    def __init__(self, data, chat_id=ADMIN_ID):
        self.data = data
        self.message = SimpleNamespace(chat_id=chat_id, reply_text=self.reply_text)
        self.answers = []
        self.edits = []

    async def reply_text(self, text):
        self.answers.append(text)

    async def edit_message_text(self, text, **kwargs):
        self.edits.append((text, kwargs))


class FakeMessage:
    def __init__(self):
        self.replies = []

    async def reply_text(self, text, **kwargs):
        self.replies.append((text, kwargs))


class FakeBot:
    def __init__(self):
        self.sent = []

    async def send_message(self, **kwargs):
        self.sent.append(kwargs)


class FakeContext:
    def __init__(self):
        self.chat_data = {}
        self.bot = FakeBot()


def fake_update(*, callback=None, user_id=ADMIN_ID):
    message = FakeMessage()
    return SimpleNamespace(
        effective_user=SimpleNamespace(id=user_id),
        message=message,
        effective_message=message,
        callback_query=callback,
    )


def main() -> None:
    original_db = vip.get_db
    original_admin_ids = vip_handlers.site_auth.get_admin_ids
    original_identity = vip_handlers.site_auth._resolve_identity
    original_issue = vip_handlers.vip_group.issue_invite
    original_remove = vip_handlers.vip_group.remove_membership
    original_setting_admins = settings.ADMIN_IDS

    def temporary_db():
        conn = sqlite3.connect(SITE_DB, timeout=8)
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    async def issue_invite(_bot, _item, force=False):
        return "sent"

    async def remove_membership(_bot, item):
        return "removed"

    try:
        vip.get_db = temporary_db
        settings.ADMIN_IDS = [ADMIN_ID]
        vip_handlers.site_auth.get_admin_ids = lambda: [ADMIN_ID]
        vip_handlers.site_auth._resolve_identity = lambda _uid: (None, None)
        vip_handlers.vip_group.issue_invite = issue_invite
        vip_handlers.vip_group.remove_membership = remove_membership
        vip.init_db()

        async def scenarios():
            context = FakeContext()

            # Cancel must clear pending input state and target id.
            context.chat_data.update({"step": "vip_extend_input", "vip_target_id": 960000001})
            q = FakeQuery("adm_vip")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, "adm_vip"
            )
            check("لغو و بازگشت، مرحله ورودی و شناسه هدف را پاک می‌کند",
                  "step" not in context.chat_data and "vip_target_id" not in context.chat_data)
            check("پس از لغو، فهرست VIP باز می‌شود", bool(q.edits))

            # Grant through text step calls the central vip.grant service.
            q = FakeQuery("adm_vip_grant")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, "adm_vip_grant"
            )
            check("ورود به فرم اعطا مرحله صحیح را تنظیم می‌کند",
                  context.chat_data.get("step") == "vip_grant_input")
            update = fake_update()
            await vip_handlers.handle_step_vip_grant(
                update, context, update.effective_user, "960000001 30"
            )
            active = vip.get_active(960000001)
            check("اعطا از فرم بات در مخزن مرکزی ثبت می‌شود",
                  active is not None and active["telegram_id"] == 960000001)
            check("پس از اعطای موفق، مرحله ورودی پاک می‌شود",
                  "step" not in context.chat_data)

            # Entering the extend form and submitting it creates a new period.
            q = FakeQuery(f"adm_vip_extend_960000001_{active['id']}")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            old_id = context.chat_data.get("vip_target_id")
            check("دکمه تمدید شناسه هدف و مرحله را تنظیم می‌کند",
                  old_id == 960000001 and context.chat_data["vip_period_id"] == active["id"]
                  and context.chat_data.get("step") == "vip_extend_input")
            update = fake_update()
            await vip_handlers.handle_step_vip_extend(
                update, context, update.effective_user, "15"
            )
            renewed = vip.get_active(960000001)
            check("تمدید از فرم بات دوره جدیدی در همان مخزن می‌سازد",
                  renewed is not None and renewed["id"] != active["id"])
            check("پس از تمدید، metadata مرحله و شناسه هدف پاک می‌شوند",
                  not any(key in context.chat_data for key in (
                      "step", "_conversation_started_at", "_conversation_token", "vip_target_id", "vip_period_id"
                  )))

            # Invite button delegates to the shared group lifecycle.
            q = FakeQuery(f"adm_vip_invite_960000001_{renewed['id']}")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            check("دعوت مجدد برای عضویت فعال به سرویس گروه واگذار می‌شود",
                  q.answers and q.answers[-1].startswith("✅"))

            # Any non-form panel action must terminate an unfinished VIP text step.
            for callback_data in (
                "adm_vip_page_1",
                "adm_vip_clear",
                f"adm_vip_detail_{active['id']}",
                f"adm_vip_invite_960000001_{renewed['id']}",
                f"adm_vip_revoke_960000001_{renewed['id']}",
            ):
                conversation_state.start(
                    context.chat_data,
                    "vip_extend_input",
                    vip_target_id=960000001,
                )
                q = FakeQuery(callback_data)
                update = fake_update(callback=q)
                await vip_handlers.vip_admin_callback(
                    update, context, q, update.effective_user, callback_data
                )
                check(
                    f"اقدام پنل مرحله متنی VIP را می‌بندد: {callback_data}",
                    conversation_state.active_step(context.chat_data) is None
                    and "vip_target_id" not in context.chat_data,
                )

            # A following text message must not be routed into the old VIP handler.
            from signal_bot.handlers import text_router
            old_extend_handler = text_router.STEP_HANDLERS["vip_extend_input"]
            unexpected_dispatch = []

            async def record_unexpected_vip_dispatch(*_args):
                unexpected_dispatch.append(True)

            text_router.STEP_HANDLERS["vip_extend_input"] = record_unexpected_vip_dispatch
            try:
                text_update = SimpleNamespace(
                    effective_user=SimpleNamespace(
                        id=ADMIN_ID, username="admin", full_name="Admin"
                    ),
                    effective_chat=SimpleNamespace(type="private"),
                    message=FakeMessage(),
                )
                await text_router.text_handler(text_update, context)
            finally:
                text_router.STEP_HANDLERS["vip_extend_input"] = old_extend_handler
            check("متن بعدی پس از خروج از پنل به مرحله تمدید قبلی dispatch نمی‌شود",
                  not unexpected_dispatch)

            # Destructive confirmation is bound to the exact membership period.
            q = FakeQuery(f"adm_vip_revoke_960000001_{renewed['id']}")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            confirmation_markup = q.edits[-1][1]["reply_markup"]
            confirm_callbacks = [
                button.callback_data
                for row in confirmation_markup.inline_keyboard
                for button in row
            ]
            old_active = vip.get_active(960000001)
            old_confirmation = f"adm_vip_revoke_yes_960000001_{old_active['id']}"
            check("لغو با شناسه دوره مشخص و تأیید صریح محافظت می‌شود",
                  old_confirmation in confirm_callbacks)

            # Renew between rendering the prompt and clicking its old button.
            newer = vip.extend(960000001, 7, granted_by=ADMIN_ID)
            q = FakeQuery(old_confirmation)
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            current = vip.get_active(960000001)
            check("تأیید قدیمی نمی‌تواند دوره تمدیدشده را لغو کند",
                  current is not None and current["id"] == newer["id"])
            check("تأیید قدیمی به‌صورت هشدار رد می‌شود",
                  q.answers and "منقضی" in q.answers[-1])

            # A fresh prompt confirms the currently active period.
            q = FakeQuery(f"adm_vip_revoke_960000001_{newer['id']}")
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            fresh_markup = q.edits[-1][1]["reply_markup"]
            fresh_callbacks = [
                button.callback_data
                for row in fresh_markup.inline_keyboard
                for button in row
            ]
            fresh_confirmation = f"adm_vip_revoke_yes_960000001_{newer['id']}"
            check("فهرست جدید فقط تأیید دوره فعال را می‌سازد",
                  fresh_confirmation in fresh_callbacks)

            q = FakeQuery(fresh_confirmation)
            update = fake_update(callback=q)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            check("تأیید جدید دوره مشخص‌شده را لغو می‌کند",
                  vip.get_active(960000001) is None)
            check("پس از لغو، اعلان نتیجه برای مدیر ارسال می‌شود",
                  any("لغو شد" in item["text"] for item in context.bot.sent))

            # Invalid callback payloads must not escape into handler exceptions.
            for data in ("adm_vip_page_-1", "adm_vip_page_nope",
                         "adm_vip_status_unknown", "adm_vip_detail_x",
                         "adm_vip_revoke_0", "adm_vip_extend_960000001", "adm_vip_invite_960000001",
                         "adm_vip_revoke_960000001", "adm_vip_status_bad_active", "adm_vip_revoke_yes_960000001",
                         "adm_vip_revoke_yes_960000001_not-an-id", "adm_vip_invite_-3"):
                q = FakeQuery(data)
                update = fake_update(callback=q)
                await vip_handlers.vip_admin_callback(
                    update, context, q, update.effective_user, data
                )
                check(f"callback نامعتبر امن رد می‌شود: {data}",
                      bool(q.answers) and not q.edits)

            # A non-admin cannot invoke any of these panel actions.
            vip_handlers.site_auth.get_admin_ids = lambda: []
            q = FakeQuery("adm_vip")
            update = fake_update(callback=q, user_id=970000001)
            await vip_handlers.vip_admin_callback(
                update, context, q, update.effective_user, q.data
            )
            check("کاربر غیرادمین از پنل VIP رد می‌شود",
                  q.answers and "دسترسی" in (q.answers[-1] or ""))

        asyncio.run(scenarios())
    finally:
        vip.get_db = original_db
        vip_handlers.site_auth.get_admin_ids = original_admin_ids
        vip_handlers.site_auth._resolve_identity = original_identity
        vip_handlers.vip_group.issue_invite = original_issue
        vip_handlers.vip_group.remove_membership = original_remove
        settings.ADMIN_IDS = original_setting_admins
        TMP.cleanup()


if __name__ == "__main__":
    main()
