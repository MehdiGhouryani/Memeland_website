import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("all editorial forms share one beforeunload guard and project drafts are protected", async () => {
  const paths = [
    "src/modules/content/project-editor.tsx",
    "src/modules/content/article-editor.tsx",
    "src/modules/content/call-editor.tsx",
    "src/app/admin/sources/source-form.tsx",
    "src/app/admin/sources/[sourceReferenceId]/source-reference-metadata-form.tsx",
  ];
  const [guard, ...editors] = await Promise.all([
    readFile(join(root, "src/modules/content/use-unsaved-changes.ts"), "utf8"),
    ...paths.map((path) => readFile(join(root, path), "utf8")),
  ]);

  assert.equal((guard.match(/addEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.equal((guard.match(/removeEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.match(guard, /event\.preventDefault\(\)/);
  assert.match(guard, /event\.returnValue = ""/);
  assert.match(guard, /document\.addEventListener\("click", confirmInternalNavigation, true\)/);
  assert.match(guard, /window\.confirm\(translateAdminText\(locale, "You have unsaved changes\. Leave this page\?"\)\)/);
  assert.match(guard, /event\.stopImmediatePropagation\(\)/);

  for (const editor of editors) {
    assert.match(editor, /useUnsavedChanges\(\)/);
    assert.doesNotMatch(editor, /addEventListener\("beforeunload"/);
  }

  const [project, article, call, sources, sourceMetadata] = editors;
  assert.match(project, /event\.target\.type === "search"/);
  assert.match(project, /setDirty\(true\)/);
  assert.match(project, /setDirty\(false\)/);
  assert.match(project, /Unsaved changes\. Your project is not saved/);
  assert.match(article, /setDirty\(false\)/);
  assert.match(call, /setDirty\(false\)/);
  assert.match(sources, /setDirty\(false\)/);
  assert.match(sourceMetadata, /setDirty\(false\)/);
});
