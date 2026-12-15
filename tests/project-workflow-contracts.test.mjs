import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();
const validBody = {
  schemaVersion: 1,
  blocks: [
    { type: "paragraph", content: [{ type: "text", text: "The project update contains documented evidence and limitations." }] },
  ],
};

async function loadProjectContracts() {
  const baseSourcePath = join(root, "src/modules/content/contracts.ts");
  const sourcePath = join(root, "src/modules/content/project-contracts.ts");
  const baseTemp = join(dirname(fileURLToPath(import.meta.url)), ".base-contracts-" + randomUUID() + ".mjs");
  const projectTemp = join(dirname(fileURLToPath(import.meta.url)), ".project-contracts-" + randomUUID() + ".mjs");
  const baseSource = (await readFile(baseSourcePath, "utf8")).replace(
    'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";',
    'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "en" as const;',
  );
  const baseJs = ts.transpileModule(baseSource, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  await writeFile(baseTemp, baseJs, { flag: "wx" });

  const projectSource = (await readFile(sourcePath, "utf8")).replace(
    'from "./contracts";',
    `from "${pathToFileURL(baseTemp).href}";`,
  );
  const projectJs = ts.transpileModule(projectSource, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  await writeFile(projectTemp, projectJs, { flag: "wx" });
  const contracts = await import(pathToFileURL(projectTemp).href);
  return {
    contracts,
    cleanup: async () => Promise.all([
      unlink(baseTemp).catch(() => undefined),
      unlink(projectTemp).catch(() => undefined),
    ]),
  };
}

function validProject() {
  return {
    locale: "en",
    slug: "memeland-research-project",
    name: "MEMELAND research coverage example",
    summary: "A carefully scoped project profile that explains its purpose, evidence, and material limitations.",
    thesis: "This research thesis describes the project design, its intended utility, observable adoption, and the uncertainties that could invalidate the analysis.",
    risks: ["Adoption may remain limited relative to competing protocols.", "Execution milestones may be delayed or fail to deliver."],
    catalysts: ["A verified product release may improve observable usage."],
    seoTitle: "Project research | MEMELAND",
    seoDescription: "A documented research profile with sources and explicit project risks.",
    sourceReferenceIds: ["source_project_001"],
  };
}

test("project draft contract accepts the complete reviewed-research shape", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const parsed = contracts.projectDraftCreateSchema.parse(validProject());
    assert.equal(parsed.locale, "en");
    assert.equal(parsed.risks.length, 2);
    assert.deepEqual(parsed.sourceReferenceIds, ["source_project_001"]);
    assert.equal(parsed.opportunity.opportunityType, "UNCLASSIFIED");
    assert.equal(parsed.opportunity.symbol, null);
  } finally {
    await cleanup();
  }
});

test("project draft contract rejects lifecycle, ownership injection, weak risks and duplicate sources", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const valid = validProject();
    for (const invalid of [
      { ...valid, status: "PUBLISHED" },
      { ...valid, authorId: "attacker" },
      { ...valid, reviewerId: "attacker" },
      { ...valid, publisherId: "attacker" },
      { ...valid, risks: [] },
      { ...valid, risks: ["short"] },
      { ...valid, sourceReferenceIds: ["source_project_001", "source_project_001"] },
      { ...valid, slug: "../admin" },
      { ...valid, seoTitle: "x".repeat(71) },
    ]) {
      assert.equal(contracts.projectDraftCreateSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("Opportunity identity validates token ticker, chain, address and trusted reference URLs", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const valid = {
      opportunityType: "TOKEN",
      symbol: "MEME",
      chainId: "eip155:1",
      contractAddress: "0xAbCd1234",
      dexUrl: "https://dexscreener.com/ethereum/0xAbCd1234",
      websiteUrl: "https://memecoin.example",
      twitterUrl: "https://x.com/memecoin",
      telegramUrl: null,
    };
    const parsedEvm = contracts.projectOpportunitySchema.parse(valid);
    assert.equal(parsedEvm.contractAddress, "0xabcd1234");
    assert.equal(parsedEvm.chainId, "eip155:1");
    assert.equal(contracts.projectOpportunitySchema.parse({}).opportunityType, "UNCLASSIFIED");

    const solana = {
      opportunityType: "TOKEN",
      symbol: "BASE58",
      chainId: "solana:mainnet",
      contractAddress: "AbCd1234",
      dexUrl: null,
      websiteUrl: null,
      twitterUrl: null,
      telegramUrl: null,
    };
    assert.deepEqual(contracts.projectOpportunitySchema.parse(solana), solana);
    for (const invalid of [
      { ...valid, symbol: "meme" },
      { ...valid, symbol: "MEME TOKEN" },
      { ...valid, chainId: "EIP155:1" },
      { ...valid, chainId: "eip155 1" },
      { ...valid, contractAddress: "0xAb Cd" },
      { ...valid, contractAddress: "" },
      { ...valid, opportunityType: "TOKEN", symbol: null },
      { ...valid, opportunityType: "TOKEN", chainId: null },
      { ...valid, opportunityType: "TOKEN", contractAddress: null },
      { ...valid, websiteUrl: "javascript:alert(1)" },
      { ...valid, dexUrl: "https://user:secret@example.com/pair" },
    ]) {
      assert.equal(contracts.projectOpportunitySchema.safeParse(invalid).success, false);
    }
    assert.equal(
      contracts.projectOpportunityPatchSchema.safeParse({ websiteUrl: "https://example.com" }).success,
      true,
    );
    assert.equal(
      contracts.projectOpportunityPatchSchema.safeParse({ role: "OWNER" }).success,
      false,
    );
  } finally {
    await cleanup();
  }
});

test("project revision snapshots are strict, versioned and restorable by a bounded revision number", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const project = validProject();
    const snapshot = {
      schemaVersion: 2,
      ...project,
      catalysts: project.catalysts,
      opportunity: {
        opportunityType: "UNCLASSIFIED",
        symbol: null,
        chainId: null,
        contractAddress: null,
        dexUrl: null,
        websiteUrl: null,
        twitterUrl: null,
        telegramUrl: null,
      },
    };
    assert.equal(contracts.projectRevisionSnapshotSchema.safeParse(snapshot).success, true);
    assert.equal(contracts.projectRevisionSnapshotSchema.safeParse({ ...snapshot, schemaVersion: 1 }).success, false);
    assert.equal(contracts.projectRevisionSnapshotSchema.safeParse({ ...snapshot, ownerId: "attacker" }).success, false);
    assert.equal(contracts.projectRevisionSnapshotSchema.safeParse({ ...snapshot, locale: "nl" }).success, false);
    assert.equal(contracts.projectRevisionRestoreSchema.safeParse({ revisionNumber: 1 }).success, true);
    for (const invalid of [
      {},
      { revisionNumber: 0 },
      { revisionNumber: 1.5 },
      { revisionNumber: 1_000_001 },
      { revisionNumber: 1, status: "PUBLISHED" },
    ]) {
      assert.equal(contracts.projectRevisionRestoreSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("project draft updates are allow-listed and must change at least one field", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    assert.equal(
      contracts.projectDraftUpdateSchema.safeParse({ name: "Updated project research name" }).success,
      true,
    );
    for (const invalid of [{}, { status: "PUBLISHED" }, { authorId: "attacker" }, { locale: "fa" }]) {
      assert.equal(contracts.projectDraftUpdateSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("project update contracts validate V1 rich text and prevent changing its parent", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const valid = {
      projectTranslationId: "project_translation_001",
      title: "Verified project milestone and research update",
      body: validBody,
      sourceReferenceIds: ["source_update_001"],
    };
    assert.equal(contracts.projectUpdateDraftCreateSchema.safeParse(valid).success, true);
    assert.equal(contracts.projectUpdateDraftCreateSchema.safeParse({ ...valid, sourceReferenceIds: ["source_update_001", "source_update_001"] }).success, false);
    assert.equal(contracts.projectUpdateDraftCreateSchema.safeParse({ ...valid, status: "PUBLISHED" }).success, false);
    assert.equal(contracts.projectUpdateDraftCreateSchema.safeParse({ ...valid, body: { schemaVersion: 1, blocks: [{ type: "html", html: "<script>" }] } }).success, false);
    assert.equal(contracts.projectUpdateDraftUpdateSchema.safeParse({}).success, false);
    assert.equal(contracts.projectUpdateDraftUpdateSchema.safeParse({ projectTranslationId: "other_project" }).success, false);
  } finally {
    await cleanup();
  }
});

test("project workflow service enforces permission, transaction, independent review, revisions and audit", async () => {
  const service = await readFile(join(root, "src/modules/content/project-service.ts"), "utf8");
  for (const name of [
    "createProjectDraft", "updateProjectDraft", "getAdminProjectRevision", "restoreProjectRevision", "submitProjectForReview",
    "requestProjectChanges", "approveProject", "publishProject", "archiveProject",
    "createProjectUpdateDraft", "updateProjectUpdateDraft", "submitProjectUpdateForReview",
    "requestProjectUpdateChanges", "approveProjectUpdate", "publishProjectUpdate", "archiveProjectUpdate",
  ]) {
    assert.ok(service.includes("export async function " + name), name);
  }
  assert.ok(service.includes('requireAdminPermission("projects", "approve")'));
  assert.ok(service.includes("current.reviewerId === current.authorId"));
  assert.ok(service.includes("writeProjectRevision"));
  assert.ok(service.includes("projectRevisionSnapshotSchema.safeParse"));
  assert.ok(service.includes('"PROJECT_DRAFT_RESTORED"'));
  assert.ok(service.includes("restoredFromRevision"));
  assert.ok(service.includes("projectOpportunitySchema.parse"));
  assert.ok(service.includes("Opportunity identity is locked after publication"));
  assert.ok(service.includes("opportunity: parsed.opportunity"));
  assert.ok(service.includes("writeProjectUpdateRevision"));
  assert.ok(service.includes("projectUpdateTranslationSource.createMany"));
  assert.ok(service.includes("sourceReferenceIds: [...value.sourceReferenceIds].sort()"));
  assert.ok(service.includes("Attach at least one source reference before submitting an update for review."));
  assert.ok(service.includes("at least one source reference before publication"));
  assert.ok(service.includes("tx.auditEvent.create"));
  assert.ok(service.includes('parent.status !== "PUBLISHED"'));
  assert.ok(service.includes("assertAuthorAccess(actor, current.authorId)"));
});

test("project admin endpoints use the common authenticated API error boundary", async () => {
  const routes = [
    "src/app/api/admin/projects/route.ts",
    "src/app/api/admin/projects/[translationId]/route.ts",
    "src/app/api/admin/projects/[translationId]/restore/route.ts",
    "src/app/api/admin/projects/[translationId]/submit/route.ts",
    "src/app/api/admin/projects/[translationId]/approve/route.ts",
    "src/app/api/admin/projects/[translationId]/request-changes/route.ts",
    "src/app/api/admin/projects/[translationId]/publish/route.ts",
    "src/app/api/admin/projects/[translationId]/archive/route.ts",
    "src/app/api/admin/project-updates/route.ts",
    "src/app/api/admin/project-updates/[translationId]/route.ts",
    "src/app/api/admin/project-updates/[translationId]/submit/route.ts",
    "src/app/api/admin/project-updates/[translationId]/approve/route.ts",
    "src/app/api/admin/project-updates/[translationId]/request-changes/route.ts",
    "src/app/api/admin/project-updates/[translationId]/publish/route.ts",
    "src/app/api/admin/project-updates/[translationId]/archive/route.ts",
  ];
  for (const path of routes) {
    const route = await readFile(join(root, path), "utf8");
    assert.ok(route.includes("runAdminApi"), path);
    assert.ok(route.includes('export const runtime = "nodejs"'), path);
  }
});

test("public project pages and DAL expose published records only and fail closed on invalid disclosures", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const directory = await readFile(join(root, "src/app/projects/page.tsx"), "utf8");
  const detail = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  const detailContent = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  const sitemap = await readFile(join(root, "src/app/sitemap.ts"), "utf8");
  const sitemapService = await readFile(join(root, "src/modules/content/sitemap-service.ts"), "utf8");
  assert.ok(dal.includes('export async function getPublishedProjectSummaries'));
  assert.ok(dal.includes('export async function getPublishedProjectDetail'));
  assert.ok(dal.includes('projectRisksSchema.safeParse(row.risks)'));
  assert.ok(dal.includes('richTextDocumentSchema.safeParse(translation.body)'));
  assert.ok(directory.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(directory.includes("parsedQuery.success && !hasFilters && query.page === 1"));
  assert.ok(detail.includes("if (!project) notFound()"));
  assert.ok(detail.includes("<JsonLd data={structuredData} />"));
  assert.ok(detailContent.includes('id="project-updates"'));
  assert.ok(detailContent.includes('id={"project-updates-" + update.id}'));
  assert.ok(sitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(sitemapService.includes("latestUpdateByProject"));
  assert.ok(sitemapService.includes("latestCallsByProject"));
  assert.ok(sitemapService.includes("projectUpdateId"));
  assert.ok(sitemapService.includes('translation.locale === parsedLocale.data'));
});

test("project authoring UI writes only through the protected project API", async () => {
  const editor = await readFile(join(root, "src/modules/content/project-editor.tsx"), "utf8");
  const workflows = await readFile(join(root, "src/modules/content/project-workflow-actions.tsx"), "utf8");
  const adminHeader = await readFile(join(root, "src/components/admin-header.tsx"), "utf8");
  assert.ok(editor.includes("/api/admin/projects"));
  assert.ok(editor.includes("/api/admin/project-updates"));
  assert.ok(editor.includes("Attach sources for this update"));
  assert.ok(editor.includes("sourceReferenceIds"));
  assert.ok(workflows.includes("/api/admin/project-updates"));
  assert.match(adminHeader, /const navigation = \[/);
  assert.match(adminHeader, /href: "\/admin\/projects", label: messages\.navigation\.projects/);
  assert.match(adminHeader, /admin-header__desktop-links/);
  assert.match(adminHeader, /admin-header__mobile-menu/);
  assert.match(adminHeader, /admin-header__mobile-panel/);
  assert.match(adminHeader, /role === "OWNER" \? \[/);
  assert.match(adminHeader, /href: "\/admin\/members", label: messages\.navigation\.members/);
  assert.doesNotMatch(editor, /process\.env|better-sqlite3|PrismaClient/);
});


test("public Opportunity list query validates type and normalizes symbol filters", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const parsed = contracts.publicOpportunityListQuerySchema.parse({
      locale: "en",
      page: "2",
      pageSize: 24,
      opportunityType: "TOKEN",
      symbol: "eth",
    });
    assert.equal(parsed.page, 2);
    assert.equal(parsed.opportunityType, "TOKEN");
    assert.equal(parsed.symbol, "ETH");

    for (const invalid of [
      { opportunityType: "MEME" },
      { symbol: "ETH/USDT" },
      { symbol: "eth usdt" },
      { pageSize: 51 },
      { unknown: "field" },
    ]) {
      assert.equal(contracts.publicOpportunityListQuerySchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});


test("public Update search validates query and keeps useful two-character minimum", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const parsed = contracts.publicProjectUpdateListQuerySchema.parse({
      locale: "en",
      page: "2",
      search: " ETH ",
    });
    assert.equal(parsed.page, 2);
    assert.equal(parsed.search, "ETH");

    for (const invalid of [
      { search: "x" },
      { search: "a".repeat(81) },
      { unknown: "field" },
    ]) {
      assert.equal(contracts.publicProjectUpdateListQuerySchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});


test("admin Opportunity directory paginates beyond the first batch and handles invalid pages safely", async () => {
  const page = await readFile(join(root, "src/app/admin/projects/page.tsx"), "utf8");
  assert.match(page, /searchParams: Promise/);
  assert.match(page, /function parsePage/);
  assert.ok(page.includes("listAdminProjects({ page, pageSize, status, locale, q, authorId, sort })"));
  assert.match(page, /const pageSize = 20/);
  assert.ok(page.includes("result.hasMore"));
  assert.match(page, /rel="prev"/);
  assert.match(page, /rel="next"/);
  assert.doesNotMatch(page, /pageSize: 50/);
  assert.doesNotMatch(page, /pagination is available through the API/i);
});


test("Opportunity editors map API validation issues to fields and paginate evidence references", async () => {
  const editor = await readFile(join(root, "src/modules/content/project-editor.tsx"), "utf8");
  const sourcePicker = await readFile(join(root, "src/modules/content/source-reference-list.tsx"), "utf8");
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(editor.includes("mapApiValidationIssues"));
  assert.ok(editor.includes("aria-describedby"));
  assert.ok(editor.includes("replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)"));
  assert.ok(editor.includes('validationProps("opportunity.symbol"'));
  assert.ok(editor.includes('validationProps("opportunity.chainId"'));
  assert.ok(editor.includes('validationProps("opportunity.contractAddress"'));
  assert.ok(editor.includes('<FieldError field="sourceReferenceIds"'));
  assert.ok(sourcePicker.includes("LOAD MORE SOURCES"));
  assert.ok(sourcePicker.includes("/api/admin/sources?"));
  assert.ok(sourcePicker.includes('pageSize: "50"'));
  assert.ok(editor.includes("sourcesHasMore?: boolean"));
  assert.ok(editor.includes('clearUpdateFieldError("body")'));
  assert.match(editor, /async function submit\(event: FormEvent<HTMLFormElement>\) \{\s*event\.preventDefault\(\);\s*if \(pending\) return;/);
  assert.ok(editor.includes('role="group"'));
  assert.ok(editor.includes('aria-label={t("Project update content")}'));
  assert.ok(editor.includes('aria-label={t("Project update source references")}'));
  assert.ok(editor.includes('aria-describedby={fieldErrors.body?.length ? fieldErrorId("body") : undefined}'));
  assert.ok(editor.includes('aria-describedby={fieldErrors.sourceReferenceIds?.length ? fieldErrorId("sourceReferenceIds") : undefined}'));
  assert.ok(editor.includes("delete next._form;"));
  assert.ok(smoke.includes("the Project Update edit API must reject titles shorter than eight characters after trimming"));
  assert.ok(smoke.includes("cancelling Project Update edit navigation must preserve the corrected title"));
});

test("Opportunity edit forms retain selected references outside the first page", async () => {
  const projectEdit = await readFile(join(root, "src/app/admin/projects/[translationId]/edit/page.tsx"), "utf8");
  const updateEdit = await readFile(join(root, "src/app/admin/project-updates/[translationId]/edit/page.tsx"), "utf8");
  assert.ok(projectEdit.includes("project.sources"));
  assert.ok(projectEdit.includes("availableSources.values()"));
  assert.ok(updateEdit.includes("update.sources"));
  assert.ok(updateEdit.includes("availableSources.values()"));
  assert.ok(projectEdit.includes("sourcesHasMore={sources.hasMore}"));
  assert.ok(updateEdit.includes("sourcesHasMore={sources.hasMore}"));
});

test("admin Source Library provides safe server-side pagination", async () => {
  const page = await readFile(join(root, "src/app/admin/sources/page.tsx"), "utf8");
  assert.match(page, /searchParams: Promise/);
  assert.match(page, /function parsePage/);
  assert.ok(page.includes("listAdminSourceReferences({ page, pageSize: 50"));
  assert.ok(page.includes("sources.hasMore"));
  assert.match(page, /rel="prev"/);
  assert.match(page, /rel="next"/);
  assert.match(page, /page <= 10_000/);
});


test("browser smoke covers authenticated Opportunity authoring, validation recovery and Source Library routes", async () => {
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(smoke.includes('name: "admin-opportunities"'));
  assert.ok(smoke.includes('name: "admin-opportunity-new"'));
  assert.ok(smoke.includes('name: "admin-sources-page-two"'));
  assert.ok(smoke.includes("#project-field-error-opportunity-website"));
  assert.ok(smoke.includes("without embedded credentials"));
  assert.ok(smoke.includes('getAttribute("aria-invalid")'));
  assert.ok(smoke.includes("mobile-admin-opportunity-validation-recovered.png"));
});


test("browser smoke expands the compact evidence list, loads another page and searches the full library", async () => {
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(smoke.includes("index <= 51"));
  assert.ok(smoke.includes("CI Paginated Source"));
  assert.ok(smoke.includes('assert.equal(initialSourceOptionCount, 8'));
  assert.ok(smoke.includes('getByRole("button", { name: "SHOW ALL 50 SOURCES", exact: true })'));
  assert.ok(smoke.includes('getByRole("button", { name: "LOAD MORE SOURCES", exact: true })'));
  assert.ok(smoke.includes("Load More must append the remaining source references without duplicating the selected source"));
  assert.ok(smoke.includes("full-library source search must return successfully"));
  assert.ok(smoke.includes("a source selected from search must remain selected after clearing the query"));
});


test("Opportunity review feedback is read from immutable audit events and shown to the author", async () => {
  const service = await readFile(join(root, "src/modules/content/project-service.ts"), "utf8");
  const component = await readFile(join(root, "src/components/admin-review-feedback.tsx"), "utf8");
  const projectPage = await readFile(join(root, "src/app/admin/projects/[translationId]/page.tsx"), "utf8");
  const updatePage = await readFile(join(root, "src/app/admin/project-updates/[translationId]/page.tsx"), "utf8");
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(service.includes('    "ProjectTranslation",\n    translationId,\n    "PROJECT_CHANGES_REQUESTED",'));
  assert.ok(service.includes('    "ProjectUpdateTranslation",\n    translationId,\n    "PROJECT_UPDATE_CHANGES_REQUESTED",'));
  assert.ok(service.includes("where: { targetType, targetId, action }"));
  assert.ok(service.includes("metadata: true"));
  assert.ok(service.includes("requestedBy: actor?.displayName ?? \"Former admin\""));
  assert.ok(component.includes("LATEST REVIEW FEEDBACK"));
  assert.ok(component.includes("timeZone: \"UTC\""));
  assert.ok(projectPage.includes("<AdminReviewFeedback feedback={project.latestReviewFeedback} />"));
  assert.ok(updatePage.includes("<AdminReviewFeedback feedback={update.latestReviewFeedback} />"));
  assert.ok(smoke.includes("the author must see the latest reviewer feedback on the Draft detail page"));
  assert.ok(smoke.includes("review feedback must no longer appear after the Update is published"));
});

test("Project Update browser smoke verifies API validation recovery and unsaved navigation protection", async () => {
  const editor = await readFile(join(root, "src/modules/content/project-editor.tsx"), "utf8");
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(editor.includes('clearUpdateFieldError("body")'));
  assert.ok(editor.includes('clearUpdateFieldError("title")'));
  assert.ok(editor.includes("setDirty(true)"));
  assert.ok(editor.includes("setDirty(false)"));
  assert.ok(smoke.includes("the Project Update API must reject titles shorter than eight characters after trimming"));
  assert.ok(smoke.includes("correcting the Project Update title must also clear the stale form-level validation alert"));
  assert.ok(smoke.includes("cancelling Opportunity Update navigation must preserve rich-text content"));
});

test("Opportunity Update revision snapshot v2 is strict and restore input is bounded", async () => {
  const { contracts, cleanup } = await loadProjectContracts();
  try {
    const snapshot = {
      schemaVersion: 2,
      locale: "en",
      title: "A carefully documented Opportunity Update",
      body: validBody,
      sourceReferenceIds: ["source_project_001"],
    };
    assert.equal(contracts.projectUpdateRevisionSnapshotSchema.safeParse(snapshot).success, true);
    for (const invalid of [
      { ...snapshot, schemaVersion: 1 },
      { ...snapshot, body: { schemaVersion: 1, blocks: [{ type: "html", html: "<script>" }] } },
      { ...snapshot, sourceReferenceIds: ["source_project_001", "source_project_001"] },
      { ...snapshot, status: "PUBLISHED" },
    ]) {
      assert.equal(contracts.projectUpdateRevisionSnapshotSchema.safeParse(invalid).success, false);
    }
    assert.equal(contracts.projectUpdateRevisionRestoreSchema.safeParse({ revisionNumber: 1 }).success, true);
    assert.equal(contracts.projectUpdateRevisionRestoreSchema.safeParse({ revisionNumber: 0 }).success, false);
    assert.equal(contracts.projectUpdateRevisionRestoreSchema.safeParse({ revisionNumber: 1, status: "PUBLISHED" }).success, false);
  } finally {
    await cleanup();
  }
});
