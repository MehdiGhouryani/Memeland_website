"""Shared v1 wire format. The bot signs exactly the bytes sent to Next."""
import hashlib
import hmac


def proof(kind, key, prefix, payload):
    if kind not in ("alpha", "sync"):
        raise ValueError("Unknown bridge")
    value = f"{prefix}.{payload}"
    mac = hmac.new(key.encode(), f"{kind}:v1:{value}".encode(), hashlib.sha256).hexdigest()
    return f"{value if kind == 'alpha' else prefix}.{mac}"
