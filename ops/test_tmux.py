"""Offline release checks with real Linux process trees, sockets and SQLite."""
import json
from pathlib import Path
import socket
import sqlite3
import subprocess
import sys
import tempfile
import threading
from contextlib import closing
import unittest
from unittest.mock import patch

import tmux_release as app


class TmuxRelease(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.bot = self.root / "prior-checkout"
        self.bot.mkdir()
        self.state = self.root / "state"
        self.state.mkdir()
        swap = patch.multiple(app, ROOT=self.root, STATE=self.state)
        swap.start()
        self.addCleanup(swap.stop)
        ports = []
        for _ in range(2):
            listener = socket.socket()
            self.addCleanup(listener.close)
            listener.bind(("127.0.0.1", 0))
            listener.listen()
            ports.append(listener.getsockname()[1])
        (self.root / ".env").write_text(f"APP_URL=https://test.example\nDATABASE_URL=file:./web.db\nPORT={ports[0]}\n")
        (self.bot / ".env").write_text(f"BOT_TOKEN=123:test\nADMIN_IDS=123\nIPN_WEBHOOK_PORT={ports[1]}\n")
        for path in [self.root / "web.db", *(self.bot / n for n in ("site.db", "notify.db", "signals.db"))]:
            with sqlite3.connect(path) as db:
                db.execute("CREATE TABLE fixture(id)")
        (self.bot / "main.py").write_text("import time; time.sleep(20)")
        self.active = {}
        for name, cmd, binary, folder in [
            ("meme", ["next-server", "20"], "/bin/sleep", self.root),
            ("bot", [sys.executable, "main.py"], sys.executable, self.bot),
        ]:
            proc = subprocess.Popen(cmd, executable=binary, cwd=folder)
            self.addCleanup(proc.wait)
            self.addCleanup(proc.terminate)
            self.active[name] = ("%1", proc.pid, folder)

    def test_vps_legacy_layout(self):
        rows = (f"BME|%5|513116|sudo|/opt/bme_bot|sudo\n"
                f"bot|%1|{self.active['bot'][1]}|.venv/bin/python|{self.root}|python\n"
                f"memeland|%2|{self.active['meme'][1]}|npm|{self.root}|npm")
        with patch.object(app, "running_server", return_value=True), patch.object(app, "output", return_value=rows):
            detected = app.panes()
            self.assertEqual(set(detected), {"bot", "meme"})
            self.assertEqual(detected["meme"][0], "%2")
            self.assertEqual(detected["bot"][0], "%1")
        for name in app.NAMES:
            self.assertTrue(app.verify_app(name, detected[name]))
        idle = f"memeland|%2|{self.active['meme'][1]}|bash\nBME|%5|513116|sudo"
        with patch.object(app, "running_server", return_value=True), patch.object(app, "output", return_value=idle) as out:
            app.reuse_website_session(detected["meme"])
            out.assert_called_with("tmux", "rename-session", "-t", "=memeland", "meme")

    def test_external_bot_and_backup(self):
        _, _, home, _, paths, _ = app.inputs(self.active)
        self.assertEqual(home, self.bot)
        self.assertEqual(paths[2], self.bot / "site.db")
        backup = self.root / "backup"
        app.backup(backup, paths)
        self.assertEqual(json.loads((backup / "paths.json").read_text())[2], str(paths[2]))
        with sqlite3.connect(backup / "2.db") as db:
            self.assertEqual(db.execute("SELECT COUNT(*) FROM fixture").fetchone()[0], 0)

    def test_copy_releases_handles_even_on_failed_check(self):
        connect = sqlite3.connect
        opened = []

        def track(*args, **kwargs):
            db = connect(*args, **kwargs)
            opened.append(db)
            return db

        with patch.object(app.sqlite3, "connect", side_effect=track):
            app.copy_database(self.root / "web.db", self.root / "trial.db")
            with patch.object(app, "require", side_effect=ValueError("bad copy")):
                with self.assertRaisesRegex(ValueError, "bad copy"):
                    app.copy_database(self.root / "web.db", self.root / "failed.db")
        self.assertEqual(len(opened), 4)
        for db in opened:
            with self.assertRaises(sqlite3.ProgrammingError):
                db.execute("SELECT 1")

    def test_writer_lock_wait_and_incomplete_history(self):
        path = self.root / "web.db"
        for mode in ("DELETE", "WAL"):
            with closing(sqlite3.connect(path, check_same_thread=False)) as db:
                db.execute("PRAGMA journal_mode=" + mode)
                db.execute("BEGIN IMMEDIATE")
                with self.assertRaisesRegex(RuntimeError, "writer busy"):
                    app.wait_for_writer(path, timeout=.02)
                timer = threading.Timer(.08, db.rollback)
                timer.start()
                app.wait_for_writer(path, timeout=2)
                timer.join()
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("CREATE TABLE _prisma_migrations(finished_at, rolled_back_at)")
            db.execute("INSERT INTO _prisma_migrations VALUES(NULL,NULL)")
        with self.assertRaisesRegex(ValueError, "Unfinished"):
            app.wait_for_writer(path)

    def test_retry_initialization_only(self):
        env = {"DATABASE_URL": "file:" + str(self.root / "web.db"), "MINI_ADMIN_MAP": "{}"}
        busy = subprocess.CompletedProcess([], 1, "database is locked sql_migration_persistence::initialize")
        failed = subprocess.CompletedProcess([], 1, "database is locked applying migration")
        ok = subprocess.CompletedProcess([], 0, "ok")
        with patch.object(subprocess, "run", side_effect=[busy, ok, ok, failed]) as run, \
                patch.object(app.time, "sleep"), patch.object(app, "provision") as provision:
            app.migrate(self.root, env, [])
            provision.assert_called_once()
            with self.assertRaises(subprocess.CalledProcessError):
                app.migrate(self.root, env, [])
            self.assertEqual(run.call_count, 4)

    def test_skip_only_unchanged_runtime(self):
        (self.root / ".next").mkdir()
        (self.root / ".next/BUILD_ID").touch()
        data = {"commit": "abc", "settings": "original"}
        (self.root / "release.json").write_text(json.dumps(data))
        with patch.object(app, "output", return_value="docs/README.md") as diff:
            self.assertTrue(app.unchanged(self.root, data))
            self.assertFalse(app.unchanged(self.root, dict(data, settings="changed")))
            diff.return_value = "bot/public-contact.json"
            self.assertFalse(app.unchanged(self.root, data))

    def test_missing_storage(self):
        (self.bot / "notify.db").unlink()
        with self.assertRaisesRegex(ValueError, "Missing existing SQLite"):
            app.inputs(self.active)

    def test_wrong_pane(self):
        with patch.object(app, "running_server", return_value=True), patch.object(app, "output", return_value="bot|%2|12|vim|/home"):
            with self.assertRaisesRegex(ValueError, "Unexpected foreground"):
                app.panes()

    def test_no_double_start(self):
        with patch.object(app, "running_server", return_value=True), patch.object(app, "output", return_value="meme\nbot"), \
                patch.object(app, "panes", return_value=self.active), patch.object(subprocess, "run") as run:
            with self.assertRaisesRegex(ValueError, "Already running"):
                app.start(self.root, "bot")
            run.assert_not_called()

    def test_partial_stop_resumes_before_migration(self):
        dest = self.state / "release"
        dest.mkdir()
        (self.state / "telegram.key").write_text("fixture")
        paths = app.inputs(self.active)[4]
        plan = dict(active=self.active, paths=paths, backup=self.state / "backup", pids={"bot": [], "meme": []})
        (dest / "plan.json").write_text(json.dumps(plan, default=str))
        remaining = {"meme": self.active["meme"]}
        def stop(name, active, pids):
            remaining.pop(name)
        with patch.object(app, "panes", side_effect=lambda *_: dict(remaining)), patch.object(app, "stop", side_effect=stop) as stopped, \
                patch.object(app, "reuse_website_session"), patch.object(app, "reserve_windows"), patch.object(app, "complete_migration") as migrate, patch.object(app, "activate"):
            app.switch(dest)
            self.assertTrue((self.state / "backup/0.db").exists())
            self.assertTrue((dest / "backed-up").exists())
            self.assertEqual(stopped.call_count, 1)
            migrate.assert_called_once_with(dest)
            app.switch(dest)
            self.assertEqual(stopped.call_count, 1)

    def test_only_retire_exact_idle_legacy_bot(self):
        (self.root / "plan.json").write_text(json.dumps({"active": {"bot": ["%1", 99, "/bot"]}}))
        for rows, should_close in [("bot|%1|99|bash", True), ("bot|%1|101|bash", False),
                                   ("bot|%1|99|bash\nbot|%2|12|vim", False)]:
            (self.root / "legacy-checked").unlink(missing_ok=True)
            with patch.object(app, "output", return_value=rows) as out, patch.object(app, "processes", return_value=[99]):
                app.retire_bot_shell(self.root)
                self.assertEqual(any(c.args[1] == "kill-pane" for c in out.call_args_list), should_close)

    def test_keep_existing_website_shell(self):
        with patch.object(app, "running_server", return_value=True), patch.object(app, "output", return_value="meme|@1|0|bash") as out:
            app.reserve_windows()
            out.assert_any_call("tmux", "move-window", "-s", "@1", "-t", "meme:3")

    def test_interrupted_migration(self):
        (self.root / "meme.runtime").write_text("{}")
        (self.root / "owners.json").write_text("[]")
        with patch.object(app, "panes", return_value={}), patch.object(app, "migrate") as migrate:
            migrate.side_effect = [RuntimeError(), None]
            with self.assertRaises(RuntimeError):
                app.complete_migration(self.root)
            app.complete_migration(self.root)
            app.complete_migration(self.root)
            self.assertEqual(migrate.call_count, 2)


if __name__ == "__main__":
    unittest.main()
