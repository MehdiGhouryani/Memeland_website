import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Client } from "pg";

const enabled = process.env.DATABASE_INTEGRATION_TESTS === "true";

test("PostgreSQL migrations enforce lifecycle and append-only invariants", { skip: !enabled }, async () => {
  const connectionString = process.env.DIRECT_URL;
  assert.ok(connectionString, "DIRECT_URL must be configured for database integration tests");

  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
  });

  await client.connect();

  const suffix = randomUUID().replaceAll("-", "");
  const adminId = `ci_admin_${suffix}`;
  const categoryId = `ci_category_${suffix}`;
  const articleId = `ci_article_${suffix}`;
  const translationId = `ci_translation_${suffix}`;
  const revisionId = `ci_revision_${suffix}`;
  const performanceId = `ci_performance_${suffix}`;
  const auditId = `ci_audit_${suffix}`;

  try {
    const tables = await client.query(
      `SELECT to_regclass('public."AdminUser"') AS admin_user,
              to_regclass('public."ArticleTranslation"') AS article_translation,
              to_regclass('public."PerformanceRecord"') AS performance_record,
              to_regclass('public."AuditEvent"') AS audit_event`,
    );
    assert.ok(tables.rows[0].admin_user);
    assert.ok(tables.rows[0].article_translation);
    assert.ok(tables.rows[0].performance_record);
    assert.ok(tables.rows[0].audit_event);

    await client.query(
      `INSERT INTO "AdminUser" ("id", "email", "passwordHash", "displayName", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW())`,
      [adminId, `ci+${suffix}@example.test`, "test-only-hash", "CI Test Admin"],
    );

    await assert.rejects(
      client.query(
        `INSERT INTO "AdminUser" ("id", "email", "passwordHash", "displayName", "updatedAt")
         VALUES ($1, $2, $3, $4, NOW())`,
        [`ci_upper_${suffix}`, `CI+${suffix}@example.test`, "test-only-hash", "Invalid Email"],
      ),
      (error) => error.code === "23514",
    );

    await client.query(
      `INSERT INTO "ArticleCategory" ("id", "key", "updatedAt")
       VALUES ($1, $2, NOW())`,
      [categoryId, `ci-category-${suffix}`],
    );

    await client.query(
      `INSERT INTO "ArticleCategoryTranslation"
        ("id", "categoryId", "locale", "label", "slug", "updatedAt")
       VALUES ($1, $2, 'fa', 'تحلیل', 'تحلیل-بازار-فارسی', NOW())`,
      [`ci_category_fa_${suffix}`, categoryId],
    );
    await client.query(
      `INSERT INTO "Article" ("id", "updatedAt") VALUES ($1, NOW())`,
      [articleId],
    );
    await client.query(
      `INSERT INTO "ArticleTranslation"
        ("id", "articleId", "categoryId", "locale", "slug", "title", "excerpt", "body",
         "status", "authorId", "updatedAt")
       VALUES ($1, $2, $3, 'en', $4, 'CI article', 'Test excerpt',
               '{"type":"doc","content":[]}'::jsonb, 'DRAFT', $5, NOW())`,
      [translationId, articleId, categoryId, `ci-article-${suffix}`, adminId],
    );

    const persianTranslationId = `ci_translation_fa_${suffix}`;
    await client.query(
      `INSERT INTO "ArticleTranslation"
        ("id", "articleId", "categoryId", "locale", "slug", "title", "excerpt", "body",
         "status", "authorId", "updatedAt")
       VALUES ($1, $2, $3, 'fa', 'گزارش-بازار-فارسی', 'گزارش بازار', 'خلاصه فارسی',
               '{"type":"doc","content":[]}'::jsonb, 'DRAFT', $4, NOW())`,
      [persianTranslationId, articleId, categoryId, adminId],
    );

    const persianSlug = await client.query(
      `SELECT "slug" FROM "ArticleTranslation" WHERE "id" = $1 AND "locale" = 'fa'`,
      [persianTranslationId],
    );
    assert.equal(persianSlug.rows[0].slug, "گزارش-بازار-فارسی");

    await assert.rejects(
      client.query(
        `UPDATE "ArticleTranslation" SET "slug" = 'invalid/slug' WHERE "id" = $1`,
        [persianTranslationId],
      ),
      (error) => error.code === "23514",
    );

    await assert.rejects(
      client.query(
        `UPDATE "ArticleTranslation" SET "slug" = 'invalid slug' WHERE "id" = $1`,
        [persianTranslationId],
      ),
      (error) => error.code === "23514",
    );

    for (const unsafeSlug of ["", "-leading", "trailing-", "double--hyphen", "Uppercase"]) {
      await assert.rejects(
        client.query(
          `UPDATE "ArticleTranslation" SET "slug" = $1 WHERE "id" = $2`,
          [unsafeSlug, persianTranslationId],
        ),
        (error) => error.code === "23514",
        `Expected unsafe slug to be rejected: ${JSON.stringify(unsafeSlug)}`,
      );
    }

    await assert.rejects(
      client.query(
        `UPDATE "ArticleTranslation" SET "status" = 'PUBLISHED' WHERE "id" = $1`,
        [translationId],
      ),
      (error) => error.code === "23514",
    );

    await client.query(
      `INSERT INTO "ArticleTranslationRevision"
        ("id", "translationId", "editorId", "revisionNumber", "snapshot")
       VALUES ($1, $2, $3, 1, '{"title":"Initial"}'::jsonb)`,
      [revisionId, translationId, adminId],
    );

    await assert.rejects(
      client.query(
        `UPDATE "ArticleTranslationRevision" SET "snapshot" = '{"title":"mutated"}'::jsonb WHERE "id" = $1`,
        [revisionId],
      ),
      (error) => error.code === "55000",
    );


    const projectId = `ci_project_${suffix}`;
    await client.query(
      `INSERT INTO "Project" ("id", "createdById", "updatedAt")
       VALUES ($1, $2, NOW())`,
      [projectId, adminId],
    );
    await client.query(
      `INSERT INTO "ProjectTranslation"
        ("id", "projectId", "locale", "slug", "name", "summary", "thesis", "risks",
         "status", "authorId", "updatedAt")
       VALUES ($1, $2, 'fa', 'پروژه-فارسی', 'پروژه', 'خلاصه', 'فرضیه پژوهش',
               '[]'::jsonb, 'DRAFT', $3, NOW())`,
      [`ci_project_translation_${suffix}`, projectId, adminId],
    );
    await assert.rejects(
      client.query(
        `UPDATE "ProjectTranslation" SET "slug" = 'unsafe?slug'
         WHERE "projectId" = $1`,
        [projectId],
      ),
      (error) => error.code === "23514",
    );

    await client.query(
      `INSERT INTO "PerformanceRecord"
        ("id", "instrument", "direction", "timeframe", "entry", "outcome",
         "openedAt", "methodologyVersion", "status", "createdById", "updatedAt")
       VALUES ($1, 'TEST-PAIR', 'LONG', '1d', 1, 'OPEN', NOW(), 'ci-test-v1',
               'DRAFT', $2, NOW())`,
      [performanceId, adminId],
    );

    await assert.rejects(
      client.query(
        `UPDATE "PerformanceRecord" SET "status" = 'APPROVED' WHERE "id" = $1`,
        [performanceId],
      ),
      (error) => error.code === "23514",
    );

    await client.query(
      `INSERT INTO "AuditEvent" ("id", "actorType", "action", "schemaVersion")
       VALUES ($1, 'SYSTEM', 'ci.integration.test', 1)`,
      [auditId],
    );

    await assert.rejects(
      client.query(
        `UPDATE "AuditEvent" SET "action" = 'ci.mutated' WHERE "id" = $1`,
        [auditId],
      ),
      (error) => error.code === "55000",
    );

    await assert.rejects(
      client.query(`DELETE FROM "AuditEvent" WHERE "id" = $1`, [auditId]),
      (error) => error.code === "55000",
    );
  } finally {
    await client.end();
  }
});
