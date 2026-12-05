import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();
const contractPath = join(root, "src", "modules", "content", "contracts.ts");
const dalPath = join(root, "src", "modules", "content", "public-dal.ts");

test("Unicode slug and locale contracts validate real values", async () => {
  const source = await readFile(contractPath, "utf8");
  const localeImport = 'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";';
  assert.ok(source.includes(localeImport));

  const executableSource = source.replace(
    localeImport,
    'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "en" as const;',
  );
  const transpiled = ts.transpileModule(executableSource, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const tempFile = join(
    dirname(fileURLToPath(import.meta.url)),
    `.content-contracts-${randomUUID()}.mjs`,
  );

  await writeFile(tempFile, transpiled, { flag: "wx" });
  try {
    const contracts = await import(pathToFileURL(tempFile).href);
    assert.equal(
      contracts.contentSlugSchema.parse("گزارش-بازار-فارسی"),
      "گزارش-بازار-فارسی",
    );
    assert.equal(
      contracts.contentSlugSchema.parse("cafe\u0301-au"),
      "café-au",
    );
    assert.equal(
      contracts.createSlugCandidate("  گزارش بازار\u200cفارسی  "),
      "گزارش-بازار-فارسی",
    );
    assert.equal(
      contracts.contentSlugSchema.parse(
        contracts.createSlugCandidate("  گزارش بازار\u200cفارسی  "),
      ),
      "گزارش-بازار-فارسی",
    );

    for (const invalid of [
      "",
      "UPPERCASE",
      "-leading",
      "trailing-",
      "double--hyphen",
      "invalid/slug",
      "invalid?slug",
      "two words",
      "emoji-😀",
    ]) {
      assert.throws(
        () => contracts.contentSlugSchema.parse(invalid),
        undefined,
        `Expected invalid slug to be rejected: ${JSON.stringify(invalid)}`,
      );
    }

    assert.equal(contracts.contentLocaleSchema.parse("en"), "en");
    assert.equal(contracts.contentLocaleSchema.parse("fa"), "fa");
    assert.throws(() => contracts.contentLocaleSchema.parse("ar"));
    assert.deepEqual(
      contracts.publicContentSlugQuerySchema.parse({
        locale: "fa",
        slug: "گزارش-بازار-فارسی",
      }),
      { locale: "fa", slug: "گزارش-بازار-فارسی" },
    );
    assert.equal(
      contracts.publicSourceUrlSchema.parse("https://research.example.org/report"),
      "https://research.example.org/report",
    );
    assert.throws(() =>
      contracts.publicSourceUrlSchema.parse("javascript:alert(1)"),
    );
    assert.throws(() =>
      contracts.publicSourceUrlSchema.parse("https://user:secret@example.org"),
    );
    assert.deepEqual(
      contracts.publicContentListQuerySchema.parse({}),
      { locale: "en", page: 1, pageSize: 12 },
    );
    assert.deepEqual(
      contracts.publicContentListQuerySchema.parse({
        locale: "fa",
        page: "2",
        pageSize: "30",
      }),
      { locale: "fa", page: 2, pageSize: 30 },
    );
    assert.throws(
      () => contracts.publicContentListQuerySchema.parse({ pageSize: "1000" }),
    );
  } finally {
    await unlink(tempFile);
  }
});

test("public content DAL is server-only and returns only explicit published DTO fields", async () => {
  const dal = await readFile(dalPath, "utf8");

  assert.match(dal, /^import "server-only";/);
  assert.match(dal, /import \{ cache \} from "react";/);
  assert.equal((dal.match(/status: "PUBLISHED"/g) ?? []).length, 9);
  assert.equal((dal.match(/publishedAt: \{ not: null \}/g) ?? []).length, 9);
  assert.match(dal, /translations: \{ some: \{ locale \} \}/);
  assert.match(dal, /status: \{ not: "ARCHIVED" \}/);
  assert.match(dal, /take: pageSize \+ 1/);
  assert.match(dal, /category: \{/);
  assert.match(dal, /sources: \{/);
  assert.match(dal, /publicSourceUrlSchema\.safeParse/);

  const summaryStart = dal.indexOf("const loadPublishedArticleSummaries");
  const summaryEnd = dal.indexOf("const loadPublishedProjectSummaries");
  const summaryDal = dal.slice(summaryStart, summaryEnd);
  const detailDal = dal.slice(dal.indexOf("const loadPublishedArticleDetail"));

  for (const privateField of [
    "passwordHash",
    "tokenHash",
    "metadata:",
    "ipHash",
  ]) {
    assert.ok(!dal.includes(privateField), `Public DTO must not expose ${privateField}`);
  }

  assert.doesNotMatch(summaryDal, /body:/, "published listing DTO must not include full article bodies");
  assert.match(detailDal, /body: true/, "published detail may include the validated Rich Text body");
  assert.match(detailDal, /richTextDocumentSchema\.safeParse\(row\.body\)/, "detail body must pass V1 validation before it is returned");

  const projectDetailDal = dal.slice(dal.indexOf("const loadPublishedProjectDetail"));
  assert.match(projectDetailDal, /projectRisksSchema\.safeParse\(row\.risks\)/);
  assert.match(projectDetailDal, /projectCatalystsSchema\.safeParse\(row\.catalysts \?\? \[\]\)/);
  assert.match(projectDetailDal, /status: "PUBLISHED"/);
  assert.match(projectDetailDal, /richTextDocumentSchema\.safeParse\(translation\.body\)/);
});
