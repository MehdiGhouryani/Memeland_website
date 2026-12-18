"""Checked updates for a single Linux tmux server. No service manager or sudo."""
from contextlib import closing
import fcntl
import hashlib
import json
import os
from pathlib import Path
import shlex
import signal
import shutil
import socket
import sqlite3
import subprocess
import sys
import time

from runner import SESSION, WINDOWS
from release import ready
from telegram_setup import private_write, provision, read_env, require, settings

ROOT = Path.cwd()
STATE = Path.home() / ".local/share/memeland-tmux"
NAMES = ("bot", "meme")
FILES = {"DB_FILE": "signals.db", "SITE_DB_FILE": "site.db", "NOTIFY_DB_FILE": "notify.db",
         "PERSISTENCE_FILE": "bot_state.pkl", "UPLOAD_STORAGE_DIR": "uploads"}


def output(*args, **kw):
    return subprocess.check_output(args, text=True, **kw).strip()


def owned(name, record):
    _, pid, folder = record
    dest = folder.parent if name == "bot" else folder
    if dest.parent != STATE or not dest.name.startswith("release-"):
        return False
    try:
        args = Path(f"/proc/{pid}/cmdline").read_bytes().split(b"\0")
    except FileNotFoundError:
        return False
    return args[-3:] == [os.fsencode(dest / "ops/runner.py"), name.encode(), b""]


def panes(include_monitor=False):
    if not running_server():
        return {}
    result = {}
    for line in output("tmux", "list-panes", "-a", "-F",
                       "#{session_name}|#{pane_id}|#{pane_pid}|#{pane_current_command}|#{pane_current_path}|#{window_name}").splitlines():
        name, pane, pid, command, folder = line.split("|", 4)
        folder, _, window = folder.rpartition("|") if "|" in folder else (folder, "", "")
        key = next((k for k, title in WINDOWS.items() if title == window), None)
        record = (pane, int(pid), Path(folder))
        if name in (SESSION, "memeland") and key and owned(key, record):
            name = key
            if name == "monitor" and not include_monitor:
                continue
            require(name not in result, "Duplicate app: " + name)
            result[name] = record
            continue
        # Legacy deployments used "memeland"; tmux also resolves "meme" as its prefix.
        if name == "memeland" and Path(folder).resolve() == ROOT:
            name = "meme"
        if name not in NAMES:
            continue
        command = Path(command).name
        if command in ("bash", "sh", "zsh", "fish", "dash"):
            continue
        require(name not in result, "Multiple active panes in " + name)
        require(command.startswith(("python", "Python")) if name == "bot" else
                command.startswith(("node", "next", "npm")), "Unexpected foreground command in " + name)
        result[name] = (pane, int(pid), Path(folder))
    return result


def processes(pid):
    children = {}
    for line in output("ps", "-eo", "pid=,ppid=").splitlines():
        child, parent = map(int, line.split())
        children.setdefault(parent, []).append(child)
    ids = [pid]
    for parent in ids:
        ids.extend(children.get(parent, ()))
    return ids


def verify_app(name, record):
    _, pid, folder = record
    matches = [pid] if owned(name, record) else []
    for child in processes(pid):
        try:
            args = Path(f"/proc/{child}/cmdline").read_bytes().decode(errors="replace").split("\0")
        except FileNotFoundError:
            continue
        if name == "bot":
            if Path(args[0]).name.startswith("python") and any(Path(a).name == "main.py" for a in args[1:]):
                matches.append(child)
        elif args[0].startswith("next-server") or any(a.endswith("/next") for a in args[:3]):
            matches.append(child)
    require(matches, "Cannot identify active " + name + " process")
    return matches


def locate(folder, raw):
    return (folder / Path(raw).expanduser()).resolve()


def inputs(active):
    require(set(active) == set(NAMES), "Expected live bot and meme sessions. Run tmux ls as the owning user.")
    pids = {name: verify_app(name, active[name]) for name in NAMES}
    managed = STATE / "source.json"
    if managed.exists():
        require((STATE / "telegram.key").is_file(), "Restore telegram.key from the private backup before updating")
        marker = STATE / "current"
        if marker.exists():
            previous = Path(marker.read_text())
            require(active["meme"][2] == previous and active["bot"][2] == previous / "bot",
                    "Unexpected application directories. Check tmux sessions.")
        saved = json.loads(managed.read_text())
        require(saved["root"] == str(ROOT), "Different checkout already uses this deployment directory")
        bot_home = Path(saved["bot"])
    else:
        require(active["meme"][2].resolve() == ROOT, "Run this from the website checkout used by meme")
        folder = active["bot"][2]
        bot_home = folder if (folder / "main.py").is_file() else folder / "bot"
        require((bot_home / "main.py").is_file(), "Cannot locate bot main.py")
    web = {}
    for name in (".env", ".env.production", ".env.local", ".env.production.local"):
        web.update(read_env(ROOT / name))
    bot = read_env(bot_home / ".env")
    require(bot.get("BOT_TOKEN") and bot.get("ADMIN_IDS"), "Missing BOT_TOKEN or ADMIN_IDS in bot .env")
    require(web.get("APP_URL") and web.get("DATABASE_URL", "").startswith("file:"), "Missing website .env settings")
    raw = web["DATABASE_URL"][5:]
    require("?" not in raw and "$" not in raw, "Use a literal SQLite path")
    web_db = locate(ROOT, raw)
    web["DATABASE_URL"] = "file:" + str(web_db)
    for key, default in FILES.items():
        raw = bot.get(key) or default
        path = locate(bot_home, raw)
        if not managed.exists():
            other = locate(active["bot"][2], raw)
            if other != path and other.exists():
                require(not path.exists(), "Ambiguous bot storage for " + key)
                path = other
        elif not Path(raw).is_absolute():
            path = locate(Path(saved["cwd"]), raw) if saved["relative"][key] == "cwd" else path
        bot[key] = str(path)
    paths = [web_db] + [Path(bot[k]) for k in FILES if k != "UPLOAD_STORAGE_DIR"]
    require(len(set(paths)) == len(paths), "Database paths overlap")
    for path in paths[:4]:
        require(path.is_file() and path.stat().st_size > 0, "Missing existing SQLite database: " + str(path))
    for name, ids in pids.items():
        expected = paths[:1] if name == "meme" else paths[1:4]
        for pid in ids:
            for fd in Path(f"/proc/{pid}/fd").iterdir():
                try:
                    file = fd.resolve(strict=True)
                except (FileNotFoundError, RuntimeError):
                    continue
                if file.suffix in (".db", ".sqlite", ".sqlite3"):
                    require(file in expected, "Running database differs from configuration for " + name)
    port = int(web.get("PORT") or bot.get("MINI_WEBSITE_PORT") or "3000")
    bridge = int(bot.get("IPN_WEBHOOK_PORT") or web.get("MINI_BRIDGE_PORT") or "8443")
    for number in (port, bridge):
        require(0 < number <= 65535, "Invalid port")
        with socket.create_connection(("127.0.0.1", number), timeout=2):
            pass
    require(shutil.which("node") and shutil.which("npm"), "Load Node and npm in this SSH shell")
    require(sys.version_info >= (3, 10), "Python 3.10+ required")
    print("Node", output("node", "--version"), "Python", sys.version.split()[0])
    print("Verified tmux apps, website port", port, "bot port", bridge, flush=True)
    for path in paths:
        print("Storage:", path)
    return web, bot, bot_home, port, paths, pids


def stop(name, active, pids):
    managed = owned(name, active[name])
    require(panes(True).get(name) == active[name] and (managed or verify_app(name, active[name]) == pids[name]),
            "Process changed since preflight: " + name)
    if managed:
        os.kill(active[name][1], signal.SIGTERM)
    else:
        subprocess.run(["tmux", "send-keys", "-t", active[name][0], "C-c"], check=True)
    for _ in range(120):
        time.sleep(0.5)
        try:
            if name not in panes(True) and not any(Path(f"/proc/{pid}").exists() for pid in pids[name]):
                return
        except (ValueError, subprocess.CalledProcessError):
            # A dying pane can still appear in tmux after /proc has been removed.
            continue
    raise RuntimeError("Graceful stop failed for " + name + ". No forced termination.")


def copy_database(path, target):
    # Connection.__exit__ ends a transaction but leaves the file open.
    # Release both handles before Prisma or the next update step takes over.
    with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as src, \
            closing(sqlite3.connect(target)) as dst:
        src.backup(dst)
        require(dst.execute("PRAGMA quick_check").fetchall() == [("ok",)], "Invalid recovery copy")


def backup(folder, paths):
    folder.mkdir()
    for i, path in enumerate(paths):
        if i == 4:
            if path.exists():
                shutil.copy2(path, folder / "bot_state.pkl")
            continue
        copy_database(path, folder / f"{i}.db")
    private_write(folder / "paths.json", json.dumps(list(map(str, paths))))


def reuse_website_session(record):
    if not running_server():
        return
    rows = [line.split("|") for line in output("tmux", "list-panes", "-a", "-F",
            "#{session_name}|#{pane_id}|#{pane_pid}|#{pane_current_command}").splitlines()]
    old = [row for row in rows if row[0] == "memeland"]
    if (len(old) == 1 and old[0][1:3] == [record[0], str(record[1])]
            and old[0][3] in ("bash", "sh", "dash", "fish", "zsh")
            and not any(row[0] == SESSION for row in rows)):
        output("tmux", "rename-session", "-t", "=memeland", SESSION)


def reserve_windows():
    # Keep the original website shell available without occupying managed slots.
    if not running_server():
        return
    rows = output("tmux", "list-panes", "-a", "-F",
                  "#{session_name}|#{window_id}|#{window_index}|#{pane_current_command}").splitlines()
    windows = [row.split("|") for row in rows if row.startswith(SESSION + "|")]
    if not windows:
        return
    output("tmux", "set-option", "-t", "=" + SESSION, "renumber-windows", "off")
    free = max(3, max(int(row[2]) for row in windows) + 1)
    moved = set()
    for _, window, index, command in windows:
        if int(index) < 3 and window not in moved:
            require(command in ("bash", "sh", "zsh", "fish", "dash"), "Occupied website window")
            output("tmux", "move-window", "-s", window, "-t", f"{SESSION}:{free}")
            moved.add(window)
            free += 1


def retire_bot_shell(dest):
    plan = dest / "plan.json"
    if not plan.exists() or (dest / "legacy-checked").exists():
        return
    original, pid, _ = json.loads(plan.read_text())["active"]["bot"]
    rows = output("tmux", "list-panes", "-a", "-F",
                  "#{session_name}|#{pane_id}|#{pane_pid}|#{pane_current_command}").splitlines()
    old = [row.split("|") for row in rows if row.startswith("bot|")]
    if len(old) == 1 and old[0][1:3] == [original, str(pid)] and old[0][3] in ("bash", "sh", "dash", "fish", "zsh") and len(processes(int(old[0][2]))) == 1:
        output("tmux", "kill-pane", "-t", original)
    elif old:
        print("Kept bot session: other work or an unrecognized pane is present.")
    output("tmux", "select-window", "-t", SESSION + ":0")
    private_write(dest / "legacy-checked", "ok")


def start(dest, name):
    require(name not in panes(True), "Already running: " + name)
    sessions = output("tmux", "list-sessions", "-F", "#{session_name}").splitlines() if running_server() else []
    directory = dest / "bot" if name == "bot" else dest
    command = "exec " + shlex.join([sys.executable, "-B", str(dest / "ops/runner.py"), name])
    index = list(WINDOWS).index(name)
    if SESSION in sessions:
        args = ["new-window", "-d", "-t", f"{SESSION}:{index}"]
    else:
        args = ["new-session", "-d", "-s", SESSION]
    result = output("tmux", *args, "-P", "-F", "#{window_id} #{window_index}",
                    "-n", WINDOWS[name], "-c", str(directory), command)
    window, number = result.split()
    if SESSION not in sessions:
        output("tmux", "set-option", "-t", SESSION, "renumber-windows", "off")
        if int(number) != index:
            output("tmux", "move-window", "-s", window, "-t", f"{SESSION}:{index}")
    output("tmux", "set-window-option", "-t", window, "automatic-rename", "off")
    output("tmux", "set-window-option", "-t", window, "remain-on-exit", "off")
    for _ in range(50):
        try:
            record = panes(True).get(name)
            lock = STATE / (WINDOWS[name] + ".lock")
            if record and lock.read_text() == str(record[1]):
                return
        except (ValueError, FileNotFoundError):
            pass
        time.sleep(0.1)
    raise RuntimeError("Managed window failed to start: " + name)


def stop_monitor():
    active = panes(True)
    if "monitor" in active:
        stop("monitor", active, {"monitor": verify_app("monitor", active["monitor"])})


def running_server():
    return subprocess.run(["tmux", "list-sessions"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0


def complete_migration(dest):
    if (dest / "migrated").exists():
        return
    require(not panes(), "Cannot resume migration while services are running")
    web = json.loads((dest / "meme.runtime").read_text())
    migrate(dest, web, json.loads((dest / "owners.json").read_text()))
    private_write(dest / "migrated", "ok")


def check_service(dest, name):
    web = json.loads((dest / "meme.runtime").read_text())
    bot = json.loads((dest / "bot.runtime").read_text())
    if name == "meme":
        base = "http://127.0.0.1:" + web["PORT"]
        ready(base + "/api/health/ready")
        ready(base + "/api/internal/v1/sync", bot["TELEGRAM_SYNC_KEY"])
    else:
        ready("http://127.0.0.1:" + bot["IPN_WEBHOOK_PORT"] + "/healthz")


def activate(dest):
    require((dest / "ops/runner.py").is_file(), "Prior split release. Run ./memeland.sh update")
    for name in ("meme", "bot"):
        if not running_server() or name not in panes():
            start(dest, name)
        else:
            record = panes()[name]
            require(owned(name, record) and record[2] == (dest / "bot" if name == "bot" else dest),
                    "Different version running: " + name)
        check_service(dest, name)
    monitor = panes(True).get("monitor")
    if monitor and monitor[2] != dest:
        stop_monitor()
    if not monitor or monitor[2] != dest:
        start(dest, "monitor")
    retire_bot_shell(dest)
    private_write(STATE / "current", str(dest))
    (STATE / "pending").unlink(missing_ok=True)
    print("Both services and authenticated synchronization are ready.")


def wait_for_writer(path, timeout=12):
    """Let SQLite wait on a real lock. Never rerun partially applied SQL."""
    with closing(sqlite3.connect(path.as_uri() + "?mode=rw", uri=True, timeout=timeout)) as db:
        try:
            db.execute("BEGIN EXCLUSIVE")
            if db.execute("SELECT 1 FROM sqlite_master WHERE name='_prisma_migrations'").fetchone():
                require(not db.execute("SELECT 1 FROM _prisma_migrations WHERE finished_at IS NULL "
                                       "AND rolled_back_at IS NULL LIMIT 1").fetchone(),
                        "Unfinished Prisma migration. Inspect migration history before resuming.")
        except sqlite3.OperationalError as error:
            if "locked" in str(error).lower() or "busy" in str(error).lower():
                raise RuntimeError("SQLite writer busy. Release the lock, then ./memeland.sh resume") from error
            raise
        finally:
            db.rollback()


def migrate(dest, env, owners):
    path = Path(env["DATABASE_URL"][5:])
    for task in ("db:deploy", "db:check-drift"):
        for attempt in range(3):
            wait_for_writer(path)
            run = subprocess.run(["npm", "run", task], cwd=dest, env=env, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True)
            print(run.stdout, flush=True)
            if run.returncode == 0:
                break
            # Only retry initialization, never SQL execution or schema differences.
            if (attempt == 2 or task != "db:deploy" or "database is locked" not in run.stdout.lower()
                    or "sql_migration_persistence::initialize" not in run.stdout):
                run.check_returncode()
            print("SQLite initialization busy. Rechecking migration history...", flush=True)
            time.sleep(2 ** attempt)
    with closing(sqlite3.connect(path.as_uri() + "?mode=rw", uri=True)) as db:
        provision(db, json.loads(env["MINI_ADMIN_MAP"]), owners)


def release_inputs(home, revision):
    digest = hashlib.sha256()
    for path in (ROOT / ".env", ROOT / ".env.production", ROOT / ".env.local",
                 ROOT / ".env.production.local", home / ".env", STATE / "telegram.key"):
        digest.update(hashlib.sha256(path.read_bytes() if path.exists() else b"").digest())
    digest.update(str((sys.version, sys.executable, shutil.which("node"), output("node", "-v"),
                       output("npm", "-v"), os.environ.get("PATH"))).encode())
    return {"commit": output("git", "rev-parse", revision), "settings": digest.hexdigest()}


def unchanged(previous, candidate):
    file = previous / "release.json"
    if not file.is_file() or not (previous / ".next/BUILD_ID").is_file():
        return False
    old = json.loads(file.read_text())
    if old["settings"] != candidate["settings"]:
        return False
    files = output("git", "diff", "--name-only", "--no-renames", old["commit"], candidate["commit"]).splitlines()
    return all(name.startswith("docs/") or ("/" not in name and name.endswith(".md")) for name in files)


def deploy(active, web, bot, home, port, paths, pids, revision="HEAD"):
    require(not (STATE / "pending").exists(), "Interrupted activation. Use ./update.sh --resume")
    started = time.monotonic()
    metadata = release_inputs(home, revision)
    marker = STATE / "current"
    if marker.exists():
        previous = Path(marker.read_text())
        if unchanged(previous, metadata):
            for name in NAMES:
                check_service(previous, name)
            if panes(True).get("monitor"):
                print("Runtime unchanged. Website, bot and sync ready. No restart required.")
                return
    stamp = time.strftime("%Y%m%d-%H%M%S")
    dest = STATE / ("release-" + stamp)
    dest.mkdir()
    with subprocess.Popen(["git", "archive", revision], stdout=subprocess.PIPE) as archive:
        subprocess.run(["tar", "-xf", "-", "-C", dest], stdin=archive.stdout, check=True)
        require(archive.wait() == 0, "Git export failed")
    common = {k: os.environ[k] for k in ("PATH", "HOME", "USER", "LANG", "TZ") if k in os.environ}
    common["NEXT_TELEMETRY_DISABLED"] = "1"
    trial = dest / "trial.db"
    trial_url = "file:" + str(trial)
    def run(*cmd, env=common):
        before = time.monotonic()
        subprocess.run(cmd, check=True, cwd=dest, env=env)
        print(f"{' '.join(cmd[:3])} took {time.monotonic()-before:.1f}s", flush=True)
    run("npm", "ci", "--include=dev", env=dict(common, DATABASE_URL=trial_url, npm_config_prefer_offline="true", npm_config_fetch_retries="3", NODE_OPTIONS="--dns-result-order=ipv4first"))
    run("python3", "-m", "venv", ".venv")
    run(".venv/bin/python", "-m", "pip", "install", "-r", "bot/requirements.txt")
    # Use the same parsers as production for quotes, comments and variable expansion.
    actual = json.loads(output("node", "-e",
        "const r=require('@next/env').loadEnvConfig(process.argv[1],false);process.stdout.write(JSON.stringify(r.parsedEnv))",
        str(ROOT), cwd=dest, env=dict(common, NODE_ENV="production")))
    bot_env = json.loads(output(".venv/bin/python", "-c",
        "import json,sys,dotenv; print(json.dumps(dotenv.dotenv_values(sys.argv[1])))",
        str(home / ".env"), cwd=dest, env=common))
    require(locate(ROOT, actual["DATABASE_URL"][5:]) == paths[0], "Website path parsing mismatch")
    actual["DATABASE_URL"] = web["DATABASE_URL"]
    for key in FILES:
        require((bot_env.get(key) or FILES[key]) == (read_env(home / ".env").get(key) or FILES[key]),
                "Bot path parsing mismatch: " + key)
        bot_env[key] = bot[key]
    website, polling, owners, _ = settings(STATE, STATE, web=actual, bot=bot_env, web_port=port)
    web_run = {**common, **actual, **website, "NODE_ENV": "production", "PORT": str(port),
               "NODE_BINARY": shutil.which("node")}
    bot_run = {**common, **{k: v for k, v in bot_env.items() if v is not None}, **polling}
    require("BOT_TOKEN" not in web_run, "Keep BOT_TOKEN in the bot .env only")
    run(".venv/bin/python", "-c",
        "import sys; sys.path.insert(0,'bot'); from signal_bot.config import settings; settings.validate()",
        env=bot_run)
    trial_env = dict(web_run, DATABASE_URL=trial_url)
    copy_database(paths[0], trial)
    migrate(dest, trial_env, owners)
    for file in dest.glob("trial.db*"):
        file.unlink()
    # Build with an empty migrated database to avoid embedding production content.
    trial.touch(exist_ok=False)
    run("npm", "run", "db:deploy", env=trial_env)
    run("npm", "run", "build", env=trial_env)
    private_write(dest / "meme.runtime", json.dumps(web_run))
    private_write(dest / "bot.runtime", json.dumps(bot_run))
    require(panes() == active, "tmux changed during build")
    require(inputs(active) == (web, bot, home, port, paths, pids), "Configuration changed during build")
    for name in NAMES:
        require(verify_app(name, active[name]) == pids[name], "Process changed: " + name)
    recovery = STATE / ("backup-" + stamp)
    needed = sum(p.stat().st_size for p in paths if p.exists())
    require(shutil.disk_usage(STATE).free > 2 * needed + 100_000_000, "Insufficient recovery space")
    print("Ready for cutover. Backup destination:", recovery, flush=True)
    source = STATE / "source.json"
    if not source.exists():
        original = read_env(home / ".env")
        relative = {k: "cwd" if locate(home, original.get(k) or v) != Path(bot[k]) else "home"
                    for k, v in FILES.items()}
        private_write(source, json.dumps(dict(root=str(ROOT), bot=str(home), cwd=str(active["bot"][2]), relative=relative)))
    metadata = release_inputs(home, revision) if not marker.exists() else metadata
    require(metadata == release_inputs(home, revision), "Settings or source changed during preparation")
    private_write(dest / "release.json", json.dumps(metadata))
    print(f"Preparation took {time.monotonic()-started:.1f}s", flush=True)
    private_write(dest / "owners.json", json.dumps(owners))
    private_write(dest / "plan.json", json.dumps(dict(backup=recovery, paths=paths, active=active, pids=pids, revision=revision), default=str))
    if (STATE / "current").exists():
        private_write(STATE / "previous", (STATE / "current").read_text())
    private_write(STATE / "pending", str(dest))
    switch(dest)


def switch(dest):
    started = time.monotonic()
    if not (dest / "backed-up").exists():
        plan = json.loads((dest / "plan.json").read_text())
        active = {k: (v[0], v[1], Path(v[2])) for k, v in plan["active"].items()}
        for name in NAMES:
            if name in panes():
                stop(name, active, plan["pids"])
        stop_monitor()
        require(not panes(), "Old processes still running")
        for ids in plan["pids"].values():
            require(not any(Path(f"/proc/{pid}").exists() for pid in ids), "Previous process still present")
        recovery = Path(plan["backup"])
        if not recovery.exists():
            staging = recovery.with_name(recovery.name + "-" + str(time.time_ns()) + ".partial")
            backup(staging, [Path(p) for p in plan["paths"]])
            shutil.copy2(STATE / "telegram.key", staging / "telegram.key")
            staging.rename(recovery)
        private_write(dest / "backed-up", "ok")
    if not (dest / "migrated").exists():
        plan = json.loads((dest / "plan.json").read_text())
        revision = plan.get("revision", "HEAD")
        if revision != "HEAD" and output("git", "rev-parse", "HEAD") != revision:
            require(output("git", "branch", "--show-current") == "main" and not output("git", "status", "--porcelain"),
                    "Checkout changed during preparation")
            subprocess.run(["git", "merge", "--ff-only", "--no-overwrite-ignore", revision], check=True)
        reuse_website_session(plan["active"]["meme"])
        reserve_windows()
    complete_migration(dest)
    activate(dest)
    print(f"Activation took {time.monotonic()-started:.1f}s", flush=True)


def main(action):
    os.umask(0o077)
    require(not os.getenv("TMUX"), "Use a separate SSH shell outside tmux")
    require(shutil.which("tmux"), "Install tmux on the VPS")
    if action == "check":
        require(not (STATE / "pending").exists(), "Interrupted activation. Use ./update.sh --resume")
        inputs(panes())
        print("Checking isolated tmux windows with temporary local processes...", flush=True)
        subprocess.run([sys.executable, "-B", str(Path(__file__).with_name("test_session.py")),
                        "Session.test_real_private_tmux_server"], check=True, timeout=100)
        return
    STATE.mkdir(mode=0o700, parents=True, exist_ok=True)
    require(STATE.stat().st_uid == os.getuid() and not STATE.stat().st_mode & 0o077, "Private state directory required")
    with (STATE / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        if action == "resume":
            marker = STATE / "pending"
            if not marker.exists():
                marker = STATE / "current"
            require(marker.exists(), "No release available to resume")
            dest = Path(marker.read_text())
            require(json.loads((STATE / "source.json").read_text())["root"] == str(ROOT),
                    "Resume from the original checkout")
            switch(dest)
        elif action == "deploy":
            active = panes()
            deploy(active, *inputs(active), revision=sys.argv[2] if len(sys.argv) > 2 else "HEAD")


if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except (ValueError, RuntimeError, OSError, sqlite3.Error, subprocess.CalledProcessError) as error:
        sys.exit(f"Update stopped: {error}")
