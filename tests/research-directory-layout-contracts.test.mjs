import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Research directory uses a compact header and preserves its published-only article feed", async () => {
  const page = await readFile(join(root, "src/app/research/page.tsx"), "utf8");
  assert.match(page, /description=\{copy\.description\}\s+compact/);
  assert.match(page, /getPublishedArticleSummaries\(\{ locale, page: pageNumber, pageSize: 24 \}\)/);
  assert.match(page, /page\.items\.length === 0 && pageNumber === 1/);
  assert.match(page, /localizePathname\("\/research\/" \+ article\.slug, locale\)/);
});

test("Research keeps a centered single article and readable listing metadata", async () => {
  const page = await readFile(join(root, "src/app/research/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(page, /page\.items\.length === 1 \? " research-card-grid--single" : ""/);
  assert.match(css, /\.research-card-grid--single\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*\}/s);
  assert.match(css, /\.research-card-grid--single\s+\.research-card\s*\{[^}]*width:\s*min\(100%,\s*620px\);[^}]*justify-self:\s*center;/s);
  assert.match(css, /\.research-card__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.research-card__excerpt\s*\{[^}]*font-size:\s*13px;/);
  assert.match(css, /\.research-card__footer\s*\{[^}]*font-size:\s*12px;/);
});
