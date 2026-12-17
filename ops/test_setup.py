"""No network, systemd or production data required."""
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace
import release

from telegram_setup import settings, provision, encode, read_env, private_write


class Setup(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.web = self.root / "web.env"
        self.bot = self.root / "bot.env"
        self.web.write_text("DATABASE_URL=file:/srv/site.db\nAPP_URL=https://memeland.test/\n")
        self.bot.write_text("BOT_TOKEN=100:test\nADMIN_IDS=123,456\n")

    def config(self):
        return settings(self.root, self.root)

    def test_repeat(self):
        web, bot, owners, paths = self.config()
        self.assertEqual(self.config(), (web, bot, owners, paths))
        self.assertEqual(web["TELEGRAM_SYNC_KEY"], bot["TELEGRAM_SYNC_KEY"])
        self.assertNotEqual(web["TELEGRAM_SYNC_KEY"], web["MINI_BRIDGE_KEY"])
        self.assertEqual(bot["SITE_URL"], "https://memeland.test")
        self.assertEqual(len(set(owners)), 2)
        self.assertNotIn("BOT_TOKEN", web)
        out = self.root / "web.auto"
        private_write(out, encode(web))
        self.assertEqual(read_env(out), web)
        self.assertEqual(out.stat().st_mode & 0o777, 0o600)
        (self.root / "telegram.key").unlink()
        with self.assertRaises(ValueError):
            self.config()

    def test_provision_actual_migrations(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        for sql in sorted((Path(__file__).resolve().parents[1] / "prisma/migrations").glob("*/migration.sql")):
            db.executescript(sql.read_text())
        web, _, owners, _ = self.config()
        mapping = json.loads(web["MINI_ADMIN_MAP"])
        provision(db, mapping, owners)
        db.execute("UPDATE AdminUser SET isActive=0, role='EDITOR' WHERE id=?", (owners[0],))
        provision(db, mapping, owners)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM AdminUser").fetchone()[0], 2)
        self.assertEqual(db.execute("SELECT isActive, role FROM AdminUser WHERE id=?", (owners[0],)).fetchone(),
                         (0, "EDITOR"))
        self.bot.write_text("BOT_TOKEN=100:test\nADMIN_IDS=456\n")
        self.assertEqual(json.loads(self.config()[0]["MINI_ADMIN_MAP"]), {"456": owners[1]})

    def test_existing(self):
        self.web.write_text(self.web.read_text() + 'MINI_ADMIN_MAP={"123":"existing"}\nMINI_BRIDGE_KEY='+"x"*32)
        web, bot, owners, _ = self.config()
        self.assertEqual(len(owners), 1)
        self.assertEqual(json.loads(web["MINI_ADMIN_MAP"])["123"], "existing")
        self.assertEqual(bot["MINI_BRIDGE_KEY"], "x"*32)
        self.bot.write_text(self.bot.read_text()+"MINI_BRIDGE_KEY="+"y"*32)
        with self.assertRaises(ValueError):
            self.config()

    def test_invalid(self):
        for value in ("", "0", "12,abc", "9007199254740992"):
            self.bot.write_text("BOT_TOKEN=100:test\nADMIN_IDS="+value)
            with self.assertRaises(ValueError):
                self.config()


    def test_release_sequence(self):
        old = self.root / "releases/old"
        old.mkdir(parents=True)
        current = self.root / "current"
        current.symlink_to(old)
        config = self.root / "etc"
        config.mkdir()
        private_write(config / "bot.env", self.bot.read_text())
        private_write(config / "web.env", self.web.read_text().replace("/srv/site.db", str(self.root / "site.db")))
        (self.root / "site.db").write_bytes(b"fixture")
        events = []
        def record(cmd, **kwargs):
            cmd = list(cmd)
            if cmd[:2] == ["systemctl", "stop"]:
                self.assertIn(["npm", "run", "build"], events)
            if cmd[:3] == ["npm", "run", "db:deploy"] and "build.db" not in kwargs["env"]["DATABASE_URL"]:
                self.assertIn(["systemctl", "stop", "memeland.service"], events)
                self.assertEqual(next((self.root / "backup").glob("*/0/state")).read_bytes(), b"fixture")
            events.append(cmd)
        with patch.multiple(release, config=config, base=self.root, current=current, data=self.root,
                            backups=self.root / "backup", bot_unit=self.root / "unit",
                            web_drop=self.root / "drop/override"), \
                patch("release.os.geteuid", return_value=0), patch("release.os.chown"), \
                patch("release.pwd.getpwnam", return_value=SimpleNamespace(pw_uid=42, pw_gid=42)), \
                patch("release.subprocess.run", side_effect=record), patch("release.subprocess.Popen") as archive, \
                patch("builtins.input", return_value="yes"), patch("release.ready") as probe:
            archive.return_value.__enter__.return_value.wait.return_value = 0
            release.release()
            self.assertEqual(probe.call_count, 3)
            self.assertNotEqual(current.resolve(), old)
            self.assertEqual(read_env(config / "web.auto")["MINI_BRIDGE_KEY"],
                             read_env(config / "bot.auto")["MINI_BRIDGE_KEY"])
            self.assertNotIn("BOT_TOKEN", read_env(config / "web.auto"))


if __name__ == "__main__":
    unittest.main()
