import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
const extras = await readFile(new URL("../prisma/sqlite-extras.sql", import.meta.url), "utf8");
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

test("performance price and return fields use exact text storage, not SQLite DECIMAL/REAL", () => {
  const block = schema.slice(
    schema.indexOf("model PerformanceRecord {"),
    schema.indexOf("\n}\n", schema.indexOf("model PerformanceRecord {")),
  );
  for (const field of ["entry", "exit", "grossReturnPct", "netReturnPct", "feesPct"]) {
    assert.match(block, new RegExp("^\\s*" + field + "\\s+String\\??$", "m"), field);
    assert.doesNotMatch(block, new RegExp("^\\s*" + field + "\\s+Decimal\\??$", "m"), field);
  }
  assert.match(extras, /PerformanceRecord_values_insert[\s\S]*length\(NEW\."entry"\)>96/);
  assert.doesNotMatch(extras, /NEW\."entry"\s*<=\s*0/);
  assert.doesNotMatch(extras, /NEW\."feesPct"\s*<\s*0/);
});

test("SQLite triggers preserve enums, content lifecycle and append-only history", () => {
  for (const token of [
    "AdminUser_role_insert", "ArticleTranslation_status_insert", "Project_status_insert",
    "PerformanceRecord_direction_insert", "PerformanceRecord_outcome_insert", "AuditEvent_actor_insert",
    "ArticleTranslation_lifecycle_insert", "ProjectTranslation_lifecycle_insert",
    "PerformanceRecord_values_insert", "ArticleTranslationRevision_no_update",
    "ProjectTranslationRevision_no_delete", "PerformanceRecordRevision_no_update", "AuditEvent_no_delete",
  ]) assert.ok(extras.includes(token), token);
  assert.ok(extras.includes("json_valid(NEW.\"body\")"));
  assert.ok(extras.includes("NEW.\"payloadSha256\" GLOB"));
});

test("SQLite slugs retain Unicode and reject unsafe URL path values", () => {
  for (const table of ["ArticleCategoryTranslation", "ArticleTranslation", "ProjectTranslation"]) {
    assert.ok(extras.includes(table + "_slug_insert"));
    assert.ok(extras.includes(table + "_slug_update"));
  }
  assert.ok(extras.includes("instr(NEW.\"slug\",'/')"));
  assert.ok(extras.includes("instr(NEW.\"slug\",'--')"));
  assert.ok(extras.includes("Unsupported content locale"));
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
