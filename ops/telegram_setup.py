"""Generate private systemd settings for the single-host deployment."""
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import tempfile
from urllib.parse import urlsplit


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_env(path):
    if not path.exists():
        return {}
    values = {}
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith(("#", ";")):
            continue
        name, sep, value = line.partition("=")
        name, value = name.strip(), value.strip()
        require(sep and re.fullmatch(r"[A-Za-z_]\w*", name), "Expected KEY=value in " + path.name)
        if value.startswith(("'", '"')):
            require(len(value) >= 2 and value[-1] == value[0], "Invalid quote in " + name)
            value = value[1:-1]
        values[name] = value
    return values


def private_write(path, data):
    require(not path.is_symlink(), "Unexpected symlink")
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as out:
        out.write(data)
        out.flush()
        os.fsync(out.fileno())
    os.replace(out.name, path)


def encode(values):
    lines = []
    for key, value in values.items():
        require(not any(c in value for c in "'\r\n\0"), "Invalid character in " + key)
        lines.append(f"{key}='{value}'\n")
    return "".join(lines)


def settings(config, data, *, web=None, bot=None, web_port=3000):
    if web is None:
        web = read_env(config / "web.env")
    if bot is None:
        bot = read_env(config / "bot.env")
    require(re.fullmatch(r"[0-9]+:[\w-]+", bot.get("BOT_TOKEN", "")), "Check BOT_TOKEN in bot.env")
    ids = list(dict.fromkeys(i.strip() for i in bot.get("ADMIN_IDS", "").split(",")))
    require(all(re.fullmatch(r"[1-9][0-9]{0,15}", i) and int(i) < 2**53 for i in ids),
            "Check ADMIN_IDS in bot.env")
    origin = web.get("APP_URL", "").rstrip("/")
    url = urlsplit(origin)
    require(url.scheme == "https" and url.hostname and not url.username and not url.password
            and not url.path and not url.query and not url.fragment, "Check existing APP_URL")
    master = config / "telegram.key"
    if not master.exists():
        require(not (config / "web.auto").exists() and not (config / "bot.auto").exists(),
                "Restore missing telegram.key from backup")
        private_write(master, secrets.token_hex(32))
    require(not master.is_symlink() and not master.stat().st_mode & 0o077, "Protect telegram.key with mode 600")
    key = bytes.fromhex(master.read_text().strip())
    require(len(key) == 32, "Invalid telegram.key")

    def derive(label):
        return hmac.new(key, ("memeland:v1:" + label).encode(), hashlib.sha256).hexdigest()

    common = {}
    for name in ("MINI_BRIDGE_KEY", "TELEGRAM_SYNC_KEY"):
        existing = {source[name] for source in (web, bot) if source.get(name)}
        require(len(existing) <= 1, "Conflicting existing " + name)
        common[name] = next(iter(existing), derive(name))
        require(len(common[name]) >= 32, "Invalid " + name)
    require(len(set(common.values())) == 2, "Bridge and sync keys must differ")
    port = bot.get("IPN_WEBHOOK_PORT") or web.get("MINI_BRIDGE_PORT") or "8443"
    require(port.isdecimal() and 0 < int(port) <= 65535 and int(port) != web_port, "Invalid bot port")
    require(not web.get("MINI_BRIDGE_PORT") or web["MINI_BRIDGE_PORT"] == port, "Bridge ports differ")
    require(bot.get("MINI_WEBSITE_PORT") in (None, "", str(web_port)), "Conflicting website ports")
    previous = json.loads(web.get("MINI_ADMIN_MAP") or "{}")
    require(isinstance(previous, dict), "Invalid MINI_ADMIN_MAP")
    mapping = {}
    owners = []
    for uid in ids:
        if uid in previous:
            target = previous[uid]
            require(isinstance(target, str) and re.fullmatch(r"[\w-]+", target), "Invalid admin mapping")
        else:
            target = "c" + derive("owner:" + uid)[:24]
            owners.append(target)
        mapping[uid] = target
    require(len(set(mapping.values())) == len(ids), "Each admin needs a separate identity")
    website = dict(common, MINI_ADMIN_MAP=json.dumps(mapping, separators=(",", ":")), MINI_BRIDGE_PORT=port)
    polling = dict(common, MEMELAND_ENV="production", IPN_WEBHOOK_HOST="127.0.0.1",
                   IPN_WEBHOOK_PORT=port, MINI_WEBSITE_PORT=str(web_port), SITE_URL=origin,
                   MEMELAND_WEBSITE_ORIGIN=origin, ADMIN_IDS=",".join(ids))
    if not bot.get("SUPPORT_TELEGRAM_ID") and not bot.get("SUPPORT_USERNAME"):
        polling["SUPPORT_TELEGRAM_ID"] = ids[0]
    for name, file in dict(DB_FILE="signals.db", SITE_DB_FILE="site.db", NOTIFY_DB_FILE="notify.db",
                           PERSISTENCE_FILE="bot_state.pkl", UPLOAD_STORAGE_DIR="uploads").items():
        polling[name] = bot.get(name) or str(data / "bot" / file)
        require(Path(polling[name]).is_absolute(), "Expected absolute " + name)
    require(web.get("DATABASE_URL", "").startswith("file:/"), "Expected absolute website SQLite URL")
    paths = [Path(web["DATABASE_URL"][5:]).resolve()] + [Path(polling[n]).resolve() for n in
             ("DB_FILE", "SITE_DB_FILE", "NOTIFY_DB_FILE", "PERSISTENCE_FILE")]
    require(len(set(paths)) == len(paths), "Database paths must be separate")
    return website, polling, owners, paths


def provision(db, mapping, owners):
    # Reserved addresses cannot receive mail. Never match an existing owner by name or position.
    with db:
        for index, target in enumerate(mapping.values(), 1):
            row = db.execute("SELECT email FROM AdminUser WHERE id=?", (target,)).fetchone()
            if target not in owners:
                require(row, "Mapped admin missing")
                continue
            email = target + "@telegram.invalid"
            if row:
                require(row[0] == email, "Telegram admin identity conflict")
                continue
            db.execute("INSERT INTO AdminUser(id,email,displayName,role,updatedAt) "
                       "VALUES (?,?,?,'OWNER',CURRENT_TIMESTAMP)", (target, email, f"Telegram Admin {index}"))


if __name__ == "__main__":
    import sys
    db = sqlite3.connect(Path(sys.argv[1]).as_uri() + "?mode=rw", uri=True)
    provision(db, *json.load(sys.stdin))
