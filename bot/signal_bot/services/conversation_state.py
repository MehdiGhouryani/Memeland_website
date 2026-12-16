"""Short-lived, token-bound Telegram conversation state."""
import math
import secrets
import time

TTL_SECONDS = 15 * 60
STARTED_AT_KEY = "_conversation_started_at"
TOKEN_KEY = "_conversation_token"


def start(chat_data, step, *, step_key="step", now=None, **values):
    """Replace pending state and return a fresh callback token."""
    chat_data.clear()
    chat_data.update(values)
    chat_data[step_key] = step
    chat_data[STARTED_AT_KEY] = time.time() if now is None else float(now)
    token = secrets.token_hex(6)
    chat_data[TOKEN_KEY] = token
    return token


def active_step(chat_data, *, now=None):
    """Return the current step, clearing missing, malformed or expired state."""
    step = chat_data.get("signal_step") or chat_data.get("step")
    if not step:
        return None
    current = time.time() if now is None else float(now)
    started = chat_data.get(STARTED_AT_KEY)
    valid_time = (
        isinstance(started, (int, float))
        and not isinstance(started, bool)
        and math.isfinite(started)
        and started <= current + 60
        and current - started <= TTL_SECONDS
    )
    if not valid_time:
        chat_data.clear()
        return None
    return str(step)


def is_active(chat_data, step, *, step_key="step", token=None, now=None):
    if active_step(chat_data, now=now) != step or chat_data.get(step_key) != step:
        return False
    if token is None:
        return True
    stored = chat_data.get(TOKEN_KEY)
    return (
        isinstance(stored, str)
        and isinstance(token, str)
        and stored.isascii() and token.isascii()
        and bool(stored)
        and secrets.compare_digest(stored, token)
    )


def touch(chat_data, *, now=None):
    if active_step(chat_data, now=now) is None:
        return False
    chat_data[STARTED_AT_KEY] = time.time() if now is None else float(now)
    return True


def set_step(chat_data, step, *, step_key="step", now=None):
    if active_step(chat_data, now=now) is None:
        return False
    chat_data[step_key] = step
    chat_data[STARTED_AT_KEY] = time.time() if now is None else float(now)
    return True


def finish(chat_data):
    """Remove workflow metadata without discarding unrelated panel filters."""
    for key in ("step", "signal_step", STARTED_AT_KEY, TOKEN_KEY):
        chat_data.pop(key, None)
