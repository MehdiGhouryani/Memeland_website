"""Operations on an existing, verified MemeLand release."""
import fcntl
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

import tmux_release as app
from runner import SESSION, WINDOWS, health, diagnostics
from telegram_setup import private_write, require


def directories():
    source = json.loads((app.STATE / "source.json").read_text())
    require(source["root"] == str(app.ROOT), "Use the original checkout")
    marker = app.STATE / "pending"
    if not marker.exists():
        marker = app.STATE / "current"
    dest = Path(marker.read_text())
    require(dest.parent == app.STATE and dest.is_dir(), "Missing release")
    return dest


def selected(arg):
    require(arg in (None, "web", "bot"), "Choose web or bot")
    return ("meme",) if arg == "web" else ("bot",) if arg else app.NAMES


def halt(names):
    active = app.panes()
    for name in names:
        if name in active:
            require(app.owned(name, active[name]), "Legacy session detected. Use update to migrate.")
    for name in names:
        if name in active:
            app.stop(name, active, {name: app.verify_app(name, active[name])})
    if not app.panes():
        app.stop_monitor()


def snapshot(dest):
    paths = [Path(p) for p in json.loads((dest / "plan.json").read_text())["paths"]]
    folder = app.STATE / ("manual-" + str(time.time_ns()))
    app.backup(folder, paths)
    shutil.copy2(app.STATE / "telegram.key", folder / "telegram.key")
    print("Private backup:", folder)


def schema(dest):
    return {p.relative_to(dest): p.read_bytes() for p in (dest / "prisma/migrations").glob("*/migration.sql")}


def rollback(dest):
    previous = Path((app.STATE / "previous").read_text())
    require(previous != dest and previous.parent == app.STATE and (previous / "ops/runner.py").is_file()
            and (previous / "migrated").is_file(), "No compatible managed predecessor")
    require(schema(previous) == schema(dest) and schema(dest), "Migration history differs. Manual review required.")
    for name in app.NAMES:
        file = name + ".runtime"
        require((previous / file).read_bytes() == (dest / file).read_bytes(),
                "Runtime settings changed. Review access and storage before rollback.")
    require((dest / "migrated").exists(), "Resolve incomplete migration before rollback")
    halt(app.NAMES)
    snapshot(dest)
    private_write(app.STATE / "pending", str(previous))
    app.activate(previous)
    private_write(app.STATE / "previous", str(dest))


def boot(arg):
    require(arg in ("on", "off"), "Choose autostart on or off")
    folder = Path.home() / ".config/systemd/user"
    unit = folder / "memeland-tmux.service"
    if arg == "on":
        require((app.STATE / "current").exists() and not (app.STATE / "pending").exists(), "Complete setup first")
        require(all(c.isalnum() or c in "/._-" for c in str(app.ROOT)), "Use a simple checkout path")
        folder.mkdir(parents=True, exist_ok=True)
        require(not unit.exists() or unit.read_text().startswith("# MemeLand managed\n"), "Unmanaged unit exists")
        private_write(unit, f"""# MemeLand managed
[Unit]
Description=MemeLand tmux startup
After=network.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory={app.ROOT}
ExecStart={app.ROOT}/memeland.sh resume
TimeoutStartSec=600

[Install]
WantedBy=default.target
""")
        subprocess.run(["systemctl", "--user", "daemon-reload"], check=True)
    subprocess.run(["systemctl", "--user", "enable" if arg == "on" else "disable", unit.name], check=True)
    if arg == "on":
        print("For startup before login ensure loginctl shows Linger=yes for your user.")


def report(action, names):
    active = app.panes(True)
    for name, record in active.items():
        if action == "logs":
            if name in names and app.owned(name, record):
                print("----", WINDOWS[name], "----", flush=True)
                subprocess.run(["tmux", "capture-pane", "-p", "-t", record[0], "-S", "-80"], check=True)
            continue
        print(WINDOWS[name], record[0], "managed" if app.owned(name, record) else "legacy", flush=True)
        ids = ",".join(map(str, app.processes(record[1])))
        subprocess.run(["ps", "-p", ids, "-o", "pid,comm,pcpu,rss"], check=False)
    if action == "status":
        for name in WINDOWS.keys() - active.keys():
            print(WINDOWS[name], "stopped")
        if (app.STATE / "source.json").exists():
            dest = directories()
            print(dest.name, "pending" if (app.STATE / "pending").exists() else "current")
            health(dest)
            diagnostics(dest)


def main(action, arg=None):
    os.umask(0o077)
    if action == "autostart":
        return boot(arg)
    names = selected(arg)
    if action in ("logs", "status"):
        return report(action, names)
    require(not os.getenv("TMUX"), "Use a separate SSH shell outside tmux")
    require((app.STATE / "source.json").exists(), "Use ./memeland.sh start for initial deployment")
    with (app.STATE / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        dest = directories()
        if action == "rollback":
            return rollback(dest)
        if action == "stop":
            return halt(names)
        require(not (app.STATE / "pending").exists(), "Use ./memeland.sh resume")
        if action == "export":
            import recovery
            return recovery.export(dest)
        if action == "backup":
            return snapshot(dest)
        require(action == "restart", "Unknown operation")
        halt(names)
        if not arg:
            return app.activate(dest)
        name = names[0]
        app.start(dest, name)
        app.check_service(dest, name)
        if "monitor" not in app.panes(True):
            app.start(dest, "monitor")


if __name__ == "__main__":
    try:
        require(len(sys.argv) in (2, 3), "Unexpected arguments")
        main(*sys.argv[1:])
    except (ValueError, RuntimeError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"Operation stopped: {error}")
