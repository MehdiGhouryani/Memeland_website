import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const migration = await readFile(
  new URL("../prisma/migrations/20261203200000_domain_foundation/migration.sql", import.meta.url),
  "utf8",
);
const localizedSlugMigration = await readFile(
  new URL("../prisma/migrations/20261203210000_unicode_localized_slugs/migration.sql", import.meta.url),
  "utf8",
);
const locales = await readFile(new URL("../src/lib/i18n/locales.ts", import.meta.url), "utf8");
const prismaClient = await readFile(new URL("../src/lib/prisma.ts", import.meta.url), "utf8");

test("content identity is separate from locale-specific content", () => {
  for (const model of [
    "Article",
    "ArticleTranslation",
    "ArticleTranslationRevision",
    "Project",
    "ProjectTranslation",
    "ProjectTranslationRevision",
    "ProjectUpdate",
    "ProjectUpdateTranslation",
    "ProjectUpdateTranslationRevision",
  ]) {
    assert.match(schema, new RegExp(`model ${model} \\{`));
    assert.match(migration, new RegExp(`CREATE TABLE "${model}"`));
  }
  assert.match(schema, /@@unique\(\[articleId, locale\]\)/);
  assert.match(schema, /@@unique\(\[projectId, locale\]\)/);
  assert.match(schema, /@@unique\(\[locale, slug\]\)/);
});

test("workflow and source provenance are represented independently", () => {
  assert.match(schema, /enum ContentStatus/);
  assert.match(schema, /enum PerformanceStatus/);
  assert.match(schema, /enum PerformanceOutcome/);
  assert.match(schema, /model SourceReference/);
  assert.match(schema, /model PerformanceObservation/);
  assert.match(schema, /model PerformanceRecordRevision/);
  assert.match(migration, /PerformanceRecord_approval_check/);
  assert.match(migration, /PerformanceRecord_revocation_check/);
});

test("sessions store token hashes and audit/revision history is append-only", () => {
  assert.match(schema, /tokenHash String @unique @db.Char\(64\)/);
  assert.match(migration, /AdminSession_token_hash_check/);
  assert.match(migration, /CREATE TRIGGER "AuditEvent_immutable"/);
  assert.match(migration, /CREATE TRIGGER "ArticleTranslationRevision_immutable"/);
  assert.match(migration, /CREATE TRIGGER "ProjectTranslationRevision_immutable"/);
});

test("locale identifiers stay centralized and support the planned first two locales", () => {
  assert.match(locales, /SUPPORTED_LOCALES = \["en", "fa"\] as const/);
  assert.match(locales, /DEFAULT_LOCALE/);
});

test("Prisma access is server-only and uses bounded PostgreSQL pooling", () => {
  assert.match(prismaClient, /^import "server-only";/);
  assert.match(prismaClient, /new PrismaPg/);
  assert.match(prismaClient, /connectionTimeoutMillis: 5_000/);
  assert.match(prismaClient, /idleTimeoutMillis: 10_000/);
  assert.match(prismaClient, /globalForPrisma/);
});

test("localized slug migration permits Unicode while rejecting unsafe path segments", () => {
  for (const table of [
    "ArticleCategoryTranslation",
    "ArticleTranslation",
    "ProjectTranslation",
  ]) {
    assert.ok(localizedSlugMigration.includes(`ALTER TABLE "${table}"`));
    assert.ok(localizedSlugMigration.includes(`DROP CONSTRAINT "${table}_slug_check"`));
    assert.ok(localizedSlugMigration.includes(`ADD CONSTRAINT "${table}_slug_check"`));
  }

  assert.ok(localizedSlugMigration.includes("(^-|-$|--|[[:space:]/?#%])"));
  assert.ok(localizedSlugMigration.includes('"slug" = lower("slug")'));
  assert.ok(localizedSlugMigration.includes("Locale-safe Unicode slug path segment"));
});
