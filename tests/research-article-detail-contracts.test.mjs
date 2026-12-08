import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Research article detail uses a compact responsive reading header", async () => {
  const page = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(page, /description=\{article\.excerpt\}\s+compact/);
  assert.match(page, /className="research-article__meta"/);
  assert.match(css, /\.research-article__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.research-article__meta-label\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.research-article__meta-item time,[\s\S]*?\.research-article__meta-item > span:last-child\s*\{[^}]*font-size:\s*12px;/);
});

test("Research article preserves canonical metadata, structured data and source provenance", async () => {
  const page = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  assert.match(page, /getPublishedArticleDetail/);
  assert.match(page, /canonicalPath/);
  assert.match(page, /indexable: article\.locale === locale/);
  assert.match(page, /\"@type\": \"Article\"/);
  assert.match(page, /citation: article\.sources\.map/);
  assert.match(page, /article\.sources\.map/);
  assert.match(page, /RichTextRenderer/);
  assert.match(page, /copy\.disclaimer/);
  assert.match(page, /notFound\(\)/);
});

test("published Article detail is covered by real-browser screenshots in both locale routes", async () => {
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.match(smoke, /name: "article-detail-fa", path: "\/research\/" \+ articleSlug/);
  assert.match(smoke, /name: "article-detail-en", path: "\/en\/research\/" \+ articleSlug/);
  assert.match(smoke, /articleSlug: createdDraft\.slug/);
  assert.match(smoke, /متن اصلی به زبان انگلیسی منتشر شده است/);
  assert.match(smoke, /const robotsMeta = page\.locator\('meta\[name="robots"\]'\)/);
  assert.match(smoke, /await robotsMeta\.count\(\)/);
  assert.match(smoke, /ARTICLE_ARCHIVED/);
});
