"""Export and test an offline encrypted snapshot without writing to live stores."""
from contextlib import closing
import json
from pathlib import Path
import secrets
import shutil
import sqlite3
import subprocess
import tarfile
import tempfile
import time

from telegram_setup import private_write, require
import tmux_release as app


def crypt(source, target, key, decrypt=False):
    subprocess.run(["node", str(Path(__file__).with_name("archive.mjs")),
                    "decrypt" if decrypt else "encrypt", source, target, key], check=True)


def verify(archive, key, work):
    restored = work / "verify.tar.gz"
    crypt(archive, restored, key, decrypt=True)
    with tarfile.open(restored, "r:gz") as bundle:
        for name in ("telegram.key", "bot.runtime", "meme.runtime", "source.json", "paths.json"):
            require(bundle.getmember(name).isfile() and bundle.getmember(name).size > 0, "Missing " + name)
        for i in range(4):
            path = work / f"restore-{i}.db"
            name = f"{i}.db"
            require(bundle.getmember(name).isfile(), "Missing SQLite snapshot")
            with bundle.extractfile(name) as src, path.open("xb") as dst:
                shutil.copyfileobj(src, dst)
            with closing(sqlite3.connect(path.as_uri()+"?mode=ro", uri=True)) as db:
                require(db.execute("PRAGMA integrity_check").fetchall() == [("ok",)], "Corrupt snapshot")
                require(db.execute("SELECT 1 FROM sqlite_master WHERE type='table'").fetchone(), "Empty snapshot")


def export(dest):
    key = app.STATE / "recovery.key"
    if not key.exists():
        require(not any(app.STATE.glob("snapshot-*.mlbackup")), "Restore recovery.key before another export")
        private_write(key, secrets.token_hex(32))
    require(not key.is_symlink() and not key.stat().st_mode & 0o077 and len(key.read_bytes()) == 64,
            "Protect recovery.key with mode 600")
    paths = [Path(x) for x in json.loads((dest / "plan.json").read_text())["paths"]]
    uploads = Path(json.loads((dest / "bot.runtime").read_text())["UPLOAD_STORAGE_DIR"])
    require(uploads.is_absolute() and not uploads.is_symlink() and uploads.resolve() != Path("/")
            and not app.STATE.is_relative_to(uploads.resolve()), "Unsafe uploads directory")
    final = app.STATE / f"snapshot-{time.time_ns()}.tar.gz.mlbackup"
    with tempfile.TemporaryDirectory(dir=app.STATE) as tmp:
        work = Path(tmp)
        folder = work / "copy"
        app.backup(folder, paths)
        archive = work / "snapshot.tar.gz"
        with tarfile.open(archive, "w:gz", dereference=True) as tar:
            for path in folder.iterdir():
                tar.add(path, path.name)
            for path in (app.STATE / "telegram.key", app.STATE / "source.json",
                         dest / "meme.runtime", dest / "bot.runtime", dest / "plan.json", dest / "release.json"):
                if path.exists():
                    tar.add(path, path.name)
            for path in uploads.rglob("*"):
                if not path.is_symlink() and path.is_file() and path.resolve().is_relative_to(uploads.resolve()):
                    tar.add(path, str(Path("uploads") / path.relative_to(uploads)))
        encrypted = work / "snapshot.mlbackup"
        crypt(archive, encrypted, key)
        verify(encrypted, key, work)
        encrypted.rename(final)
    print("Verified encrypted backup:", final)
    print("Keep this key separately, outside the server:", key)
    return final
