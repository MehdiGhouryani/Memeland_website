import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("source evidence lists search and paginate the full library while retaining selected references", async () => {
  const [picker, project, article, call, articleNew, callNew, articleEdit, callEdit, projectUpdateEdit] = await Promise.all([
    readFile(join(root, "src/modules/content/source-reference-list.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/project-editor.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/article-editor.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/call-editor.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/articles/new/page.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/calls/new/page.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/articles/[translationId]/edit/page.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/calls/[callId]/edit/page.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/project-updates/[translationId]/edit/page.tsx"), "utf8"),
  ]);

  assert.ok(picker.includes('placeholder="Title or publisher"'));
  assert.ok(picker.includes("min-w-[190px] flex-1"));
  assert.ok(picker.includes('view: "picker"'));
  assert.ok(picker.includes('params.set("q", term)'));
  assert.ok(picker.includes('pageSize: "50"'));
  assert.ok(picker.includes("LOAD MORE SEARCH RESULTS"));
  assert.ok(picker.includes("SHOW ALL {visibleOptions.length}"));
  assert.ok(picker.includes("No sources match this search"));
  assert.ok(picker.includes("selectedIds.includes(source.id)"));
  assert.ok(picker.includes("setAvailableSources((current) => mergeSources(current, [selectedSource]))"));
  assert.ok(project.includes("hasMore={hasMore}"));
  assert.ok(article.includes("sourcesHasMore = false"));
  assert.ok(call.includes("sourcesHasMore = false"));
  assert.ok(articleNew.includes("sourcesHasMore={sourcePage.hasMore}"));
  assert.ok(callNew.includes("sourcesHasMore={sources.hasMore}"));
  assert.ok(articleEdit.includes("for (const source of article.sources)"));
  assert.ok(callEdit.includes("for (const source of call.sources)"));
  assert.ok(projectUpdateEdit.includes("for (const source of update.sources)"));
  for (const editor of [project, article, call]) {
    assert.ok(editor.includes("SourceReferenceList"));
  }
});
