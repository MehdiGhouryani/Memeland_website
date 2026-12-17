"""Supervisor and cutover tests. No production config or Telegram connection."""
import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

import session_control as ctl
import tmux_release as app


class Session(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.state = Path(tmp.name)
        self.dest = self.state / "release-test"
        for folder in ("ops", ".venv/bin", "bot", "prisma/migrations/one"):
            (self.dest / folder).mkdir(parents=True)
        shutil.copy(Path(__file__).with_name("runner.py"), self.dest / "ops")
        (self.dest / ".venv/bin/python").symlink_to(sys.executable)
        (self.dest / "bot.runtime").write_text(json.dumps({"IPN_WEBHOOK_PORT": "1"}))
        (self.dest / "meme.runtime").write_text(json.dumps({"NODE_BINARY": sys.executable, "PORT": "2"}))
        (self.dest / "prisma/migrations/one/migration.sql").write_text("SELECT 1;")
        (self.dest / "migrated").touch()
        (self.dest / "bot/main.py").write_text("""
import time
from pathlib import Path
p = Path("starts")
if not p.exists():
    p.write_text("1")
    raise SystemExit(1)
p.write_text("2")
time.sleep(60)
""")
        (self.dest / "node_modules/next/dist/bin").mkdir(parents=True)
        (self.dest / "node_modules/next/dist/bin/next").write_text("import time; time.sleep(60)")
        swap = patch.object(app, "STATE", self.state)
        swap.start()
        self.addCleanup(swap.stop)

    def test_crash_restarts_and_stop_stays_stopped(self):
        folder = self.dest / "bot"
        args = [sys.executable, "-B", str(self.dest / "ops/runner.py"), "bot"]
        with subprocess.Popen(args, cwd=folder, stdout=subprocess.DEVNULL) as proc:
            try:
                for _ in range(80):
                    if (folder / "starts").exists() and (folder / "starts").read_text() == "2":
                        break
                    time.sleep(.05)
                self.assertEqual((folder / "starts").read_text(), "2")
                record = ("%1", proc.pid, folder)
                self.assertTrue(app.owned("bot", record))
                self.assertFalse(app.owned("meme", record))
                self.assertGreater(len(app.verify_app("bot", record)), 1)
                other = subprocess.run(args, cwd=folder, stderr=subprocess.DEVNULL, timeout=4)
                self.assertNotEqual(other.returncode, 0)
            finally:
                proc.terminate()
            self.assertEqual(proc.wait(timeout=6), 0)

    def test_rollbacks_block_schema_and_privilege_changes(self):
        prior = self.state / "release-old"
        shutil.copytree(self.dest, prior, symlinks=True)
        (self.state / "previous").write_text(str(prior))
        with patch.object(ctl, "halt") as halt, patch.object(ctl, "snapshot"), patch.object(app, "activate") as activate:
            (prior / "meme.runtime").write_text("{}")
            with self.assertRaisesRegex(ValueError, "Runtime settings"):
                ctl.rollback(self.dest)
            shutil.copy(self.dest / "meme.runtime", prior)
            migration = prior / "prisma/migrations/one/migration.sql"
            migration.write_text("changed")
            with self.assertRaisesRegex(ValueError, "Migration history"):
                ctl.rollback(self.dest)
            halt.assert_not_called()
            migration.write_text("SELECT 1;")
            ctl.rollback(self.dest)
            activate.assert_called_once_with(prior)

    def test_window_layout_and_isolated_restart(self):
        running = {}
        def cleanup():
            for proc, *_ in running.values():
                proc.terminate()
            for proc, *_ in running.values():
                proc.wait(timeout=8)
        self.addCleanup(cleanup)
        def output(*args, **kwargs):
            if args[0] != "tmux":
                return subprocess.check_output(args, text=True, **kwargs).strip()
            action = args[1]
            if action.startswith("new-"):
                directory = Path(args[args.index("-c")+1])
                name = args[args.index("-n")+1]
                index = ("website", "bot", "monitor").index(name)
                if running:
                    self.assertEqual(args[args.index("-t")+1], "memeland:" + str(index))
                else:
                    self.assertEqual(args[args.index("-s")+1], "memeland")
                command = shlex.split(args[-1])
                self.assertEqual(command[0], "exec")
                proc = subprocess.Popen(command[1:], cwd=directory, stdout=subprocess.DEVNULL)
                running[name] = (proc, directory, index)
                return f"@{index} {index}"
            if action == "list-panes":
                return "\n".join(f"memeland|%{i}|{p.pid}|python|{d}|{name}"
                                 for name, (p, d, i) in running.items() if p.poll() is None)
            if action == "list-sessions":
                return "memeland"
            return ""
        def server():
            for name in list(running):
                if running[name][0].poll() is not None:
                    del running[name]
            return bool(running)
        with patch.object(app, "output", side_effect=output), patch.object(app, "running_server", side_effect=server), \
                patch.object(app, "check_service"):
            app.activate(self.dest)
            self.assertEqual(list(running), ["website", "bot", "monitor"])
            original = running["website"][0].pid
            ctl.halt(("bot",))
            app.start(self.dest, "bot")
            self.assertEqual(running["website"][0].pid, original)
            ctl.halt(app.NAMES)
            self.assertFalse(server())

    @unittest.skipUnless(shutil.which("tmux"), "requires tmux")
    def test_real_private_tmux_server(self):
        with patch.dict(os.environ, {"TMUX_TMPDIR": str(self.state)}), patch.object(app, "check_service"):
            os.environ.pop("TMUX", None)
            self.assertFalse(app.running_server())
            (self.dest / "bot/starts").write_text("1")
            try:
                app.activate(self.dest)
                self.assertEqual(set(app.panes(True)), set(app.WINDOWS))
                ctl.halt(("bot",))
                self.assertEqual(set(app.panes(True)), {"monitor", "meme"})
                app.start(self.dest, "bot")
                ctl.halt(app.NAMES)
                self.assertFalse(app.panes(True))
            finally:
                if app.running_server():
                    ctl.halt(app.NAMES)


if __name__ == "__main__":
    unittest.main()
