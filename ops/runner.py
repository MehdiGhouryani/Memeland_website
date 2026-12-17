"""One foreground supervisor per managed service. Signals are intentional stops."""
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
SESSION = "memeland"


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
