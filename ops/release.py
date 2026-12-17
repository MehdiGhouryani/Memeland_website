"""One-host release runner for the documented systemd layout, invoked by update.sh."""
import fcntl
import getpass
import hashlib
import hmac
import json
import os
from pathlib import Path
import pwd
import secrets
import shutil
import subprocess
import sys
import time
import urllib.request

from telegram_setup import encode, private_write, read_env, require, settings

config = Path("/etc/memeland")
data = Path("/var/lib/memeland")
base = Path("/srv/memeland")
backups = Path("/var/backups/memeland")
current = base / "current"
units = Path("/etc/systemd/system")
bot_unit = units / "memeland-bot.service"
web_drop = units / "memeland.service.d/90-telegram.conf"
bot = "memeland-bot.service"
web = "memeland.service"


def system(*args):
    subprocess.run(["systemctl", *args], check=True)


def ready(url, key=None):
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for _ in range(60):
        req = urllib.request.Request(url)
        if key:
            req.data = b'{"action":"pending"}'
            prefix = f"{int(time.time())}.{secrets.token_hex(16)}"
            signature = hmac.new(key.encode(), f"sync:v1:{prefix}.".encode() + req.data, hashlib.sha256)
            req.add_header("X-ML-Sync", prefix + "." + signature.hexdigest())
            req.add_header("Content-Type", "application/json")
        try:
            with client.open(req, timeout=3) as response:
                body = json.load(response)
                if (isinstance(body.get("items"), list) if key else body.get("status") in ("ok", "ready")):
                    return
        except (OSError, ValueError):
            pass
        time.sleep(2)
    raise RuntimeError("Readiness failed for " + url)


def release():
    require(os.geteuid() == 0, "Start via update.sh")
    os.umask(0o077)
    account = pwd.getpwnam("memeland")
    require((base / "releases").is_dir() and current.is_symlink() and current.is_dir() and (config / "web.env").is_file(),
            "Use the existing systemd layout in ops/README.md")
    require(not bot_unit.exists() or (config / "bot.auto").exists(), "Existing custom bot unit: review before migration")
    with (config / "release.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        deploy(account)


def deploy(account):
    require(not (config / "bot.auto").exists() or (config / "bot.env").exists(),
            "Restore missing bot.env before proceeding")
    if not (config / "bot.env").exists():
        token = getpass.getpass("BOT_TOKEN (hidden): ").strip()
        ids = input("ADMIN_IDS (comma separated): ").strip()
        private_write(config / "bot.env", encode(dict(BOT_TOKEN=token, ADMIN_IDS=ids)))
    website, polling, owners, paths = settings(config, data)
    web_env = read_env(config / "web.env")
    require(paths[0].is_file(), "Missing existing website database")
    require(not (config / "bot.env").stat().st_mode & 0o077, "Protect bot.env with chmod 600")
    if not (config / "bot.auto").exists():
        require(input("Confirm any old Telegram poller is stopped and group sync is intended [yes]: ") == "yes",
                "Stopped before cutover")
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest = base / "releases" / stamp
    dest.mkdir(parents=True)
    state = data / "bot"
    if not state.exists():
        state.mkdir()
        os.chown(state, account.pw_uid, account.pw_gid)
    os.chown(dest, account.pw_uid, account.pw_gid)
    process = dict(cwd=dest, user=account.pw_uid, group=account.pw_gid, extra_groups=[])
    common = dict(PATH=os.environ["PATH"], HOME=str(dest), NEXT_TELEMETRY_DISABLED="1")
    def run(*cmd, env=None, **kw):
        subprocess.run(cmd, check=True, **process, env={**common, **(env or {})}, **kw)

    # Export tracked files only. Dependencies, migrations and builds run without root.
    with subprocess.Popen(["git", "-c", f"safe.directory={Path.cwd()}", "archive", "HEAD"],
                          stdout=subprocess.PIPE) as archive:
        run("tar", "-xf", "-", stdin=archive.stdout)
        require(archive.wait() == 0, "Git export failed")
    run("npm", "ci", "--include=dev", env={"DATABASE_URL": "file:" + str(dest / "build.db")})
    run("python3", "-m", "venv", ".venv")
    run(".venv/bin/python", "-m", "pip", "install", "-r", "bot/requirements.txt")
    run(".venv/bin/python", "-c", "import sys; sys.path.insert(0,'bot'); from signal_bot.config import settings; settings.validate()",
        env={**read_env(config / "bot.env"), **polling})
    build = dict(web_env, DATABASE_URL="file:" + str(dest / "build.db"))
    run("python3", "-c", "from pathlib import Path; Path('build.db').touch()")
    run("npm", "run", "db:deploy", env=build)
    run("npm", "run", "build", env=build)
    run("npm", "run", "db:check-drift", env=build)
    backup = backups / stamp
    backup.mkdir(parents=True)
    previous = current.resolve()
    (backup / "previous").write_text(str(previous))
    print("Private recovery directory:", backup, flush=True)
    migrated = False
    try:
        if bot_unit.exists():
            system("stop", bot)
        system("stop", web)
        # Both writers have stopped. Keep WAL, journals, bot persistence and private settings together.
        shutil.copytree(config, backup / "config", symlinks=True)
        for index, path in enumerate(paths):
            folder = backup / str(index)
            folder.mkdir()
            (folder / "path").write_text(str(path))
            for suffix in ("", "-wal", "-shm", "-journal"):
                source = Path(str(path) + suffix)
                if source.is_file():
                    shutil.copy2(source, folder / ("state" + suffix))
        migrated = True
        run("npm", "run", "db:deploy", env=web_env)
        run("npm", "run", "db:check-drift", env=web_env)
        run("python3", "ops/telegram_setup.py", str(paths[0]),
            input=json.dumps([json.loads(website["MINI_ADMIN_MAP"]), owners]).encode())
        private_write(config / "web.auto", encode(website))
        private_write(config / "bot.auto", encode(polling))
        web_drop.parent.mkdir(mode=0o755, exist_ok=True)
        private_write(web_drop, "[Service]\nEnvironmentFile=/etc/memeland/web.auto\n")
        private_write(bot_unit, Path("ops/memeland-bot.service").read_text())
        system("daemon-reload")
        link = base / ("next-" + stamp)
        link.symlink_to(dest)
        os.replace(link, current)
        system("start", web)
        ready("http://127.0.0.1:3000/api/health/ready")
        ready("http://127.0.0.1:3000/api/internal/v1/sync", polling["TELEGRAM_SYNC_KEY"])
        system("enable", "--now", bot)
        ready("http://127.0.0.1:" + polling["IPN_WEBHOOK_PORT"] + "/healthz")
        print("Website, signed synchronization and Telegram worker are ready.")
    except BaseException:
        if not migrated:
            system("start", web)
            if bot_unit.exists():
                system("start", bot)
        else:
            print("Check service status and recovery copies before rollback:", backup, file=sys.stderr)
        raise


if __name__ == "__main__":
    release()
