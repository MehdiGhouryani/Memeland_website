import Database from "better-sqlite3";
import {
  createHash,
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from "node:crypto";
import { createReadStream, createWriteStream, readdirSync, readFileSync } from "node:fs";
import {
  appendFile,
  chmod,
  link,
  mkdir,
  mkdtemp,
  open,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const FORMAT_MAGIC = Buffer.from("MEMELAND-SQLITE-BACKUP\0v1\0", "utf8");
const NONCE_BYTES = 12;
const AUTH_TAG_BYTES = 16;
const HEADER_BYTES = FORMAT_MAGIC.length + NONCE_BYTES;
// Use the migrations shipped with this release, including custom SQL outside Prisma.
function expectedSchema() {
  const reference = new Database(":memory:");
  try {
    const root = new URL("../../prisma/migrations/", import.meta.url);
    const migrations = readdirSync(root).filter((name) => /^\d+_/.test(name)).sort();
    if (!migrations.length) throw new Error("Missing release migrations.");
    const checksums = new Map();
    for (const name of migrations) {
      const sql = readFileSync(new URL(name + "/migration.sql", root), "utf8");
      // Prisma accepts LF and CRLF checkouts of the same migration.
      const lf = sql.replaceAll("\r\n", "\n");
      checksums.set(name, new Set([lf, lf.replaceAll("\n", "\r\n")].map(
        (text) => createHash("sha256").update(text).digest("hex"),
      )));
      reference.exec(sql);
    }
    const objects = reference.prepare("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL").all();
    return { objects, checksums };
  } finally {
    reference.close();
  }
}

function verifyMigrationHistory(db, checksums) {
  // A rolled-back attempt can coexist with a subsequent successful deployment.
  const rows = db.prepare(`SELECT migration_name, checksum, finished_at
    FROM "_prisma_migrations" WHERE rolled_back_at IS NULL`).all();
  const applied = new Set();
  for (const { migration_name: name, checksum, finished_at: finished } of rows) {
    if (finished === null) throw new Error("Database has an unfinished migration.");
    if (applied.has(name) || !checksums.get(name)?.has(checksum)) {
      throw new Error("Migration history does not match the release.");
    }
    applied.add(name);
  }
  if (applied.size !== checksums.size) throw new Error("Incomplete migration history.");
}

export function decodeBackupKey(value) {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("MEMELAND_BACKUP_KEY must be set to a base64-encoded 32-byte key.");
  }

  const key = Buffer.from(value, "base64");
  if (key.length !== 32 || key.toString("base64") !== value) {
    throw new Error("MEMELAND_BACKUP_KEY must be canonical base64 for exactly 32 random bytes.");
  }

  return key;
}

export function resolveSqliteDatabasePath(databaseUrl, workingDirectory = process.cwd()) {
  if (typeof databaseUrl !== "string" || !databaseUrl.startsWith("file:")) {
    throw new Error("DATABASE_URL must be a local SQLite file URL.");
  }

  if (databaseUrl.includes("?") || databaseUrl.includes("#")) {
    throw new Error("SQLite DATABASE_URL query strings and fragments are not supported by backup tools.");
  }

  if (databaseUrl.startsWith("file://")) {
    const url = new URL(databaseUrl);
    if (url.hostname && url.hostname !== "localhost") {
      throw new Error("Remote SQLite file URLs are not supported.");
    }
    return resolve(fileURLToPath(url));
  }

  const rawPath = decodeURIComponent(databaseUrl.slice("file:".length));
  if (!rawPath) {
    throw new Error("DATABASE_URL does not contain a database path.");
  }

  return resolve(workingDirectory, rawPath);
}

function requireKey(key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) {
    throw new Error("Backup encryption requires a 32-byte key.");
  }
}

function samePath(left, right) {
  return resolve(left) === resolve(right);
}

async function ensureNewOutputDirectory(outputPath) {
  await mkdir(dirname(outputPath), { recursive: true, mode: 0o700 });
}

async function publishWithoutOverwrite(stagingPath, outputPath) {
  try {
    await link(stagingPath, outputPath);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "EEXIST") {
      throw new Error(`Refusing to overwrite an existing file: ${outputPath}`);
    }
    throw error;
  }

  await rm(stagingPath, { force: true });
}

export function inspectSqliteDatabase(databasePath) {
  const db = new Database(databasePath, {
    readonly: true,
    fileMustExist: true,
    timeout: 5000,
  });

  try {
    const integrity = db.pragma("integrity_check", { simple: true });
    if (integrity !== "ok") {
      throw new Error(`SQLite integrity_check failed: ${String(integrity)}`);
    }

    const foreignKeyViolations = db.pragma("foreign_key_check");
    if (foreignKeyViolations.length > 0) {
      throw new Error(`SQLite database contains ${foreignKeyViolations.length} foreign-key violation(s).`);
    }

    const tables = new Set(
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((row) => row.name),
    );
    const definition = db.prepare("SELECT sql FROM sqlite_master WHERE type = ? AND name = ?");
    const { objects, checksums } = expectedSchema();
    for (const { type, name, sql } of objects) {
      if (type === "table" && !tables.has(name)) {
        throw new Error(`Database is missing required MEMELAND tables: ${name}.`);
      }
      if (definition.get(type, name)?.sql !== sql) {
        throw new Error(`Release schema mismatch for ${type} ${name}.`);
      }
    }

    if (!tables.has("_prisma_migrations")) throw new Error("Missing Prisma migration history.");
    verifyMigrationHistory(db, checksums);
    return { integrity: "ok", tableCount: tables.size };
  } finally {
    db.close();
  }
}

export async function createEncryptedBackup({ databasePath, outputPath, key }) {
  requireKey(key);
  const sourcePath = resolve(databasePath);
  const finalPath = resolve(outputPath);

  if (samePath(sourcePath, finalPath)) {
    throw new Error("Backup output must not be the live database path.");
  }

  await ensureNewOutputDirectory(finalPath);

  const snapshotDirectory = await mkdtemp(resolve(tmpdir(), "memeland-sqlite-backup-"));
  const snapshotPath = resolve(snapshotDirectory, "snapshot.sqlite");
  const encryptedStagePath = resolve(
    dirname(finalPath),
    `.${basename(finalPath)}.${randomUUID()}.partial`,
  );

  let source;
  try {
    source = new Database(sourcePath, { fileMustExist: true, timeout: 5000 });
    source.pragma("busy_timeout = 5000");
    await source.backup(snapshotPath);
    source.close();
    source = undefined;

    const validation = inspectSqliteDatabase(snapshotPath);
    const nonce = randomBytes(NONCE_BYTES);
    const cipher = createCipheriv("aes-256-gcm", key, nonce, {
      authTagLength: AUTH_TAG_BYTES,
    });
    cipher.setAAD(FORMAT_MAGIC);

    await writeFile(encryptedStagePath, Buffer.concat([FORMAT_MAGIC, nonce]), {
      flag: "wx",
      mode: 0o600,
    });
    await pipeline(
      createReadStream(snapshotPath),
      cipher,
      createWriteStream(encryptedStagePath, { flags: "a", mode: 0o600 }),
    );
    await appendFile(encryptedStagePath, cipher.getAuthTag());
    await chmod(encryptedStagePath, 0o600);
    await publishWithoutOverwrite(encryptedStagePath, finalPath);

    const output = await stat(finalPath);
    return {
      outputPath: finalPath,
      bytes: output.size,
      integrity: validation.integrity,
      tableCount: validation.tableCount,
    };
  } finally {
    source?.close();
    await rm(encryptedStagePath, { force: true }).catch(() => undefined);
    await rm(snapshotDirectory, { recursive: true, force: true });
  }
}

async function readExact(fileHandle, length, position) {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await fileHandle.read(buffer, 0, length, position);
  if (bytesRead !== length) {
    throw new Error("Encrypted backup is truncated or has an invalid header.");
  }
  return buffer;
}

export async function restoreEncryptedBackup({ inputPath, outputPath, key }) {
  requireKey(key);
  const sourcePath = resolve(inputPath);
  const finalPath = resolve(outputPath);

  if (samePath(sourcePath, finalPath)) {
    throw new Error("Restore output must be a new SQLite file, not the encrypted input.");
  }

  await ensureNewOutputDirectory(finalPath);

  const stagingPath = resolve(
    dirname(finalPath),
    `.${basename(finalPath)}.${randomUUID()}.partial`,
  );

  let encryptedFile;
  try {
    const inputInfo = await stat(sourcePath);
    if (inputInfo.size <= HEADER_BYTES + AUTH_TAG_BYTES) {
      throw new Error("Encrypted backup is too small to be valid.");
    }

    encryptedFile = await open(sourcePath, "r");
    const header = await readExact(encryptedFile, HEADER_BYTES, 0);
    if (!header.subarray(0, FORMAT_MAGIC.length).equals(FORMAT_MAGIC)) {
      throw new Error("Unsupported backup format or invalid file header.");
    }

    const nonce = header.subarray(FORMAT_MAGIC.length);
    const authTag = await readExact(encryptedFile, AUTH_TAG_BYTES, inputInfo.size - AUTH_TAG_BYTES);
    await encryptedFile.close();
    encryptedFile = undefined;

    const decipher = createDecipheriv("aes-256-gcm", key, nonce, {
      authTagLength: AUTH_TAG_BYTES,
    });
    decipher.setAAD(FORMAT_MAGIC);
    decipher.setAuthTag(authTag);

    await pipeline(
      createReadStream(sourcePath, {
        start: HEADER_BYTES,
        end: inputInfo.size - AUTH_TAG_BYTES - 1,
      }),
      decipher,
      createWriteStream(stagingPath, { flags: "wx", mode: 0o600 }),
    );

    const validation = inspectSqliteDatabase(stagingPath);
    await chmod(stagingPath, 0o600);
    await publishWithoutOverwrite(stagingPath, finalPath);

    const output = await stat(finalPath);
    return {
      outputPath: finalPath,
      bytes: output.size,
      integrity: validation.integrity,
      tableCount: validation.tableCount,
    };
  } finally {
    await encryptedFile?.close().catch(() => undefined);
    await rm(stagingPath, { force: true }).catch(() => undefined);
  }
}
