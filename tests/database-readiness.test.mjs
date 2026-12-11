import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import Database from "better-sqlite3";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/database-readiness.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { assertDatabaseReady, REQUIRED_SCHEMA_MIGRATION } = await import(
  "data:text/javascript;base64," + Buffer.from(compiled).toString("base64")
);
const migrationRoot = new URL("../prisma/migrations/", import.meta.url);
const migrations = (await readdir(migrationRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const tables = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)]
  .map(([, model, body]) => body.match(/@@map\("([^"]+)"\)/)?.[1] ?? model);

function queryClient(db) {
  return {
    async $queryRaw(strings, ...values) {
      return db.prepare(strings.join("?")).all(...values);
    },
  };
}

async function migratedDatabase() {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(`CREATE TABLE "_prisma_migrations" (
    migration_name TEXT NOT NULL, finished_at TEXT, rolled_back_at TEXT
  )`);
  for (const migration of migrations) {
    db.exec(await readFile(new URL(migration + "/migration.sql", migrationRoot), "utf8"));
    db.prepare('INSERT INTO "_prisma_migrations" VALUES (?, ?, NULL)')
      .run(migration, "2026-12-11T00:00:00Z");
  }
  return db;
}

test("readiness version follows the latest committed migration", () => {
  assert.equal(REQUIRED_SCHEMA_MIGRATION, migrations.at(-1));
});

test("readiness rejects an empty database and accepts the fully migrated schema", async () => {
  const empty = new Database(":memory:");
  const migrated = await migratedDatabase();
  try {
    await assert.rejects(assertDatabaseReady(queryClient(empty), tables), /_prisma_migrations/);
    await assert.doesNotReject(assertDatabaseReady(queryClient(migrated), tables));
    assert.ok(tables.includes("rateLimit"), "physical mapped table names must be checked");
  } finally {
    empty.close();
    migrated.close();
  }
});

test("readiness rejects stale, failed and pending migrations; resolved rollbacks do not block it", async () => {
  const db = await migratedDatabase();
  const client = queryClient(db);
  try {
    db.prepare('UPDATE "_prisma_migrations" SET finished_at = NULL WHERE migration_name = ?')
      .run(REQUIRED_SCHEMA_MIGRATION);
    await assert.rejects(assertDatabaseReady(client, tables), /migrations are not ready/);
    db.prepare('UPDATE "_prisma_migrations" SET rolled_back_at = ? WHERE migration_name = ?')
      .run("2026-12-11T01:00:00Z", REQUIRED_SCHEMA_MIGRATION);
    await assert.rejects(assertDatabaseReady(client, tables), /migrations are not ready/);
    db.prepare('INSERT INTO "_prisma_migrations" VALUES (?, ?, NULL)')
      .run(REQUIRED_SCHEMA_MIGRATION, "2026-12-11T02:00:00Z");
    await assert.doesNotReject(assertDatabaseReady(client, tables));
    db.prepare('INSERT INTO "_prisma_migrations" VALUES (?, NULL, NULL)').run("pending-migration");
    await assert.rejects(assertDatabaseReady(client, tables), /migrations are not ready/);
    db.prepare('UPDATE "_prisma_migrations" SET rolled_back_at = ? WHERE migration_name = ?')
      .run("2026-12-11T03:00:00Z", "pending-migration");
    await assert.doesNotReject(assertDatabaseReady(client, tables));
  } finally {
    db.close();
  }
});

test("readiness rechecks missing tables and database failures after an earlier success", async () => {
  const db = await migratedDatabase();
  const client = queryClient(db);
  try {
    await assert.doesNotReject(assertDatabaseReady(client, tables));
    db.exec('DROP TABLE "rateLimit"');
    await assert.rejects(assertDatabaseReady(client, tables), /tables are not ready/);
  } finally {
    db.close();
  }
  await assert.rejects(assertDatabaseReady(client, tables), /not open/);
});
