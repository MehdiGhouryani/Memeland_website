import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readFile } from "node:fs/promises";

const migrationPath = new URL(
  "../prisma/migrations/20261203220000_sqlite_mvp/migration.sql",
  import.meta.url,
);

test("SQLite migration enforces localized content, lifecycle, enum and append-only invariants", async () => {
  const filename = join(tmpdir(), `memeland-${randomUUID()}.db`);
  const db = new Database(filename);

  try {
    db.pragma("foreign_keys = ON");
    db.pragma("journal_mode = WAL");
    db.pragma("busy_timeout = 5000");
    db.exec(await readFile(migrationPath, "utf8"));

    const tables = db.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (?, ?, ?, ?)",
    ).all("AdminUser", "ArticleTranslation", "PerformanceRecord", "AuditEvent");
    assert.equal(tables.length, 4);
    assert.equal(db.pragma("foreign_keys", { simple: true }), 1);
    assert.equal(db.pragma("journal_mode", { simple: true }), "wal");

    const id = randomUUID().replaceAll("-", "");
    const adminId = `admin_${id}`;
    const categoryId = `category_${id}`;
    const articleId = `article_${id}`;
    const translationId = `translation_${id}`;
    const revisionId = `revision_${id}`;
    const now = new Date().toISOString();

    db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'EDITOR',1,?,?)`).run(
        adminId, `ci+${id}@example.test`, "test-only-hash", "CI Admin", now, now
      );

    assert.throws(() => db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'EDITOR',1,?,?)`).run(
        `bad_admin_${id}`, `CI+${id}@example.test`, "hash", "Bad Admin", now, now
      ));

    assert.throws(() => db.prepare(`INSERT INTO "AdminUser"
      ("id","email","passwordHash","displayName","role","isActive","createdAt","updatedAt")
      VALUES (?,? ,? ,? ,'SUPERUSER',1,?,?)`).run(
        `enum_admin_${id}`, `enum+${id}@example.test`, "hash", "Enum Admin", now, now
      ));

    db.prepare(`INSERT INTO "ArticleCategory" ("id","key","createdAt","updatedAt")
      VALUES (?,?,?,?)`).run(categoryId, `ci-category-${id}`, now, now);
    db.prepare(`INSERT INTO "ArticleCategoryTranslation"
      ("id","categoryId","locale","label","slug","createdAt","updatedAt")
      VALUES (?,?,'fa','تحلیل','تحلیل-بازار-فارسی',?,?)`).run(
        `category_fa_${id}`, categoryId, now, now
      );
    db.prepare(`INSERT INTO "Article" ("id","featured","createdAt","updatedAt")
      VALUES (?,0,?,?)`).run(articleId, now, now);
    db.prepare(`INSERT INTO "ArticleTranslation"
      ("id","articleId","categoryId","locale","slug","title","excerpt","body","status","authorId","createdAt","updatedAt")
      VALUES (?, ?, ?, 'fa', 'گزارش-بازار-فارسی', 'گزارش بازار', 'خلاصه فارسی',
              '{"type":"doc","content":[]}', 'DRAFT', ?, ?, ?)`).run(
        translationId, articleId, categoryId, adminId, now, now
      );

    for (const unsafe of ["", "-leading", "trailing-", "double--hyphen", "Uppercase", "two words", "bad/slug", "a?b", "a#b", "a%b"]) {
      assert.throws(() => db.prepare(
        `UPDATE "ArticleTranslation" SET "slug"=? WHERE "id"=?`
      ).run(unsafe, translationId), `Expected unsafe slug to be rejected: ${JSON.stringify(unsafe)}`);
    }

    assert.throws(() => db.prepare(
      `UPDATE "ArticleTranslation" SET "status"='PUBLISHED' WHERE "id"=?`
    ).run(translationId));

    db.prepare(`INSERT INTO "ArticleTranslationRevision"
      ("id","translationId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,1,1,'{"title":"Initial"}',?)`).run(
        revisionId, translationId, adminId, now
      );
    assert.throws(() => db.prepare(
      `UPDATE "ArticleTranslationRevision" SET "snapshot"='{"title":"mutated"}' WHERE "id"=?`
    ).run(revisionId));
    assert.throws(() => db.prepare(
      `DELETE FROM "ArticleTranslationRevision" WHERE "id"=?`
    ).run(revisionId));

    assert.throws(() => db.prepare(`INSERT INTO "ArticleTranslation"
      ("id","articleId","categoryId","locale","slug","title","excerpt","body","status","authorId","createdAt","updatedAt")
      VALUES (?, 'missing_article', ?, 'fa', 'orphan-article', 'x', 'x', '{}', 'DRAFT', ?, ?, ?)`
    ).run(`orphan_${id}`, categoryId, adminId, now, now));

    const performanceId = `performance_${id}`;
    db.prepare(`INSERT INTO "PerformanceRecord"
      ("id","instrument","direction","timeframe","entry","outcome","openedAt","methodologyVersion","status","createdById","createdAt","updatedAt")
      VALUES (?,'TEST-PAIR','LONG','1d',1,'OPEN',?,'ci-test-v1','DRAFT',?,?,?)`).run(
        performanceId, now, adminId, now, now
      );
    assert.throws(() => db.prepare(
      `UPDATE "PerformanceRecord" SET "status"='APPROVED' WHERE "id"=?`
    ).run(performanceId));

    const auditId = `audit_${id}`;
    db.prepare(`INSERT INTO "AuditEvent"
      ("id","actorType","action","schemaVersion","occurredAt") VALUES (?,'SYSTEM','ci.integration.test',1,?)`
    ).run(auditId, now);
    assert.throws(() => db.prepare(
      `UPDATE "AuditEvent" SET "action"='ci.mutated' WHERE "id"=?`
    ).run(auditId));
    assert.throws(() => db.prepare(
      `DELETE FROM "AuditEvent" WHERE "id"=?`
    ).run(auditId));
  } finally {
    db.close();
  }
});
