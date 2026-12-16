"""Telegram process entry point."""
import logging
from telegram import Update
from telegram.error import BadRequest
from telegram.ext import ApplicationBuilder, PicklePersistence
from signal_bot.config import settings
from signal_bot.db import connection as db_connection, notify_db
from signal_bot.site import db as site_db, vip as site_vip
from signal_bot.web.ipn_server import start_web_server
from signal_bot.handlers.registration import register_handlers
from signal_bot.jobs.registration import register_workers

WEB_RUNNER = None


async def _post_init(application):
    global WEB_RUNNER
    from signal_bot.services.bot_identity import ensure_bot_username
    await ensure_bot_username(application.bot)
    WEB_RUNNER = await start_web_server(application.bot)


async def _post_shutdown(application):
    global WEB_RUNNER
    if WEB_RUNNER:
        await WEB_RUNNER.cleanup()
        WEB_RUNNER = None
        logging.info("سرور وب بات خاموش شد.")


async def _error_handler(update, context):
    """
    error handler سراسری.
    خطای تکراری «Message is not modified» نادیده گرفته می‌شود.
    """
    err = context.error
    if isinstance(err, BadRequest) and "message is not modified" in str(err).lower():
        logging.debug("کاربر روی محتوای فعلی دوباره کلیک کرد (نادیده گرفته شد).")
        return
    logging.error(f"خطای مدیریت‌نشده در پردازش یک آپدیت: {err}", exc_info=err)


def main():
    settings.setup_logging()
    settings.validate()
    settings.ensure_storage_parent(settings.PERSISTENCE_FILE)

    db_connection.init_db()
    site_db.init_db()
    site_vip.init_db()
    notify_db.init_db()

    app = (
        ApplicationBuilder()
        .token(settings.TOKEN)
        .persistence(PicklePersistence(filepath=settings.PERSISTENCE_FILE))
        .post_init(_post_init)
        .post_shutdown(_post_shutdown)
        .build()
    )
    app.add_error_handler(_error_handler)

    register_handlers(app)
    register_workers(app)

    logging.info("MemeLand bot ready: signals, VIP, notifications, internal API")
    # Telegram این نوع update را به‌صورت پیش‌فرض حذف می‌کند؛ برای ChatMemberHandler باید صریح باشد.
    app.run_polling(allowed_updates=Update.ALL_TYPES)


if __name__ == "__main__":
    main()