import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const migrationDirectory = new URL("../prisma/migrations/", import.meta.url);
const migrationNames = (await readdir(migrationDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const migrationSql = (await Promise.all(
  migrationNames.map((name) =>
    readFile(new URL("../prisma/migrations/" + name + "/migration.sql", import.meta.url), "utf8"),
  ),
)).join("\n");
const locales = await readFile(new URL("../src/lib/i18n/locales.ts", import.meta.url), "utf8");
const prismaClient = await readFile(new URL("../src/lib/prisma.ts", import.meta.url), "utf8");

test("SQLite schema keeps stable content identity and locale-specific translations", () => {
  assert.match(schema, /provider = "sqlite"/);
  assert.doesNotMatch(schema, /@db\\./);
  for (const model of [
    "Article", "ArticleTranslation", "ArticleTranslationRevision",
    "Project", "ProjectTranslation", "ProjectTranslationRevision",
    "ProjectUpdate", "ProjectUpdateTranslation", "ProjectUpdateTranslationRevision",
    "OpportunityCall", "OpportunityCallRevision", "OpportunityCallEvent", "OpportunityCallSource",
    "MemberUser", "MemberSession", "MemberAccount", "MemberVerification", "MemberEntitlement",
  ]) {
    assert.match(schema, new RegExp("model " + model + " \\{"));
  }
  assert.ok(schema.includes("@@unique([articleId, locale])"));
  assert.ok(schema.includes("@@unique([projectId, locale])"));
  assert.ok(schema.includes("@@unique([locale, slug])"));
  assert.ok(schema.includes("@@unique([projectId, setupNumber])"));
  assert.ok(schema.includes("@@unique([callId, revisionNumber])"));
  assert.match(schema, /enum CallDeliveryType/);
  assert.match(schema, /enum CallHorizon/);
  assert.match(schema, /enum CallVisibility/);
  assert.match(schema, /enum CallRiskLevel/);
  assert.match(schema, /enum CallEventType/);
  assert.match(schema, /enum MemberEntitlementKey/);
  assert.ok(schema.includes("@@unique([memberUserId, key])"));
});

test("performance price and return fields use exact text storage, not SQLite DECIMAL/REAL", async () => {
  const block = schema.slice(
    schema.indexOf("model PerformanceRecord {"),
    schema.indexOf("\n}\n", schema.indexOf("model PerformanceRecord {")),
  );
  for (const field of ["entry", "exit", "grossReturnPct", "netReturnPct", "feesPct"]) {
    assert.match(block, new RegExp("^\\s*" + field + "\\s+String\\??$", "m"), field);
    assert.doesNotMatch(block, new RegExp("^\\s*" + field + "\\s+Decimal\\??$", "m"), field);
  }
  const performanceDecimalMigration = await readFile(
    new URL("../prisma/migrations/20261204210000_performance_decimal_text/migration.sql", import.meta.url),
    "utf8",
  );
  assert.ok(performanceDecimalMigration.includes('CREATE TRIGGER "PerformanceRecord_values_insert"'));
  assert.ok(performanceDecimalMigration.includes('length(NEW."entry")>96'));
  assert.equal(performanceDecimalMigration.includes('NEW."entry"<=0'), false);
  assert.equal(performanceDecimalMigration.includes('NEW."feesPct"<0'), false);
});

test("SQLite triggers preserve enums, content lifecycle and append-only history", () => {
  for (const token of [
    "AdminUser_role_insert", "ArticleTranslation_status_insert", "Project_status_insert",
    "PerformanceRecord_direction_insert", "PerformanceRecord_outcome_insert", "AuditEvent_actor_insert",
    "ArticleTranslation_lifecycle_insert", "ProjectTranslation_lifecycle_insert",
    "PerformanceRecord_values_insert", "ArticleTranslationRevision_no_update",
    "ProjectTranslationRevision_no_delete", "PerformanceRecordRevision_no_update", "AuditEvent_no_delete",
  ]) assert.ok(migrationSql.includes(token), token);
  assert.ok(migrationSql.includes("json_valid(NEW.\"body\")"));
  assert.ok(migrationSql.includes("NEW.\"payloadSha256\" GLOB"));
});

test("the complete migration chain retains Call, identity, member and EVM integrity triggers", () => {
  for (const token of [
    "Project_opportunity_identity_insert",
    "Project_opportunity_identity_update",
    "OpportunityCall_identity_insert",
    "OpportunityCall_identity_update",
    "OpportunityCall_status_transition",
    "OpportunityCall_issued_terms_no_update",
    "OpportunityCallRevision_no_update",
    "OpportunityCallRevision_no_delete",
    "OpportunityCallEvent_insert",
    "OpportunityCallEvent_no_update",
    "OpportunityCallEvent_no_delete",
    "OpportunityCallSource_insert",
    "OpportunityCallSource_no_update",
    "OpportunityCallSource_delete",
    "OpportunityCall_price_context_insert",
    "OpportunityCall_price_context_update",
    "OpportunityCall_price_context_issued_no_update",
    "OpportunityCallRevision_insert",
    "Project_evm_contract_insert",
    "Project_evm_contract_update",
    "AdminSession_create_audit",
    "AdminSession_delete_audit",
    "MemberUser_email_insert",
    "MemberUser_email_update",
    "MemberSession_token_insert",
    "MemberSession_token_update",
    "MemberSession_dates_insert",
    "MemberSession_dates_update",
    "MemberEntitlement_key_insert",
    "MemberEntitlement_key_update",
  ]) {
    assert.ok(migrationSql.includes(token), token);
  }
  assert.ok(migrationNames.length >= 10, "the current migration history must be loaded in full");
});

test("SQLite slugs retain Unicode and reject unsafe URL path values", () => {
  for (const table of ["ArticleCategoryTranslation", "ArticleTranslation", "ProjectTranslation"]) {
    assert.ok(migrationSql.includes(table + "_slug_insert"));
    assert.ok(migrationSql.includes(table + "_slug_update"));
  }
  assert.ok(migrationSql.includes("instr(NEW.\"slug\",'/')"));
  assert.ok(migrationSql.includes("instr(NEW.\"slug\",'--')"));
  assert.ok(migrationSql.includes("Unsupported content locale"));
});

test("locale identifiers stay centralized and support the first two locales", () => {
  assert.ok(locales.includes('SUPPORTED_LOCALES = ["en", "fa"] as const'));
  assert.match(locales, /DEFAULT_LOCALE/);
});

test("Prisma access is server-only and prepares one SQLite file for MVP use", () => {
  assert.match(prismaClient, /^import "server-only";/);
  assert.match(prismaClient, /new PrismaBetterSqlite3/);
  assert.match(prismaClient, /journal_mode = WAL/);
  assert.match(prismaClient, /foreign_keys = ON/);
  assert.match(prismaClient, /busy_timeout = 5000/);
  assert.match(prismaClient, /globalForPrisma/);
});
