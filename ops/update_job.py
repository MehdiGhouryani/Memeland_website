"""Follow the update from SSH without tying the installer to the terminal."""
import fcntl
import os
from pathlib import Path
import subprocess
import sys
import time


def follow(root, command):
    os.umask(0o077)
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    if root.is_symlink() or root.stat().st_uid != os.getuid() or root.stat().st_mode & 0o077:
        raise SystemExit("Private update directory required")
    log = root / "update.log"
    with (root / "update.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit(f"An update is running. Follow it with tail -f {log}")
        print(f"Update log: {log}", flush=True)
        with log.open("w") as output:
            child = subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=output, stderr=output,
                                     pass_fds=(lock.fileno(),), start_new_session=True,
                                     env=dict(os.environ, PYTHONUNBUFFERED="1", GIT_TERMINAL_PROMPT="0"))
        try:
            with log.open("rb") as stream:
                while child.poll() is None:
                    sys.stdout.buffer.write(stream.read())
                    sys.stdout.buffer.flush()
                    time.sleep(.3)
                sys.stdout.buffer.write(stream.read())
        except KeyboardInterrupt:
            print("Detached. Update continues in the background.")
            return 130
        return child.returncode


if __name__ == "__main__":
    if os.getenv("TMUX"):
        sys.exit("Run from an SSH shell outside tmux")
    sys.exit(follow(Path.home() / ".local/share/memeland-tmux", ["./update.sh", "--tmux"]))
