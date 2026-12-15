import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();

async function loadContracts() {
  const sourcePath = join(root, "src/modules/content/contracts.ts");
  const tempPath = join(dirname(fileURLToPath(import.meta.url)), ".translation-contracts-" + randomUUID() + ".mjs");
  const source = (await readFile(sourcePath, "utf8")).replace(
    'import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/i18n/locales";',
    'const SUPPORTED_LOCALES = ["en", "fa"] as const; const DEFAULT_LOCALE = "fa" as const;',
  );
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  await writeFile(tempPath, output, { flag: "wx" });
  return {
    contracts: await import(pathToFileURL(tempPath).href),
    cleanup: () => unlink(tempPath).catch(() => undefined),
  };
}

test("content translation creation accepts only a supported target locale and no lifecycle injection", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    assert.deepEqual(contracts.contentTranslationCreateSchema.parse({ locale: "en" }), { locale: "en" });
    assert.deepEqual(contracts.contentTranslationCreateSchema.parse({ locale: "fa" }), { locale: "fa" });
    for (const invalid of [
      {},
      { locale: "nl" },
      { locale: "EN" },
      { locale: "fa", status: "PUBLISHED" },
      { locale: "fa", authorId: "attacker" },
      { locale: 1 },
    ]) {
      assert.equal(contracts.contentTranslationCreateSchema.safeParse(invalid).success, false);
    }
  } finally {
    await cleanup();
  }
});

test("Article versions can be linked before publication; Opportunity translation retains its published-source guard", async () => {
  const [articleService, projectService, articleRoute, projectRoute, button, articlePage, projectPage] = await Promise.all([
    readFile(join(root, "src/modules/content/article-service.ts"), "utf8"),
    readFile(join(root, "src/modules/content/project-service.ts"), "utf8"),
    readFile(join(root, "src/app/api/admin/articles/[translationId]/translations/route.ts"), "utf8"),
    readFile(join(root, "src/app/api/admin/projects/[translationId]/translations/route.ts"), "utf8"),
    readFile(join(root, "src/modules/content/create-translation-button.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/articles/[translationId]/page.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/projects/[translationId]/page.tsx"), "utf8"),
  ]);

  for (const [service, functionName, actionName] of [
    [articleService, "createArticleTranslationDraft", "ARTICLE_TRANSLATION_DRAFT_CREATED"],
    [projectService, "createProjectTranslationDraft", "PROJECT_TRANSLATION_DRAFT_CREATED"],
  ]) {
    assert.ok(service.includes(`export async function ${functionName}`));
    assert.ok(service.includes('source.status !== "PUBLISHED"'));
    assert.ok(service.includes("status: \"DRAFT\""));
    assert.ok(service.includes("sourceTranslationId: source.id"));
    assert.ok(service.includes(actionName));
    assert.ok(service.includes("contentTranslationCreateSchema.parse(input)"));
  }
  assert.ok(articleService.includes("assertCategoryAndSources(tx, source.categoryId, parsed.locale, sourceReferenceIds)"));
  assert.ok(projectService.includes("assertProjectParentAccess(tx, translationId, actor)"));
  assert.ok(projectService.includes("assertSources(tx, sourceReferenceIds)"));
  assert.ok(articleRoute.includes("createArticleTranslationDraft"));
  assert.ok(projectRoute.includes("createProjectTranslationDraft"));
  assert.ok(button.includes("/api/admin/"));
  assert.ok(button.includes("router.push"));
  assert.ok(articlePage.includes("LANGUAGE VERSIONS"));
  assert.ok(projectPage.includes("LANGUAGE VERSIONS"));
  assert.ok(articleService.includes('source.status !== "PUBLISHED" && source.status !== "DRAFT"'));
  assert.ok(projectService.includes('source.status !== "PUBLISHED"'));
});


test("Article creation chooses content locale and locale-specific categories independently of Admin locale", async () => {
  const editor = await readFile(join(root, "src/modules/content/article-editor.tsx"), "utf8");
  const page = await readFile(join(root, "src/app/admin/articles/new/page.tsx"), "utf8");
  assert.ok(editor.includes('id="article-content-language"'));
  assert.ok(editor.includes('disabled={Boolean(initial)}'));
  assert.ok(editor.includes('categoriesByLocale?.[locale]'));
  assert.ok(editor.includes('...(initial ? {} : { locale })'));
  assert.ok(page.includes('listArticleCategories("fa")'));
  assert.ok(page.includes('listArticleCategories("en")'));
});
