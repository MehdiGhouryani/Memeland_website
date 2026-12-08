import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Updates directory uses a compact header and preserves its published-only feed", async () => {
  const page = await readFile(join(root, "src/app/updates/page.tsx"), "utf8");
  assert.match(page, /description=\{copy\.description\}\s+compact/);
  assert.match(page, /getPublishedProjectUpdateSummaries\(query\)/);
  assert.match(page, /updates\.items\.length === 0/);
  assert.match(page, /groupUpdatesByDay\(updates\.items\)/);
});

test("Updates feed author, project identity, content and navigation metadata stay readable", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(css, /\.updates-entry__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.updates-entry__project-type\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.updates-entry__project\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.updates-entry__project span\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.updates-entry__body\s*\{[^}]*font-size:\s*13px;/);
  assert.match(css, /\.updates-entry__footer a\s*\{[^}]*font-size:\s*12px;/);
});
