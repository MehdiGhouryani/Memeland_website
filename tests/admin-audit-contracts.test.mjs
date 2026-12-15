import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import ts from "typescript";
import { pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);

async function source(path) {
  return readFile(new URL(path, root), "utf8");
}

async function loadAuditContracts() {
  const sourcePath = new URL("src/modules/identity/audit-contracts.ts", root);
  const temporaryPath = new URL(`./.admin-audit-contracts-${randomUUID()}.mjs`, import.meta.url);
  const sourceText = await readFile(sourcePath, "utf8");
  const transpiled = ts.transpileModule(sourceText, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  await writeFile(temporaryPath, transpiled, { flag: "wx" });
  return {
    contracts: await import(pathToFileURL(temporaryPath.pathname).href),
    cleanup: () => unlink(temporaryPath).catch(() => undefined),
  };
}

test("audit query schema accepts bounded filters and applies stable defaults", async () => {
  const { contracts, cleanup } = await loadAuditContracts();
  try {
    const parsed = contracts.adminAuditListQuerySchema.parse({
      q: "publish",
      action: "ARTICLE_PUBLISHED",
      actorId: "admin_123",
      targetType: "ArticleTranslation",
      page: "3",
    });

    assert.deepEqual(parsed, {
      q: "publish",
      action: "ARTICLE_PUBLISHED",
      actorId: "admin_123",
      targetType: "ArticleTranslation",
      page: 3,
      pageSize: 25,
    });
  } finally {
    await cleanup();
  }
});

test("audit query schema treats empty form filters as absent", async () => {
  const { contracts, cleanup } = await loadAuditContracts();
  try {
    const parsed = contracts.adminAuditListQuerySchema.parse({
      q: "   ",
      action: "",
      actorId: "",
      targetType: "",
      page: "1",
      pageSize: "25",
    });

    assert.equal(parsed.q, undefined);
    assert.equal(parsed.action, undefined);
    assert.equal(parsed.actorId, undefined);
    assert.equal(parsed.targetType, undefined);
    assert.equal(parsed.page, 1);
    assert.equal(parsed.pageSize, 25);
  } finally {
    await cleanup();
  }
});

test("audit query schema rejects broad, malformed and unknown input", async () => {
  const { contracts, cleanup } = await loadAuditContracts();
  try {
    for (const invalid of [
      { q: "x" },
      { q: "a".repeat(101) },
      { page: "10001" },
      { page: "0" },
      { pageSize: "51" },
      { actorId: "a".repeat(129) },
      { unexpected: "value" },
    ]) {
      assert.equal(
        contracts.adminAuditListQuerySchema.safeParse(invalid).success,
        false,
        JSON.stringify(invalid),
      );
    }
  } finally {
    await cleanup();
  }
});

test("Audit Log is exposed only to OWNER and its page redirects other roles", async () => {
  const permissions = await source("src/modules/identity/permissions.ts");
  const header = await source("src/components/admin-header.tsx");
  const page = await source("src/app/admin/audit/page.tsx");
  const smoke = await source("scripts/smoke-admin-auth.mjs");

  assert.match(permissions, /audit: Object\.freeze\(\["read"\]\)/);
  assert.match(header, /role === "OWNER" \? \[/);
  assert.match(header, /href: "\/admin\/audit", label: messages\.navigation\.auditLog/);
  assert.match(page, /hasAdminPermission\(adminUser\.role, "audit", "read"\)/);
  assert.match(page, /redirect\("\/admin"\)/);
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(smoke, /name: "admin-audit"/);
  assert.match(smoke, /search by administrator name must return matching audit events/);
  assert.match(smoke, /href: "\/admin\/audit", label: "Audit log"/);
});

test("Audit Log API is read-only and delegates to the server-authorized service", async () => {
  const route = await source("src/app/api/admin/audit/route.ts");
  const service = await source("src/modules/identity/audit-service.ts");

  assert.match(route, /export async function GET/);
  assert.match(route, /runAdminApi/);
  assert.match(route, /listAdminAuditEvents/);
  assert.doesNotMatch(route, /export async function (POST|PUT|PATCH|DELETE)/);
  assert.match(service, /requireAdminPermission\("audit", "read"\)/);
  assert.doesNotMatch(service, /auditEvent\.(create|update|upsert|delete|deleteMany)/);
});

test("Audit Log exposes only allowlisted metadata and omits IP hashes and email addresses", async () => {
  const service = await source("src/modules/identity/audit-service.ts");
  const schema = await source("prisma/schema.prisma");
  const migration = await source("prisma/migrations/20261208164000_audit_event_occurred_at_idx/migration.sql");
  const workflow = await source(".github/workflows/ci.yml");

  assert.ok(schema.includes("@@index([occurredAt])"));
  assert.ok(migration.includes('CREATE INDEX "AuditEvent_occurredAt_idx" ON "AuditEvent"("occurredAt")'));
  assert.ok(workflow.includes("20261208164000_audit_event_occurred_at_idx/migration.sql"));
  assert.match(service, /DISPLAY_METADATA_KEYS/);
  assert.match(service, /"revisionNumber"/);
  assert.match(service, /"changedFields"/);
  assert.match(service, /"reason"/);
  assert.doesNotMatch(service, /ipHash/);
  assert.doesNotMatch(service, /email:\s*true/);
  assert.doesNotMatch(service, /select:\s*\{[^}]*email/);
});
