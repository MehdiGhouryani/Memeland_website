import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
const root = process.cwd();
async function source(path) { return readFile(join(root, path), "utf8"); }

test("private Performance inventory requires permission and scopes Analyst records to their creator", async () => {
  const service = await source("src/modules/content/performance-admin-service.ts");
  const page = await source("src/app/admin/performance/page.tsx");
  const header = await source("src/components/admin-header.tsx");
  const dashboard = await source("src/app/admin/page.tsx");
  assert.match(service, /requireAdminPermission\("performance", "readPrivate"\)/);
  assert.match(service, /actor\.role === "OWNER" \? \{\} : \{ createdById: actor\.id \}/);
  assert.match(service, /Prisma\.PerformanceRecordWhereInput/);
  assert.match(service, /instrument: \{ contains: query\.q \}/);
  assert.match(service, /externalReference: \{ contains: query\.q \}/);
  assert.match(service, /sources: true/);
  assert.match(service, /observations: true/);
  assert.match(service, /revisions: true/);
  assert.doesNotMatch(service, /grossReturnPct|netReturnPct|feesPct|decimal\.js|Number\(/);
  assert.match(page, /robots: \{ index: false, follow: false, noarchive: true \}/);
  assert.match(page, /hasAdminPermission\(adminUser\.role, "performance", "readPrivate"\)/);
  assert.match(page, /listAdminPerformanceRecords/);
  assert.match(page, /does not calculate or display returns/);
  assert.match(page, /Public reporting remains blocked/);
  assert.doesNotMatch(page, /grossReturnPct|netReturnPct|feesPct|ROI|P&L/);
  assert.match(header, /hasAdminPermission\(role, "performance", "readPrivate"\)/);
  assert.match(header, /href: "\/admin\/performance", label: messages\.navigation\.performance/);
  assert.match(dashboard, /hasAdminPermission\(adminUser\.role, "performance", "readPrivate"\)/);
  assert.match(dashboard, /href="\/admin\/performance"/);
});

test("Performance list selection does not load financial result fields", async () => {
  const service = await source("src/modules/content/performance-admin-service.ts");
  const selectBlock = service.slice(service.indexOf("select: {"), service.indexOf("orderBy:", service.indexOf("select: {")));
  assert.ok(selectBlock.length > 0);
  assert.doesNotMatch(selectBlock, /entry:|exit:|grossReturnPct|netReturnPct|feesPct/);
  assert.match(selectBlock, /methodologyVersion: true/);
  assert.match(selectBlock, /_count:/);
});

test("Performance evidence detail is private, author-scoped, and metadata-only", async () => {
  const service = await source("src/modules/content/performance-admin-service.ts");
  const listPage = await source("src/app/admin/performance/page.tsx");
  const detailPage = await source("src/app/admin/performance/[performanceRecordId]/page.tsx");
  const detailStart = service.indexOf("export async function getAdminPerformanceEvidenceRecord");
  assert.ok(detailStart >= 0, "detail service must be implemented");
  const detailService = service.slice(detailStart);

  assert.match(detailService, /requireAdminPermission\("performance", "readPrivate"\)/);
  assert.match(detailService, /actor\.role === "OWNER" \? \{\} : \{ createdById: actor\.id \}/);
  assert.match(detailService, /id: recordId/);
  assert.match(detailService, /sourceReference: \{/);
  assert.match(detailService, /payloadSchemaVersion: true/);
  assert.match(detailService, /payloadSha256: true/);
  assert.match(detailService, /revisionNumber: true/);
  assert.match(detailService, /editor: \{ select: \{ displayName: true \} \}/);
  assert.doesNotMatch(detailService, /payload:\s*true|snapshot:\s*true|entry:\s*true|exit:\s*true|grossReturnPct|netReturnPct|feesPct|decimal\.js|Number\(/);

  assert.match(listPage, /admin\/performance\//);
  assert.match(listPage, /View evidence details/);
  assert.match(detailPage, /robots: \{ index: false, follow: false, noarchive: true \}/);
  assert.match(detailPage, /hasAdminPermission\(adminUser\.role, "performance", "readPrivate"\)/);
  assert.match(detailPage, /getAdminPerformanceEvidenceRecord/);
  assert.match(detailPage, /if \(!record\) notFound\(\)/);
  assert.match(detailPage, /Raw observation payloads, revision snapshots and financial results are not displayed/);
  assert.match(detailPage, /IMMUTABLE PAYLOAD SHA-256/);
  assert.doesNotMatch(detailPage, /grossReturnPct|netReturnPct|feesPct|\bROI\b|\bP&L\b|observation\.payload(?!(?:SchemaVersion|Sha256))|revision\.snapshot/);
});
