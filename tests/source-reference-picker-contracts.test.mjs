import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("source evidence lists are searchable and collapsed by default without hiding selected references", async () => {
  const [picker, project, article, call] = await Promise.all([
    readFile(join(root, "src/modules/content/source-reference-list.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/project-editor.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/article-editor.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/call-editor.tsx"), "utf8"),
  ]);

  assert.match(picker, /Search by title or publisher/);
  assert.ok(picker.includes("${source.title} ${source.publisher"));
  assert.match(picker, /unselectedSources\.slice\(0, Math\.max\(0, 8 - selectedSources\.length\)\)/);
  assert.match(picker, /SHOW ALL \{matchingSources\.length\} SOURCES/);
  assert.match(picker, /SHOW FEWER/);
  assert.match(picker, /No sources match this search/);
  assert.match(picker, /selectedIds\.includes\(source\.id\)/);
  for (const editor of [project, article, call]) {
    assert.match(editor, /SourceReferenceList/);
  }
});
