"""Offline registered Telegram actions against two real temporary SQLite stores."""
import asyncio
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from telegram import CallbackQuery, Update, User
from telegram.ext import CallbackQueryHandler

TMP = tempfile.TemporaryDirectory()
os.environ.update(BOT_TOKEN="123456:LOCAL", ADMIN_IDS="701,702",
                  DB_FILE=f"{TMP.name}/bot.db", SITE_DB_FILE=f"{TMP.name}/site.db",
                  NOTIFY_DB_FILE=f"{TMP.name}/notify.db")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from signal_bot.db import connection, users_repo, signals_repo
from signal_bot.handlers import registration, admin_signals, result_actions, signal_submission
from signal_bot.keyboards.keyboards import signal_result_kb
from signal_bot.services import results, durable_sync, site_sync, image_upload, access
from signal_bot.site import db as site_db, signals as site_signals, feature_controls

connection.init_db()
site_db.init_db()
for uid in (701, 702, 703):
    users_repo.register_user(uid, f"user{uid}", f"User {uid}")
handlers = []
registration.register_handlers(SimpleNamespace(add_handler=handlers.append))
context = SimpleNamespace(bot=SimpleNamespace(), chat_data={})


async def click(data, actor=701, photo=False):
    user = User(actor, "Owner", False)
    update = Update(1, callback_query=CallbackQuery("test", user, "chat", data=data))
    callback = next(h.callback for h in handlers if isinstance(h, CallbackQueryHandler) and h.check_update(update))
    q = SimpleNamespace(data=data, from_user=user, answer=AsyncMock(), edit_message_text=AsyncMock(),
                        edit_message_caption=AsyncMock(), message=SimpleNamespace(chat_id=actor, photo=photo))
    await callback(SimpleNamespace(callback_query=q, effective_user=user,
                                   effective_chat=SimpleNamespace(type="private")), context)
    q.answer.assert_awaited_once()
    return q


def selection(markup, key):
    buttons = [b.callback_data for row in markup.inline_keyboard for b in row]
    assert all(len(value.encode()) <= 64 for value in buttons)
    return next(value for value in buttons if value.endswith("_" + key))


def event_count(sid, event):
    with closing(connection.get_db()) as db:
        return db.execute("SELECT COUNT(*) FROM sync_outbox WHERE signal_id=? AND event_type=?",
                          (sid, event)).fetchone()[0]


def race():
    sid = signals_repo.insert_signal(701, "RACE")

    def decide(index):
        status = "approved" if index % 2 else "rejected"
        return status, signals_repo.set_signal_status(sid, status, reviewed_by=index + 1)

    with ThreadPoolExecutor(max_workers=8) as pool:
        winners = [status for status, won in pool.map(decide, range(16)) if won]
    assert winners == [signals_repo.get_signal_for_result(sid)[3]]
    assert event_count(sid, "signal.created") == int(winners[0] == "approved")
    print("PASS competing reviewers commit exactly one decision")

    sid = signals_repo.insert_signal(701, "EDIT")
    assert signals_repo.set_signal_status(sid, "approved")
    revision = results.result_snapshot(sid)[-1]

    def submit(key):
        return results.apply_result(sid, key, 701, expected_revision=revision, require_open=True)

    with ThreadPoolExecutor(max_workers=8) as pool:
        writes = list(pool.map(submit, ["loss", "win_2x"] * 8))
    assert sum(w["ok"] for w in writes) == 1
    assert sum(w.get("error") == "stale" for w in writes) == 15
    assert event_count(sid, "signal.result") == 1
    durable_sync.process_pending_events(50)
    print("PASS concurrent conflicting results emit one event")


async def workflow():
    sid = signals_repo.insert_signal(701, "FLOW", photo_file_id="offline")
    with (patch.object(admin_signals, "safe_send_message", new_callable=AsyncMock) as review_notice,
          patch.object(result_actions, "safe_send_message", new_callable=AsyncMock) as result_notice,
          patch.object(image_upload, "upload_telegram_photo", AsyncMock(return_value=None)) as upload):
        await click(f"approve_{sid}", actor=703)
        assert signals_repo.get_signal_for_result(sid)[3] == "pending"
        approved = await click(f"approve_{sid}", actor=702, photo=True)
        assert "تصویر منتقل نشد" in approved.edit_message_caption.await_args.kwargs["caption"]
        await click(f"reject_{sid}", photo=True)
        await click(f"approve_{sid}", photo=True)
        assert signals_repo.get_signal_for_result(sid)[3] == "approved"
        assert event_count(sid, "signal.created") == 1
        upload.assert_awaited_once()
        review_notice.assert_awaited_once()
        site_id = site_signals.get_id_by_bot_signal_id(sid)
        assert site_id
        print("PASS photo decision, partial image failure and duplicate approval/rejection")

        await click("adm_result", actor=702)
        markup = next(call.kwargs["reply_markup"] for call in review_notice.await_args_list
                      if "reply_markup" in call.kwargs and f"#{sid}</b>" in call.kwargs["text"])
        first = selection(markup, "win_2x")
        assert first.startswith(f"setresult_{sid}_")
        for bad in (f"setresult_{sid}_loss", "selfresult_bad", "myresult_۱۲",
                    "myresult_999999999999999999999", first.replace("win_2x", "open")):
            await click(bad)
        assert event_count(sid, "signal.result") == 0
        with patch.object(durable_sync, "process_pending_events", side_effect=RuntimeError("offline")):
            pending = await click(first, actor=702)
            assert "تأیید نشده" in pending.edit_message_text.await_args.args[0]
        assert durable_sync.event_status("bot", sid, "signal.result") == "pending"
        durable_sync.process_pending_events(20)
        await click(selection(markup, "loss"), actor=702)
        assert event_count(sid, "signal.result") == 1
        result_notice.assert_awaited_once()
        assert site_signals.get_by_id_full(site_id)["result"] == site_sync.RESULT_TO_SITE["win_2x"][0]
        print("PASS outcome survives interrupted delivery and stale first-result action")

        owner = await click(f"myresult_{sid}")
        owner_markup = owner.edit_message_text.await_args.kwargs["reply_markup"]
        old = selection(owner_markup, "loss")
        await click(old, actor=702)
        await click(selection(owner_markup, "win_2x"))
        assert event_count(sid, "signal.result") == 1
        msg = SimpleNamespace(reply_html=AsyncMock())
        await admin_signals.handle_step_admin_fix_result_id(
            SimpleNamespace(message=msg), context, SimpleNamespace(id=702), f"#{sid}")
        correction = selection(msg.reply_html.await_args.kwargs["reply_markup"], "win_5x")
        assert correction.startswith("fixresult_")
        with patch.object(feature_controls, "is_enabled", return_value=False) as flag:
            await click(correction, actor=702)
            flag.assert_called_once_with("bot.admin.fix_signal_results")
        assert event_count(sid, "signal.result") == 1
        confirmed = await click(correction, actor=702)
        assert "تحویل به پایگاه قدیمی تأیید شد" in confirmed.edit_message_text.await_args.args[0]
        await click(old)
        assert results.result_snapshot(sid)[4] == "win_5x"
        current = await click(f"myresult_{sid}")
        await click(selection(current.edit_message_text.await_args.kwargs["reply_markup"], "win_2x"))
        await click(old)  # value returned to win_2x but the old revision remains stale
        assert results.result_snapshot(sid)[4] == "win_2x"
        assert event_count(sid, "signal.result") == 3
        assert result_notice.await_count == 2
        with closing(site_db.get_db()) as db:
            assert db.execute("SELECT COUNT(*) FROM signal_result_history WHERE signal_id=?",
                              (site_id,)).fetchone()[0] == 3
        print("PASS ownership, feature gate, corrections, repeated values and exact site history")

        # Reopening must change the actual bot row, not just its sync metadata.
        site_signals.set_result(site_id, "", "open")
        durable_sync.process_pending_events(20)
        assert results.result_snapshot(sid)[4] == "open"
        with closing(connection.get_db()) as db:
            assert db.execute("SELECT closed_at FROM signals WHERE id=?", (sid,)).fetchone() == (None,)
        assert event_count(sid, "signal.result") == 3
        assert "result" not in site_sync.sync_health()["field_drift"]
        print("PASS site reopen clears bot close time without echoing another event")

        draft = results.apply_result(sid, "loss", 702)
        site_signals.set_result(site_id, "+50%", "win")
        assert await site_sync.deliver_result_event(draft["event_id"]) == "superseded"
        assert results.result_snapshot(sid)[4] == "win_sl"
        assert not await site_sync.push_signal_result(sid, "loss", 0)
        assert event_count(sid, "signal.result") == 4
        print("PASS consumed but superseded result is not reported as delivered")

        rejected = signals_repo.insert_signal(701, "NO")
        await click(f"reject_{rejected}")
        await click(f"approve_{rejected}")
        assert event_count(rejected, "signal.created") == 0
        assert signals_repo.get_signal_for_result(rejected)[3] == "rejected"
        selection(signal_result_kb(2**63 - 1, prefix="selfresult", revision="a"*16), "win_10x")
        print("PASS rejection remains final and largest buttons fit Telegram")

    context.chat_data.update(coin="AUTO", direction="LONG")
    msg = SimpleNamespace(reply_html=AsyncMock())
    with (patch.object(access, "is_auto_publish_role", return_value=True),
          patch.object(signal_submission, "safe_send_message", new_callable=AsyncMock),
          patch.object(site_sync, "push_signal_created", side_effect=RuntimeError("offline"))):
        await signal_submission.submit_signal(msg, context, User(701, "Owner", False), "fast")
    assert not context.chat_data and "تأیید نشد" in msg.reply_html.await_args.args[0]
    assert durable_sync.pending_counts()["bot"] == 1
    durable_sync.process_pending_events(20)
    assert durable_sync.pending_counts()["bot"] == 0
    print("PASS automatic approval leaves a retryable event after delivery error")


if __name__ == "__main__":
    try:
        race()
        asyncio.run(workflow())
    finally:
        TMP.cleanup()
