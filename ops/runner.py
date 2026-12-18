"""One foreground supervisor per managed service. Signals are intentional stops."""
from contextlib import closing
import shutil
import sqlite3
import fcntl
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import threading
import time
import urllib.request

WINDOWS = {"meme": "website", "bot": "bot", "monitor": "monitor"}
SESSION = "meme"


def command(dest, name):
    env = json.loads((dest / (name + ".runtime")).read_text())
    if name == "bot":
        return [str(dest / ".venv/bin/python"), "-u", "main.py"], dest / "bot", env
    return [env.pop("NODE_BINARY"), "node_modules/next/dist/bin/next", "start",
            "-H", "127.0.0.1", "-p", env["PORT"]], dest, env


def health(dest):
    web = json.loads((dest / "meme.runtime").read_text())
    bot = json.loads((dest / "bot.runtime").read_text())
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for label, port, path in (("website", web["PORT"], "/api/health/ready"),
                              ("bot + sync", bot["IPN_WEBHOOK_PORT"], "/healthz")):
        try:
            with client.open(f"http://127.0.0.1:{port}{path}", timeout=2) as response:
                ok = json.load(response).get("status") in ("ok", "ready")
        except (OSError, ValueError, AttributeError):
            ok = False
        print(f"{label:15} {'ready' if ok else 'unavailable'}", flush=True)


def diagnostics(dest):
    free = shutil.disk_usage(dest).free
    print("Disk free:", round(free / 2**30, 1), "GiB", "LOW" if free < 2**30 else "")
    latest = max((f.stat().st_mtime for f in dest.parent.glob("snapshot-*.mlbackup")), default=0)
    print("Last encrypted export:", time.strftime("%F %T", time.localtime(latest)) if latest else "none")
    try:
        web = json.loads((dest / "meme.runtime").read_text())
        bot = json.loads((dest / "bot.runtime").read_text())
        with closing(sqlite3.connect(Path(web["DATABASE_URL"][5:]).as_uri()+"?mode=ro", uri=True, timeout=.25)) as db:
            due = db.execute("SELECT count(*) FROM TelegramChange WHERE done=0 AND availableAt<=?", (int(time.time()),)).fetchone()[0]
        with closing(sqlite3.connect(Path(bot["NOTIFY_DB_FILE"]).as_uri()+"?mode=ro", uri=True, timeout=.25)) as db:
            count, oldest, retries = db.execute("SELECT count(*),min(created_ts),sum(attempts) FROM notification_outbox "
                                                "WHERE status IN ('pending','sending')").fetchone()
            uncertain = db.execute("SELECT count(*) FROM notification_outbox WHERE status='dead' "
                                   "AND last_error LIKE 'delivery outcome unknown%'").fetchone()[0]
        age = max(0, int(time.time()-oldest)) if oldest else 0
        print(f"Sync due: {due} | Outbox: {count} | Oldest: {age}s | Retries: {retries or 0} | Review: {uncertain}",
              "CHECK" if age > 3600 or due > 100 or uncertain else "")
    except (sqlite3.Error, OSError, KeyError, ValueError):
        print("Queue metrics unavailable")


def supervise(dest, name, stopped, lock_fd):
    args, cwd, env = command(dest, name)
    delay = 2
    while not stopped.is_set():
        started = time.monotonic()
        child = subprocess.Popen(args, cwd=cwd, env=env, pass_fds=(lock_fd,))
        while child.poll() is None:
            if stopped.wait(0.3):
                # Ctrl+C also reaches the foreground child. Forward termination if still running.
                try:
                    child.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    child.terminate()
                    child.wait()
                return
        if stopped.is_set():
            return
        if time.monotonic() - started > 120:
            delay = 2
        print(f"{WINDOWS[name]} exited ({child.returncode}). Restart in {delay}s.", flush=True)
        stopped.wait(delay)
        delay = min(delay * 2, 60)


def main():
    os.umask(0o077)
    dest = Path(__file__).resolve().parents[1]
    name = sys.argv[1]
    stopped = threading.Event()
    for sig in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(sig, lambda *_: stopped.set())
    with (dest.parent / (WINDOWS[name] + ".lock")).open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        lock.seek(0)
        lock.truncate()
        lock.write(str(os.getpid()))
        lock.flush()
        if name != "monitor":
            supervise(dest, name, stopped, lock.fileno())
            return
        while not stopped.is_set():
            print("\033[2J\033[H", time.strftime("%F %T"), dest.name, flush=True)
            health(dest)
            diagnostics(dest)
            print("Host load (1m):", round(os.getloadavg()[0], 2))
            for service in ("website", "bot"):
                try:
                    pid = int((dest.parent / (service + ".lock")).read_text())
                    usage = subprocess.run(["ps", "--ppid", str(pid), "-o", "pcpu=,rss="],
                                           capture_output=True, text=True).stdout.split()
                    if len(usage) == 2:
                        print(f"{service:15} CPU {usage[0]}%  RSS {int(usage[1]) / 1024:.1f} MiB")
                except (OSError, ValueError):
                    pass
            memory = Path("/proc/meminfo").read_text().splitlines()
            print(next(line for line in memory if line.startswith("MemAvailable:")), flush=True)
            stopped.wait(10)


if __name__ == "__main__":
    main()
