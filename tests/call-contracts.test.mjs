import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();
const tempRoot = dirname(fileURLToPath(import.meta.url));

async function transpileTo(source, targetPath) {
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  await writeFile(targetPath, js, { flag: "wx" });
}

async function loadCallContracts() {
  const tempBase = join(tempRoot, `.call-base-${randomUUID()}.mjs`);
  const tempPerformance = join(tempRoot, `.call-performance-${randomUUID()}.mjs`);
  const tempContracts = join(tempRoot, `.call-contracts-${randomUUID()}.mjs`);

  const base = (await readFile(join(root, "src/modules/content/contracts.ts"), "utf8"))
    .replace(
      'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";',
      'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "en" as const;',
    );
  await transpileTo(base, tempBase);
  await transpileTo(await readFile(join(root, "src/modules/content/performance-contracts.ts"), "utf8"), tempPerformance);

  const callSource = (await readFile(join(root, "src/modules/content/call-contracts.ts"), "utf8"))
    .replace('from "./contracts";', `from "${pathToFileURL(tempBase).href}";`)
    .replace('from "./performance-contracts";', `from "${pathToFileURL(tempPerformance).href}";`);
  await transpileTo(callSource, tempContracts);
  const contracts = await import(pathToFileURL(tempContracts).href);

  return {
    contracts,
    cleanup: async () => Promise.all([
      unlink(tempBase).catch(() => undefined),
      unlink(tempPerformance).catch(() => undefined),
      unlink(tempContracts).catch(() => undefined),
    ]),
  };
}

function validCall() {
  return {
    projectId: "opportunity_token_001",
    setupNumber: "2",
    slug: "meme-setup-2",
    deliveryType: "COMMUNITY_CALL",
    horizon: "SHORT_TERM",
    visibility: "PUBLIC",
    title: "MEME setup two with a defined entry plan",
    thesis: "This setup explains the observed narrative, market structure, entry logic, target levels, key invalidation and material risks before publication.",
    entryMin: "1.0000000000000000001",
    entryMax: "1.0000000000000000002",
    quoteSymbol: "USDC",
    targetLevels: [
      { label: "TP1", price: "1.0000000000000000003" },
      { label: "TP2", price: "1.0000000000000000004" },
    ],
    invalidationPrice: "0.9999999999999999999",
    invalidationRule: "A 15-minute close below the prior range low invalidates this setup.",
    riskLevel: "HIGH",
    sourceReferenceIds: [],
  };
}

test("Call setup contract preserves exact decimal strings and independent setup axes", async () => {
  const { contracts, cleanup } = await loadCallContracts();
  try {
    const parsed = contracts.callDraftCreateSchema.parse(validCall());
    assert.equal(parsed.setupNumber, 2);
    assert.equal(parsed.deliveryType, "COMMUNITY_CALL");
    assert.equal(parsed.horizon, "SHORT_TERM");
    assert.equal(parsed.visibility, "PUBLIC");
    assert.equal(parsed.entryMin, "1.0000000000000000001");
    assert.equal(parsed.targetLevels[1].price, "1.0000000000000000004");
    assert.deepEqual(parsed.sourceReferenceIds, []);
  } finally {
    await cleanup();
  }
});

test("Call decimal comparisons remain exact beyond JavaScript floating-point precision", async () => {
  const { contracts, cleanup } = await loadCallContracts();
  try {
    const valid = validCall();
    assert.equal(contracts.callDraftCreateSchema.safeParse(valid).success, true);
    assert.equal(
      contracts.callDraftCreateSchema.safeParse({
        ...valid,
        entryMax: "1.0000000000000000000",
      }).success,
      false,
    );
    assert.equal(
      contracts.callDraftCreateSchema.safeParse({
        ...valid,
        entryMin: "1.0000000000000000002",
        entryMax: "1.0000000000000000001",
      }).success,
      false,
    );
    assert.equal(
      contracts.callDraftCreateSchema.safeParse({
        ...valid,
        targetLevels: [
          { label: "TP1", price: "1.1" },
          { label: "TP2", price: "1.1" },
        ],
      }).success,
      false,
    );
  } finally {
    await cleanup();
  }
});

test("Call contracts reject malformed price strings, weak thesis and lifecycle or ownership injection", async () => {
  const { contracts, cleanup } = await loadCallContracts();
  try {
    const valid = validCall();
    for (const invalid of [
      { ...valid, entryMin: "1e-8" },
      { ...valid, entryMin: "01.2" },
      { ...valid, entryMin: "-0" },
      { ...valid, entryMin: "0" },
      { ...valid, entryMin: " 1.2 " },
      { ...valid, entryMax: "-1" },
      { ...valid, invalidationPrice: "Infinity" },
      { ...valid, quoteSymbol: "usdc" },
      { ...valid, quoteSymbol: "USDC/USDT" },
      { ...valid, invalidationRule: "stop" },
      { ...valid, quoteSymbol: undefined },
      { ...valid, invalidationRule: undefined },
      { ...valid, thesis: "too short" },
      { ...valid, status: "PUBLISHED" },
      { ...valid, authorId: "attacker" },
      { ...valid, reviewerId: "attacker" },
      { ...valid, publisherId: "attacker" },
      { ...valid, targetLevels: [] },
      { ...valid, sourceReferenceIds: ["same", "same"] },
    ]) {
      assert.equal(contracts.callDraftCreateSchema.safeParse(invalid).success, false);
    }
    assert.equal(contracts.callDraftUpdateSchema.safeParse({}).success, false);
    assert.equal(contracts.callDraftUpdateSchema.safeParse({ visibility: "ALPHA_PLUS" }).success, true);
    assert.equal(contracts.callDraftUpdateSchema.safeParse({ publisherId: "attacker" }).success, false);
  } finally {
    await cleanup();
  }
});

test("Call event contract accepts V1 Rich Text and rejects executable content", async () => {
  const { contracts, cleanup } = await loadCallContracts();
  try {
    const valid = {
      eventType: "COMMENTARY",
      body: {
        schemaVersion: 1,
        blocks: [{ type: "paragraph", content: [{ type: "text", text: "Liquidity conditions changed." }] }],
      },
    };
    assert.equal(contracts.callEventCreateSchema.safeParse(valid).success, true);
    assert.equal(contracts.callEventCreateSchema.safeParse({
      ...valid,
      eventType: "UNKNOWN_EVENT",
    }).success, false);
    assert.equal(contracts.callEventCreateSchema.safeParse({
      ...valid,
      body: { schemaVersion: 1, blocks: [{ type: "html", html: "<script>" }] },
    }).success, false);
  } finally {
    await cleanup();
  }
});

test("Call service enforces private ownership, independent review, public token parent and immutable issues", async () => {
  const service = await readFile(join(root, "src/modules/content/call-service.ts"), "utf8");
  for (const name of [
    "createCallDraft", "updateCallDraft", "submitCallForReview", "requestCallChanges",
    "approveCall", "publishCall", "archiveCall", "appendCallEvent",
  ]) assert.ok(service.includes("export async function " + name), name);

  assert.ok(service.includes('requireAdminPermission("calls", "create")'));
  assert.ok(service.includes('requireAdminPermission("calls", "approve")'));
  assert.ok(service.includes("assertCallAuthorAccess(actor, current.authorId)"));
  assert.ok(service.includes("Authors cannot approve their own calls."));
  assert.ok(service.includes("A call cannot be published without an independent reviewer."));
  assert.ok(service.includes("export async function listCallOpportunities"));
  assert.ok(service.includes('requireAdminPermission("calls", "create")'));
  assert.ok(service.includes('locale: "en",'));
  assert.ok(service.includes('status: "PUBLISHED"'));
  assert.ok(service.includes("Only an OWNER can assign Alpha Plus visibility."));
  assert.ok(service.includes("A trading call can only be attached to an independently published opportunity profile."));
  assert.ok(service.includes("Issued terms are immutable."));
  assert.ok(service.includes("tx.opportunityCallEvent.create"));
  assert.ok(service.includes("tx.auditEvent.create"));
});

test("public Call sitemap contains only valid Public calls and uses the latest public event for lastmod", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");
  const sitemap = await readFile(join(root, "src/app/sitemap.ts"), "utf8");
  const sitemapService = await readFile(join(root, "src/modules/content/sitemap-service.ts"), "utf8");
  const sitemapRoute = await readFile(join(root, "src/app/sitemaps/[group]/[id]/route.ts"), "utf8");
  const page = await readFile(join(root, "src/app/market/page.tsx"), "utf8");
  const detail = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");

  assert.ok((dal.match(/status: "PUBLISHED"/g) ?? []).length >= 3);
  assert.ok((dal.match(/visibility: "PUBLIC"/g) ?? []).length >= 3);
  assert.ok((dal.match(/translations:/g) ?? []).length >= 3);
  assert.ok(dal.includes("richTextDocumentSchema.safeParse(event.body)"));
  assert.ok(sitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(sitemap.includes('localizedEntry("/market", "en", lastModified.market)'));
  assert.ok(sitemapService.includes('visibility: "PUBLIC" as const'));
  assert.ok(sitemapService.includes('status: "PUBLISHED" as const'));
  assert.ok(sitemapService.includes("callEventTypeSchema.safeParse(event.eventType)"));
  assert.ok(sitemapService.includes("lastModified = maxDate(lastModified, event.occurredAt)"));
  assert.ok(sitemapService.includes("isValidCallDetail(row)"));
  assert.ok(sitemapRoute.includes("isSitemapPartitionGroup(group)"));
  assert.ok(sitemapRoute.includes("getSitemapEntries"));
  assert.ok(page.includes("path: marketCanonicalPath(query)"));
  assert.ok(page.includes("indexable: validChannel && parsedQuery.success"));
  assert.ok(page.includes('channel === "ALPHA_PLUS"'));
  assert.ok(page.includes('robots: { index: false, follow: false }'));
  assert.ok(detail.includes("getPublishedCallDetail"));
  assert.ok(detail.includes("notFound()"));
  assert.ok(detail.includes("copy.liveActivity"));
});

test("published public Calls are connected to the related Opportunity profile and quick-create flow", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");
  const opportunityPage = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  const opportunityContent = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  const adminOpportunity = await readFile(join(root, "src/app/admin/projects/[translationId]/page.tsx"), "utf8");
  const newCallPage = await readFile(join(root, "src/app/admin/calls/new/page.tsx"), "utf8");
  const editor = await readFile(join(root, "src/modules/content/call-editor.tsx"), "utf8");

  assert.ok(dal.includes("getPublishedCallsForOpportunity"));
  assert.ok(dal.includes("projectId,"));
  assert.ok(dal.includes("translations:"));
  assert.ok(dal.includes("locale: \"en\", status: \"PUBLISHED\""));
  assert.ok(opportunityPage.includes("getPublishedCallsForOpportunity"));
  assert.ok(opportunityContent.includes("copy.publishedSetups"));
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.ok(messages.includes('publishedSetups: "PUBLISHED SETUPS"'));
  assert.ok(opportunityContent.includes('localizePathname("/calls/" + call.slug, locale)'));
  assert.ok(adminOpportunity.includes("CREATE CALL / SETUP"));
  assert.ok(adminOpportunity.includes("opportunityId=${encodeURIComponent(project.projectId)}"));
  assert.ok(newCallPage.includes("initialProjectId={params.opportunityId}"));
  assert.ok(editor.includes("initialProjectId?: string"));
});

test("all Call administration API routes use the common authenticated error boundary", async () => {
  const routes = [
    "src/app/api/admin/calls/route.ts",
    "src/app/api/admin/calls/[callId]/route.ts",
    "src/app/api/admin/calls/[callId]/submit/route.ts",
    "src/app/api/admin/calls/[callId]/request-changes/route.ts",
    "src/app/api/admin/calls/[callId]/approve/route.ts",
    "src/app/api/admin/calls/[callId]/publish/route.ts",
    "src/app/api/admin/calls/[callId]/archive/route.ts",
    "src/app/api/admin/calls/[callId]/events/route.ts",
  ];
  for (const routePath of routes) {
    const source = await readFile(join(root, routePath), "utf8");
    assert.ok(source.includes("runAdminApi"), routePath);
  }
  const boundary = await readFile(join(root, "src/lib/admin-api.ts"), "utf8");
  assert.ok(boundary.includes("CallWorkflowError"));
});


test("public Call list filters validate supported fields and normalize ticker symbols", async () => {
  const { contracts, cleanup } = await loadCallContracts();
  try {
    const parsed = contracts.publicCallListQuerySchema.parse({
      page: "2",
      symbol: "eth",
      horizon: "SHORT_TERM",
      riskLevel: "HIGH",
    });
    assert.equal(parsed.page, 2);
    assert.equal(parsed.symbol, "ETH");
    assert.equal(parsed.horizon, "SHORT_TERM");
    assert.equal(parsed.riskLevel, "HIGH");

    for (const invalid of [
      { symbol: "ETH/USDT" },
      { symbol: "eth usdt" },
      { horizon: "INTRADAY" },
      { riskLevel: "UNKNOWN" },
      { unknown: "field" },
    ]) {
      assert.equal(contracts.publicCallListQuerySchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});


test("published Call detail is covered by the real-browser fixture in both locales", async () => {
  const detail = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const adminDetail = await readFile(join(root, "src/app/admin/calls/[callId]/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");

  for (const selector of [
    'className="call-detail',
    "call-detail__meta",
    "call-detail__thesis",
    "call-detail__price-plan",
    "call-detail__targets",
    "call-detail__timeline",
    "call-detail__sources",
  ]) assert.ok(detail.includes(selector), selector);
  assert.ok(css.includes(".call-detail__numeric"));
  assert.ok(css.includes(".call-detail__target-price"));
  assert.ok(smoke.includes('opportunityType: "TOKEN"'));
  assert.ok(smoke.includes('name: "calls-detail-fa"'));
  assert.ok(smoke.includes('name: "calls-detail-en"'));
  assert.ok(smoke.includes("selfApproveCallResponse.status, 409"));
  assert.ok(smoke.includes("assert.notEqual(publishedCall.reviewer.id, publishedCall.author.id)"));
  assert.ok(smoke.includes("appendCallEventResponse.status, 201"));
  assert.ok(smoke.includes('detail.locator(".call-detail__targets li").count()'));
  assert.ok(smoke.includes('section.scrollIntoViewIfNeeded()'));
  assert.ok(smoke.includes('"price-plan", ".call-detail__price-plan"'));
  assert.ok(smoke.includes('name: "admin-calls"'));
  assert.ok(smoke.includes('name: "admin-call-new"'));
  assert.ok(smoke.includes('name: "admin-call-detail"'));
  assert.ok(smoke.includes('getByRole("button", { name: "ARCHIVE CALL" })'));
  assert.ok(smoke.includes('#call-invalidation-rule'));
  assert.ok(smoke.includes('"timeline", ".call-detail__timeline"'));
  assert.ok(smoke.includes('"sources", ".call-detail__sources"'));
  assert.ok(adminDetail.includes('t(call.revisions.length === 1 ? "revision" : "revisions")'));
  assert.ok(adminDetail.includes('timeZone: "UTC"'));
  assert.ok(adminDetail.includes("formatUtcDate(event.occurredAt, adminLocale)"));
  assert.ok(adminDetail.includes("formatUtcDate(call.issuedAt, adminLocale)"));
  assert.ok(css.includes(".admin-call-detail__numeric"));
  assert.ok(css.includes(".admin-call-detail__target-price"));
  assert.ok(smoke.includes('getByText("1 revision", { exact: true })'));
});


test("Call editors associate server validation with fields and protect unsaved drafts and events", async () => {
  const editor = await readFile(join(root, "src/modules/content/call-editor.tsx"), "utf8");
  const guard = await readFile(join(root, "src/modules/content/use-unsaved-changes.ts"), "utf8");
  const smoke = await readFile(join(root, "scripts/lib/call-validation-smoke.mjs"), "utf8");

  assert.match(editor, /mapCallValidationIssues/);
  assert.match(editor, /aria-invalid/);
  assert.match(editor, /aria-describedby/);
  assert.match(editor, /setFieldErrors\(mapCallValidationIssues\(result\)\)/);
  assert.equal((editor.match(/useUnsavedChanges\(\)/g) ?? []).length, 2);
  assert.equal((guard.match(/addEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.equal((guard.match(/removeEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.equal((editor.match(/setDirty\(false\)/g) ?? []).length, 2);
  assert.match(editor, /Unsaved changes\. Your edits are not saved until you choose Save draft/);
  assert.match(editor, /Unsaved update\. Your text is not saved until you append it/);
  for (const field of ["slug", "entryMax", "targetLevels", "invalidationRule", "sourceReferenceIds"]) {
    assert.ok(editor.includes('<CallFieldError field="' + field + '"'), field);
  }
  assert.match(smoke, /assertCallValidation/);
  assert.match(smoke, /beforeunload/);
  assert.match(smoke, /correcting a field clears only its own error/);
});
