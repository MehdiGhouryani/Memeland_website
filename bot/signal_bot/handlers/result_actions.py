"""One write path for admin decisions, corrections and owner reports."""
from telegram.constants import ParseMode

from signal_bot.config.settings import RESULT_LABEL
from signal_bot.keyboards.keyboards import back_main_kb
from signal_bot.services import results, site_sync
from signal_bot.services.notify import safe_send_message
from signal_bot.utils import esc


async def save_selection(q, context, user, prefix):
    async def finish(text):
        await q.edit_message_text(text, reply_markup=back_main_kb())

    selection = results.parse_selection(q.data, prefix)
    if not selection:
        await finish("دکمه قدیمی یا نامعتبر است. فهرست نتایج را دوباره باز کن.")
        return
    sid, revision, key = selection
    outcome = results.apply_result(
        sid, key, set_by_user_id=user.id, expected_revision=revision,
        require_owner=prefix == "selfresult", require_open=prefix == "setresult",
    )
    if not outcome["ok"]:
        await finish("این انتخاب دیگر معتبر نیست. فهرست نتایج را دوباره باز کن.")
        return
    if not outcome["changed"]:
        await finish(f"نتیجهٔ #{sid} تغییری نکرد.")
        return

    delivery = await site_sync.deliver_result_event(outcome["event_id"])
    if delivery == "superseded":
        await finish("نسخهٔ جدیدتری از نتیجه ثبت شده است. فهرست را دوباره باز کن.")
        return
    label = RESULT_LABEL[key]
    action = "ثبت" if outcome["is_first_time"] else "اصلاح"
    status = "تحویل به پایگاه قدیمی تأیید شد." if delivery == "delivered" else "تحویل به پایگاه قدیمی هنوز تأیید نشده است."
    if prefix != "selfresult" and outcome["owner_id"] != user.id:
        previous = RESULT_LABEL.get(outcome["old_result"], "—")
        correction = "" if outcome["is_first_time"] else f"\\nنتیجه قبلی: {previous}"
        await safe_send_message(
            context.bot, chat_id=outcome["owner_id"],
            text=(f"✅ نتیجه سیگنال #{sid} {action} شد.\\n"
                  f"کوین: <b>{esc(outcome['coin'])} {esc(outcome['direction'] or '')}</b>\\n"
                  f"نتیجه: {label}{correction}"),
            parse_mode=ParseMode.HTML,
        )
    await finish(f"✅ نتیجهٔ #{sid} در ربات {action} شد — {label}\\n{status}")
