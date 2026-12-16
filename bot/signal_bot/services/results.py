"""Atomic Call result and durable synchronization; no gamification writes."""
from datetime import datetime
import hashlib
import re

from signal_bot.config import settings
from signal_bot.db.connection import get_db


def parse_signal_id(raw):
    if not isinstance(raw, str) or not re.fullmatch(r"[0-9]{1,19}", raw):
        return None
    value = int(raw)
    return value if 0 < value <= 2**63 - 1 else None


def parse_selection(data, prefix):
    if prefix not in ("setresult", "fixresult", "selfresult"):
        return None
    if not isinstance(data, str) or not data.startswith(prefix + "_"):
        return None
    parts = data[len(prefix) + 1:].split("_", 2)
    if len(parts) != 3:
        return None
    raw_id, revision, key = parts
    sid = parse_signal_id(raw_id)
    if not sid or not re.fullmatch(r"[0-9a-f]{16}", revision):
        return None
    if key == "open" or key not in settings.RESULT_LABEL:
        return None
    return sid, revision, key


def _snapshot(conn, signal_id):
    # Read the displayed value and its durable revision in one SQLite snapshot.
    row = conn.execute(
        """SELECT s.user_id, s.coin, s.direction, s.status, s.result, s.points,
                  v.event_id, s.closed_at
           FROM signals s LEFT JOIN sync_field_versions v
           ON v.signal_id=s.id AND v.field_name='result'
           WHERE s.id=?""",
        (signal_id,),
    ).fetchone()
    if not row:
        return None
    return (*row[:6], result_revision(signal_id, row[0], row[4], row[6], row[7]))


def result_revision(signal_id, owner, result, event_id, closed_at):
    # Compact enough for Telegram's 64-byte callback limit. This is a
    # concurrency check only. Actor and ownership are checked separately.
    version = repr((signal_id, owner, result, event_id, closed_at)).encode()
    return hashlib.blake2s(version, digest_size=8).hexdigest()


def result_snapshot(signal_id):
    conn = get_db()
    try:
        return _snapshot(conn, signal_id)
    finally:
        conn.close()


def apply_result(
    signal_id: int,
    result_key: str,
    set_by_user_id: int,
    sync_event_id: str = None,
    sync_version_at: str = None,
    *,
    expected_revision: str | None = None,
    require_owner: bool = False,
    require_open: bool = False,
):
    """Save a result and its event atomically; retain the legacy points field as zero."""
    if result_key not in settings.RESULT_LABEL:
        return {"ok": False, "error": "invalid_result"}
    from signal_bot.services import durable_sync

    conn = get_db()
    try:
        durable_sync.ensure_tables(conn)
        conn.execute("BEGIN IMMEDIATE")
        if sync_event_id and conn.execute(
            "SELECT 1 FROM sync_inbox WHERE event_id=?", (sync_event_id,)
        ).fetchone():
            conn.rollback()
            return {"ok": False, "duplicate": True}
        row = _snapshot(conn, signal_id)
        if not row:
            conn.rollback()
            return {"ok": False, "error": "not_found"}

        owner_id, coin, direction, status, old_result, old_points, revision = row
        if require_owner and owner_id != set_by_user_id:
            conn.rollback()
            return {"ok": False, "error": "not_owner"}
        if ((expected_revision is not None and revision != expected_revision)
                or (require_open and old_result != "open")):
            conn.rollback()
            return {"ok": False, "error": "stale"}
        if status != "approved":
            conn.rollback()
            return {"ok": False, "error": "not_approved"}

        if sync_event_id and sync_version_at:
            accepted = durable_sync._store_field_version(
                conn, signal_id, "result", sync_version_at, sync_event_id
            )
            if not accepted:
                durable_sync._record_inbox(
                    conn,
                    {
                        "event_id": sync_event_id,
                        "signal_id": signal_id,
                        "event_type": "signal.result",
                    },
                    "site",
                    signal_id,
                )
                conn.commit()
                return {"ok": True, "stale": True}

        is_first_time = old_result == "open" and result_key != "open"
        changed = old_result != result_key or int(old_points or 0) != 0
        event_id = None
        if changed:
            conn.execute(
                """UPDATE signals
                   SET result=?, points=0, closed_at=?, result_set_by=?
                   WHERE id=?""",
                (result_key, None if result_key == "open" else datetime.now().isoformat(),
                 set_by_user_id, signal_id),
            )
        if sync_event_id:
            durable_sync._record_inbox(
                conn,
                {
                    "event_id": sync_event_id,
                    "signal_id": signal_id,
                    "event_type": "signal.result",
                },
                "site",
                signal_id,
            )
        elif changed:
            # Repeated identical submissions must not fan out duplicate site
            # history events or create unnecessary work in the other database.
            event_id = durable_sync.enqueue_event(
                conn, signal_id, "signal.result",
                {"result_key": result_key, "points": 0},
            )
        conn.commit()

        return {
            "ok": True,
            "owner_id": owner_id,
            "coin": coin,
            "direction": direction,
            "is_first_time": is_first_time,
            "old_result": old_result,
            "new_points": 0,
            "changed": changed,
            "event_id": event_id,
        }
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
