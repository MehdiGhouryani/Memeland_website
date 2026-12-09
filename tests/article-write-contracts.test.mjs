import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const contractsPath = join(process.cwd(), "src/modules/content/contracts.ts");
const localeImport = 'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";';

async function loadContracts() {
  const source = await readFile(contractsPath, "utf8");
  const executableSource = source.replace(
    localeImport,
    'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "en" as const;',
  );
  const tempFile = join(
    dirname(fileURLToPath(import.meta.url)),
    `.article-contracts-${randomUUID()}.mjs`,
  );
  const transpiled = ts.transpileModule(executableSource, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  await writeFile(tempFile, transpiled, { flag: "wx" });
  return {
    contracts: await import(pathToFileURL(tempFile).href),
    cleanup: () => unlink(tempFile).catch(() => undefined),
  };
}

const validBody = {
  schemaVersion: 1,
  blocks: [
    { type: "paragraph", content: [{ type: "text", text: "Evidence-led market context." }] },
  ],
};

function validDraft() {
  return {
    locale: "en",
    slug: "evidence-led-market-note",
    categoryId: "category_test_001",
    title: "An evidence-led digital asset research note",
    excerpt: "A carefully scoped summary with its evidence and limitations clearly stated.",
    body: validBody,
    seoTitle: "Evidence-led research | MEMELAND",
    seoDescription: "A concise, source-backed research note with transparent limitations.",
    sourceReferenceIds: ["source_test_001"],
  };
}

test("article draft contract accepts the complete V1 editorial shape", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    const parsed = contracts.articleDraftCreateSchema.parse(validDraft());
    assert.equal(parsed.locale, "en");
    assert.equal(parsed.body.schemaVersion, 1);
    assert.deepEqual(parsed.sourceReferenceIds, ["source_test_001"]);
  } finally {
    await cleanup();
  }
});

test("article draft contract rejects status/ownership injection, unknown fields and unsafe rich text", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    for (const invalid of [
      { ...validDraft(), status: "PUBLISHED" },
      { ...validDraft(), authorId: "attacker" },
      { ...validDraft(), reviewerId: "attacker" },
      { ...validDraft(), publisherId: "attacker" },
      { ...validDraft(), body: { schemaVersion: 1, blocks: [{ type: "html", html: "<script>" }] } },
      { ...validDraft(), body: { schemaVersion: 2, blocks: validBody.blocks } },
      { ...validDraft(), sourceReferenceIds: ["source_test_001", "source_test_001"] },
      { ...validDraft(), slug: "../admin" },
      { ...validDraft(), seoTitle: "x".repeat(71) },
    ]) {
      assert.equal(contracts.articleDraftCreateSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("draft updates require at least one allow-listed field and cannot change locale or lifecycle", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    assert.equal(
      contracts.articleDraftUpdateSchema.safeParse({ title: "Updated article title with enough length" }).success,
      true,
    );
    for (const invalid of [
      {},
      { status: "PUBLISHED" },
      { authorId: "attacker" },
      { locale: "fa" },
      { reviewerId: "attacker" },
    ]) {
      assert.equal(contracts.articleDraftUpdateSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("review change requests require a meaningful, bounded reason", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    assert.equal(
      contracts.articleReviewReasonSchema.safeParse({ reason: "Please substantiate the primary market claim." }).success,
      true,
    );
    assert.equal(contracts.articleReviewReasonSchema.safeParse({ reason: "fix" }).success, false);
    assert.equal(contracts.articleReviewReasonSchema.safeParse({ reason: "x".repeat(501) }).success, false);
    assert.equal(contracts.articleReviewReasonSchema.safeParse({ reason: "ok", status: "DRAFT" }).success, false);
  } finally {
    await cleanup();
  }
});

test("admin article list query bounds pagination and accepts only known content states", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    const parsed = contracts.adminArticleListQuerySchema.parse({ page: "2", pageSize: "30", status: "IN_REVIEW" });
    assert.equal(parsed.page, 2);
    assert.equal(parsed.pageSize, 30);
    assert.equal(parsed.status, "IN_REVIEW");
    assert.equal(contracts.adminArticleListQuerySchema.safeParse({ page: "0" }).success, false);
    assert.equal(contracts.adminArticleListQuerySchema.safeParse({ status: "SUPERUSER" }).success, false);
  } finally {
    await cleanup();
  }
});

test("article revision snapshots are strict, locale-bound and contain valid V1 content", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    const snapshot = {
      schemaVersion: 1,
      ...validDraft(),
      seoTitle: "Evidence-led research | MEMELAND",
      seoDescription: "A concise, source-backed research note with transparent limitations.",
    };
    assert.equal(contracts.articleRevisionSnapshotSchema.safeParse(snapshot).success, true);
    for (const invalid of [
      { ...snapshot, schemaVersion: 2 },
      { ...snapshot, body: { schemaVersion: 1, blocks: [{ type: "html", html: "<script>" }] } },
      { ...snapshot, sourceReferenceIds: ["source_test_001", "source_test_001"] },
      { ...snapshot, status: "PUBLISHED" },
    ]) {
      assert.equal(contracts.articleRevisionSnapshotSchema.safeParse(invalid).success, false);
    }
    assert.equal(contracts.articleRevisionRestoreSchema.safeParse({ revisionNumber: 1 }).success, true);
    assert.equal(contracts.articleRevisionRestoreSchema.safeParse({ revisionNumber: 0 }).success, false);
    assert.equal(contracts.articleRevisionRestoreSchema.safeParse({ revisionNumber: 1, status: "PUBLISHED" }).success, false);
  } finally {
    await cleanup();
  }
});
