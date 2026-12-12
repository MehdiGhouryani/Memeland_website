import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { createCipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { copyFile, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createEncryptedBackup,
  decodeBackupKey,
  inspectSqliteDatabase,
  restoreEncryptedBackup,
} from "../scripts/lib/sqlite-backup.mjs";

const migrations = new URL("../prisma/migrations/", import.meta.url);

async function createMigratedDatabase(directory, { keepOpen = false } = {}) {
  const databasePath = join(directory, "source.sqlite");
  const db = new Database(databasePath);
  try {
    db.pragma("journal_mode = WAL");
    db.pragma("wal_autocheckpoint = 0");
    db.pragma("foreign_keys = ON");
    db.exec(`CREATE TABLE "_prisma_migrations" (
      migration_name TEXT, checksum TEXT, finished_at DATETIME, rolled_back_at DATETIME
    )`);
    for (const dir of (await readdir(migrations)).sort()) {
      if (/^\d+_/.test(dir)) {
        const sql = await readFile(new URL(dir + "/migration.sql", migrations), "utf8");
        db.exec(sql);
        db.prepare("INSERT INTO _prisma_migrations VALUES (?, ?, CURRENT_TIMESTAMP, NULL)")
          .run(dir, createHash("sha256").update(sql).digest("hex"));
      }
    }

    const id = randomUUID().replaceAll("-", "");
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'OWNER',1,?,?)`).run(
        `admin_${id}`,
        `backup-test-${id}@example.test`,
        "test-only-password-hash",
        "Backup Test Owner",
        now,
        now,
      );
  } catch (error) {
    db.close();
    throw error;
  }

  if (keepOpen) return { databasePath, liveConnection: db };
  db.close();
  return { databasePath, liveConnection: undefined };
}

test("encrypted online backup restores a valid, equivalent SQLite database without overwriting", async () => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-backup-test-"));
  const key = randomBytes(32);
  let liveConnection;
  try {
    const source = await createMigratedDatabase(directory, { keepOpen: true });
    liveConnection = source.liveConnection;
    const sourcePath = source.databasePath;
    const walInfo = await stat(`${sourcePath}-wal`);
    assert.ok(walInfo.size > 32, "test fixture should contain committed WAL frames");

    const encryptedPath = join(directory, "backup.memeland.enc");
    const restoredPath = join(directory, "restored.sqlite");

    const backup = await createEncryptedBackup({
      databasePath: sourcePath,
      outputPath: encryptedPath,
      key,
    });

    assert.equal(backup.integrity, "ok");
    assert.ok(backup.bytes > 0);
    const encryptedBytes = await readFile(encryptedPath);
    assert.notEqual(
      encryptedBytes.subarray(0, 16).toString("utf8"),
      "SQLite format 3\0",
    );

    const restore = await restoreEncryptedBackup({
      inputPath: encryptedPath,
      outputPath: restoredPath,
      key,
    });

    assert.equal(restore.integrity, "ok");
    assert.equal(inspectSqliteDatabase(restoredPath).integrity, "ok");

    const restored = new Database(restoredPath, { readonly: true, fileMustExist: true });
    try {
      const owner = restored.prepare(
        'SELECT "email", "displayName", "role" FROM "AdminUser" WHERE "displayName" = ?',
      ).get("Backup Test Owner");
      assert.ok(owner);
      assert.equal(owner.role, "OWNER");
      assert.equal(restored.pragma("integrity_check", { simple: true }), "ok");
      assert.deepEqual(restored.pragma("foreign_key_check"), []);
    } finally {
      restored.close();
    }

    await assert.rejects(
      createEncryptedBackup({ databasePath: sourcePath, outputPath: encryptedPath, key }),
      /Refusing to overwrite/,
    );
    await assert.rejects(
      restoreEncryptedBackup({ inputPath: encryptedPath, outputPath: restoredPath, key }),
      /Refusing to overwrite/,
    );
    await assert.rejects(
      createEncryptedBackup({ databasePath: sourcePath, outputPath: sourcePath, key }),
      /must not be the live database path/,
    );
  } finally {
    liveConnection?.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test("restore rejects wrong keys and tampered ciphertext without publishing partial databases", async () => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-backup-auth-test-"));
  try {
    const { databasePath } = await createMigratedDatabase(directory);
    const key = randomBytes(32);
    const encryptedPath = join(directory, "backup.memeland.enc");
    await createEncryptedBackup({ databasePath, outputPath: encryptedPath, key });

    const wrongKeyOutput = join(directory, "wrong-key.sqlite");
    await assert.rejects(
      restoreEncryptedBackup({
        inputPath: encryptedPath,
        outputPath: wrongKeyOutput,
        key: randomBytes(32),
      }),
    );
    await assert.rejects(stat(wrongKeyOutput));

    const tamperedPath = join(directory, "tampered.memeland.enc");
    const bytes = await readFile(encryptedPath);
    const tamperOffset = Buffer.from("MEMELAND-SQLITE-BACKUP\0v1\0", "utf8").length + 12 + 8;
    bytes[tamperOffset] ^= 0x01;
    await writeFile(tamperedPath, bytes, { mode: 0o600 });

    const tamperedOutput = join(directory, "tampered.sqlite");
    await assert.rejects(
      restoreEncryptedBackup({ inputPath: tamperedPath, outputPath: tamperedOutput, key }),
    );
    await assert.rejects(stat(tamperedOutput));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("backup key must be canonical base64 for exactly 32 bytes", () => {
  const valid = randomBytes(32).toString("base64");
  assert.equal(decodeBackupKey(valid).length, 32);
  assert.throws(() => decodeBackupKey(""), /must be set/);
  assert.throws(() => decodeBackupKey(Buffer.from("short").toString("base64")), /exactly 32/);
  assert.throws(() => decodeBackupKey(valid.slice(0, -2)), /exactly 32/);
});

test("encrypted backup utilities reject databases missing the MEMELAND schema", async () => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-backup-schema-test-"));
  try {
    const emptyPath = join(directory, "empty.sqlite");
    const empty = new Database(emptyPath);
    empty.close();
    assert.throws(() => inspectSqliteDatabase(emptyPath), /missing required MEMELAND tables/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("backup rejects incomplete release schema even when legacy tables exist", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-drift-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const { databasePath, liveConnection: db } = await createMigratedDatabase(directory, { keepOpen: true });
  try {
    db.exec("DROP TRIGGER PerformanceObservation_no_delete");
    assert.throws(() => inspectSqliteDatabase(databasePath), /trigger PerformanceObservation_no_delete/);
    db.exec("DROP TABLE MemberEntitlement");
    assert.throws(() => inspectSqliteDatabase(databasePath), /MemberEntitlement/);
  } finally {
    db.close();
  }
});

test("migration history gates encrypted publication and permits a successful retry", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-history-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const { databasePath: clean } = await createMigratedDatabase(directory);
  const databasePath = join(directory, "copy.db");
  const outputPath = join(directory, "invalid.enc");
  const key = randomBytes(32);
  for (const [mutation, message] of [
    ["DROP TABLE _prisma_migrations", /Missing Prisma/],
    ["UPDATE _prisma_migrations SET finished_at=NULL WHERE rowid=1", /unfinished/],
    ["DELETE FROM _prisma_migrations WHERE rowid=1", /Incomplete/],
    ["UPDATE _prisma_migrations SET rolled_back_at=CURRENT_TIMESTAMP WHERE rowid=1", /Incomplete/],
    ["UPDATE _prisma_migrations SET checksum='wrong' WHERE rowid=1", /does not match/],
    ["INSERT INTO _prisma_migrations SELECT * FROM _prisma_migrations LIMIT 1", /does not match/],
    ["INSERT INTO _prisma_migrations VALUES ('future','x',1,NULL)", /does not match/],
  ]) {
    await copyFile(clean, databasePath);
    const db = new Database(databasePath);
    try {
      db.exec(mutation);
    } finally {
      db.close();
    }
    await assert.rejects(createEncryptedBackup({ databasePath, outputPath, key }), message);
    await assert.rejects(stat(outputPath), { code: "ENOENT" });
  }

  const db = new Database(clean);
  try {
    db.exec(`INSERT INTO _prisma_migrations SELECT migration_name, checksum, NULL, CURRENT_TIMESTAMP
      FROM _prisma_migrations LIMIT 1`);
    assert.equal(inspectSqliteDatabase(clean).integrity, "ok");
  } finally {
    db.close();
  }
});

test("restore refuses a validly encrypted legacy snapshot with an unfinished migration", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-legacy-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const { databasePath } = await createMigratedDatabase(directory);
  const db = new Database(databasePath);
  try {
    db.exec("UPDATE _prisma_migrations SET finished_at=NULL WHERE rowid=1");
  } finally {
    db.close();
  }

  // Build a v1 archive independently of the stricter writer.
  const inputPath = join(directory, "legacy.enc");
  const outputPath = join(directory, "restore.db");
  const key = randomBytes(32);
  const nonce = randomBytes(12);
  const header = Buffer.from("MEMELAND-SQLITE-BACKUP\0v1\0");
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(header);
  await writeFile(inputPath, Buffer.concat([
    header, nonce, cipher.update(await readFile(databasePath)), cipher.final(), cipher.getAuthTag(),
  ]));
  await assert.rejects(restoreEncryptedBackup({ inputPath, outputPath, key }), /unfinished/);
  await assert.rejects(stat(outputPath), { code: "ENOENT" });
  assert.ok(!(await readdir(directory)).some((name) => name.endsWith(".partial")));
});
