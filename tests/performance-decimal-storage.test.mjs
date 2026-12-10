import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

const baselinePath = new URL(
  "../prisma/migrations/20261203220000_sqlite_mvp/migration.sql",
  import.meta.url,
);
const migrationPath = new URL(
  "../prisma/migrations/20261204210000_performance_decimal_text/migration.sql",
  import.meta.url,
);
const observationImmutabilityMigrationPath = new URL(
  "../prisma/migrations/20261210204000_performance_observation_immutability/migration.sql",
  import.meta.url,
);

test("performance decimal migration preserves dependent evidence and stores future values as exact TEXT", async () => {
  const directory = await mkdtemp(join(tmpdir(), "memeland-performance-decimal-"));
  const database = new Database(join(directory, "performance.sqlite"));

  try {
    database.pragma("foreign_keys = ON");
    database.exec(await readFile(baselinePath, "utf8"));

    const adminId = "admin_" + randomUUID().replaceAll("-", "");
    const recordId = "performance_" + randomUUID().replaceAll("-", "");
    const revisionId = "revision_" + randomUUID().replaceAll("-", "");
    const observationId = "observation_" + randomUUID().replaceAll("-", "");
    const now = "2026-12-04T12:00:00.000Z";

    database.prepare(
      "INSERT INTO \"AdminUser\" (\"id\",\"email\",\"passwordHash\",\"displayName\",\"role\",\"isActive\",\"createdAt\",\"updatedAt\") VALUES (?, ?, ?, ?, 'OWNER', 1, ?, ?)",
    ).run(adminId, adminId + "@example.test", "hash", "Decimal Test Owner", now, now);

    database.prepare(
      "INSERT INTO \"PerformanceRecord\" (\"id\",\"instrument\",\"direction\",\"timeframe\",\"entry\",\"outcome\",\"openedAt\",\"methodologyVersion\",\"status\",\"createdById\",\"createdAt\",\"updatedAt\") VALUES (?, ?, ?, ?, ?, 'OPEN', ?, ?, 'DRAFT', ?, ?, ?)",
    ).run(recordId, "BTC/USDT", "LONG", "1h", "12345.6789", now, "draft-v0", adminId, now, now);

    database.prepare(
      'INSERT INTO "PerformanceRecordRevision" ("id","performanceRecordId","editorId","revisionNumber","schemaVersion","snapshot","createdAt") VALUES (?, ?, ?, 1, 1, ?, ?)',
    ).run(revisionId, recordId, adminId, JSON.stringify({ entry: "12345.6789" }), now);

    database.prepare(
      'INSERT INTO "PerformanceObservation" ("id","sourceSystem","externalReference","payload","payloadSchemaVersion","payloadSha256","observedAt","performanceRecordId","createdAt") VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)',
    ).run(
      observationId,
      "test-source",
      "trade-" + randomUUID(),
      JSON.stringify({ entry: "12345.6789" }),
      "a".repeat(64),
      now,
      recordId,
      now,
    );

    const before = database.prepare(
      'SELECT typeof("entry") AS storageType, "entry" FROM "PerformanceRecord" WHERE "id"=?',
    ).get(recordId);
    assert.ok(["integer", "real", "text"].includes(before.storageType));

    database.exec(await readFile(migrationPath, "utf8"));
    database.exec(await readFile(observationImmutabilityMigrationPath, "utf8"));

    const columnTypes = new Map(
      database.pragma('table_info("PerformanceRecord")').map((column) => [column.name, column.type]),
    );
    for (const column of ["entry", "exit", "grossReturnPct", "netReturnPct", "feesPct"]) {
      assert.equal(columnTypes.get(column), "TEXT", column);
    }

    const migrated = database.prepare(
      'SELECT typeof("entry") AS storageType, "entry" FROM "PerformanceRecord" WHERE "id"=?',
    ).get(recordId);
    assert.equal(migrated.storageType, "text");
    assert.equal(migrated.entry, String(before.entry));

    assert.equal(
      database.prepare('SELECT COUNT(*) AS count FROM "PerformanceRecordRevision" WHERE "id"=?').get(revisionId).count,
      1,
    );
    assert.equal(
      database.prepare('SELECT COUNT(*) AS count FROM "PerformanceObservation" WHERE "id"=? AND "performanceRecordId"=?').get(observationId, recordId).count,
      1,
    );

    // A captured source observation is an immutable evidence snapshot. Only its
    // nullable association with a PerformanceRecord may be changed.
    const immutableObservationUpdates = [
      ['UPDATE "PerformanceObservation" SET "id"=? WHERE "id"=?', "changed-observation-id"],
      ['UPDATE "PerformanceObservation" SET "sourceSystem"=? WHERE "id"=?', "changed-source"],
      ['UPDATE "PerformanceObservation" SET "externalReference"=? WHERE "id"=?', "changed-external-reference"],
      ['UPDATE "PerformanceObservation" SET "payload"=? WHERE "id"=?', JSON.stringify({ entry: "999" })],
      ['UPDATE "PerformanceObservation" SET "payloadSchemaVersion"=? WHERE "id"=?', 2],
      ['UPDATE "PerformanceObservation" SET "payloadSha256"=? WHERE "id"=?', "b".repeat(64)],
      ['UPDATE "PerformanceObservation" SET "observedAt"=? WHERE "id"=?', "2026-12-05T12:00:00.000Z"],
      ['UPDATE "PerformanceObservation" SET "createdAt"=? WHERE "id"=?', "2026-12-05T12:00:00.000Z"],
    ];
    for (const [sql, value] of immutableObservationUpdates) {
      assert.throws(
        () => database.prepare(sql).run(value, observationId),
        /Performance observation evidence is immutable/,
        sql,
      );
    }
    assert.throws(
      () => database.prepare('DELETE FROM "PerformanceObservation" WHERE "id"=?').run(observationId),
      /Performance observations are append-only/,
    );

    database.prepare('UPDATE "PerformanceObservation" SET "performanceRecordId"=NULL WHERE "id"=?').run(observationId);
    assert.equal(
      database.prepare('SELECT "performanceRecordId" FROM "PerformanceObservation" WHERE "id"=?').get(observationId).performanceRecordId,
      null,
    );
    database.prepare('UPDATE "PerformanceObservation" SET "performanceRecordId"=? WHERE "id"=?').run(recordId, observationId);
    assert.equal(
      database.prepare('SELECT "performanceRecordId" FROM "PerformanceObservation" WHERE "id"=?').get(observationId).performanceRecordId,
      recordId,
    );

    const additionalObservationId = "observation_append_" + randomUUID().replaceAll("-", "");
    database.prepare(
      'INSERT INTO "PerformanceObservation" ("id","sourceSystem","externalReference","payload","payloadSchemaVersion","payloadSha256","observedAt","performanceRecordId","createdAt") VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?)',
    ).run(additionalObservationId, "test-source", "trade-append-" + randomUUID(), JSON.stringify({ entry: "12345.6789" }), "c".repeat(64), now, recordId, now);
    assert.equal(
      database.prepare('SELECT COUNT(*) AS count FROM "PerformanceObservation" WHERE "id"=?').get(additionalObservationId).count,
      1,
    );

    const precise = "0.00000000000000000012345678901234567890123456789";
    const preciseRecordId = "performance_exact_" + randomUUID().replaceAll("-", "");
    database.prepare(
      "INSERT INTO \"PerformanceRecord\" (\"id\",\"instrument\",\"direction\",\"timeframe\",\"entry\",\"exit\",\"outcome\",\"grossReturnPct\",\"netReturnPct\",\"feesPct\",\"openedAt\",\"closedAt\",\"methodologyVersion\",\"status\",\"createdById\",\"createdAt\",\"updatedAt\") VALUES (?, ?, ?, ?, ?, NULL, 'OPEN', ?, ?, ?, ?, NULL, ?, 'DRAFT', ?, ?, ?)",
    ).run(
      preciseRecordId,
      "ALT/USDT",
      "SHORT",
      "15m",
      precise,
      null,
      null,
      "0.000000000000000000000000000001",
      now,
      "draft-v0",
      adminId,
      now,
      now,
    );

    const roundTrip = database.prepare(
      'SELECT typeof("entry") AS entryType, "entry", typeof("feesPct") AS feesType, "feesPct" FROM "PerformanceRecord" WHERE "id"=?',
    ).get(preciseRecordId);
    assert.equal(roundTrip.entryType, "text");
    assert.equal(roundTrip.entry, precise);
    assert.equal(roundTrip.feesType, "text");
    assert.equal(roundTrip.feesPct, "0.000000000000000000000000000001");

    assert.deepEqual(database.pragma("foreign_key_check"), []);
    assert.equal(database.pragma("foreign_keys", { simple: true }), 1);
  } finally {
    database.close();
    await rm(directory, { recursive: true, force: true });
  }
});
