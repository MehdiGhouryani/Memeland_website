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

  assert.ok(picker.includes('placeholder={t("Title or publisher")}'));
  assert.ok(picker.includes("min-w-[190px] flex-1"));
  assert.ok(picker.includes('view: "picker"'));
  assert.ok(picker.includes('params.set("q", term)'));
  assert.ok(picker.includes('pageSize: "50"'));
  assert.ok(picker.includes("LOAD MORE SEARCH RESULTS"));
  assert.ok(picker.includes('"SHOW ALL {count} MATCHING SOURCES"'));
  assert.ok(picker.includes('"SHOW ALL {count} SOURCES"'));
  assert.ok(picker.includes('replace("{count}", String(visibleOptions.length))'));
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


test("source picker localizes visible controls and count templates", async () => {
  const picker = await readFile(join(root, "src/modules/content/source-reference-list.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/admin-messages.ts"), "utf8");
  for (const label of ["Title or publisher", "SEARCHING…", "SHOW ALL {count} SOURCES", "SHOW ALL {count} MATCHING SOURCES", "LOADING SOURCES…", "{count} source selected", "{count} sources selected", "Results for “{query}”. Selected sources remain visible."]) {
    assert.ok(picker.includes(label), label);
    assert.ok(messages.includes(JSON.stringify(label) + ":"), label);
  }
  assert.ok(picker.includes('t(loading === "search" ? "SEARCHING…" : "SEARCH")'));
  assert.ok(picker.includes('t(loading === "more" ? "LOADING SOURCES…"'));
});
