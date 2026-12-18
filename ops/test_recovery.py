import json
import os
from pathlib import Path
import subprocess
import sqlite3
import tempfile
import unittest
import sys
import time
from unittest.mock import patch
import recovery


class Recovery(unittest.TestCase):
    def test_ssh_watcher_can_disconnect(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            # Simulate the installer while using the actual detachable wrapper.
            code = "import time,pathlib; print('start',flush=True); time.sleep(.5); pathlib.Path('done').touch()"
            watcher = subprocess.Popen([sys.executable, "-c",
                "from update_job import follow; from pathlib import Path; import sys; "
                "sys.exit(follow(Path('state'), [sys.executable, '-c', sys.argv[1]]))", code],
                cwd=root, env={**os.environ, "PYTHONPATH": str(Path(__file__).resolve().parent)},
                stdout=subprocess.DEVNULL)
            try:
                for _ in range(100):
                    log = root / "state/update.log"
                    if log.exists() and "start" in log.read_text():
                        break
                    time.sleep(.02)
                else:
                    self.fail("Background command did not start")
            finally:
                watcher.terminate()
                watcher.wait()
            for _ in range(100):
                if (root / "done").exists():
                    return
                time.sleep(.02)
            self.fail("Detached installer stopped")

    def test_encrypted_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            dest = root / "release"
            dest.mkdir()
            paths = []
            for i in range(4):
                path = root / f"live-{i}.db"
                db = sqlite3.connect(path)
                db.execute("CREATE TABLE fixture(id)")
                db.close()
                paths.append(str(path))
            (dest / "plan.json").write_text(json.dumps({"paths": paths}))
            (dest / "bot.runtime").write_text(json.dumps({"UPLOAD_STORAGE_DIR": str(root / "uploads")}))
            (dest / "meme.runtime").write_text("private-marker")
            (root / "source.json").write_text("{}")
            (root / "telegram.key").write_bytes(b"x" * 32)
            with patch.object(recovery.app, "STATE", root):
                archive = recovery.export(dest)
                self.assertNotIn(b"private-marker", archive.read_bytes())
                self.assertEqual((root / "recovery.key").stat().st_mode & 0o777, 0o600)
                self.assertFalse(list(root.rglob("*.tar.gz")))
                damaged = bytearray(archive.read_bytes())
                damaged[-1] ^= 1
                archive.write_bytes(damaged)
                with self.assertRaises(subprocess.CalledProcessError):
                    recovery.crypt(archive, root / "bad", root / "recovery.key", decrypt=True)
                self.assertFalse((root / "bad").exists())


if __name__ == "__main__":
    unittest.main()
