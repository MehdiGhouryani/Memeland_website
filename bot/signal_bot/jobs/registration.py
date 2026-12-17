"""Worker registration and monitoring."""
import logging
from signal_bot.services import outbox, announce, worker_monitor, durable_sync
from signal_bot.site import auth as site_auth
from signal_bot.jobs.scheduled import vip_expiry_job


async def _purge_sessions_job(context):
    """پاک‌سازی دوره‌ی سشن‌های منقضی — قبلاً هیچ‌وقت چیزی حذف نمی‌شد."""
    site_auth.purge_expired_sessions()


def _schedule_monitored_job(job_queue, name, callback, *, interval, first, required=False):
    worker_monitor.register_worker(
        name, interval_sec=interval, first_delay_sec=first, required=required
    )
    job_queue.run_repeating(
        worker_monitor.wrap_job(name, callback),
        interval=interval, first=first, name=name,
    )



def register_workers(app):
    # ── جاب‌های زمان‌بندی (Job Queue) ────────────────────
    jq = app.job_queue
    worker_monitor.set_scheduler_available(jq is not None)
    if jq is not None:
        from signal_bot.services import website_sync
        if website_sync.enabled():
            _schedule_monitored_job(
                jq, "website_sync", website_sync.sync_job,
                interval=10, first=4, required=True,
            )
        _schedule_monitored_job(
            jq, "notification_outbox", outbox.outbox_job,
            interval=1, first=5, required=True,
        )
        _schedule_monitored_job(
            jq, "durable_sync", durable_sync.sync_outbox_job,
            interval=2, first=8, required=True,
        )
        _schedule_monitored_job(
            jq, "announce_sweep", announce.announce_sweep,
            interval=10, first=15, required=True,
        )
        _schedule_monitored_job(
            jq, "worker_health_watchdog", worker_monitor.watchdog_job,
            interval=30, first=65,
        )
        _schedule_monitored_job(
            jq, "purge_sessions", _purge_sessions_job,
            interval=86400, first=300, required=False,
        )
        _schedule_monitored_job(
            jq, "vip_expiry", vip_expiry_job,
            interval=3600, first=60, required=False,
        )
    else:
        logging.error("WorkerSchedulerUnavailable: python-telegram-bot JobQueue is missing")

