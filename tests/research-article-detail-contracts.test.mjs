import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Research article template uses a compact responsive reading header", async () => {
  const template = await readFile(join(root, "src/components/research-article-template.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(template, /description=\{article\.excerpt\}\s+compact/);
  assert.match(template, /className="research-article__meta"/);
  assert.match(css, /\.research-article__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.research-article__meta-label\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.research-article__meta-item time,[\s\S]*?\.research-article__meta-item > span:last-child\s*\{[^}]*font-size:\s*12px;/);
});

test("Research article route keeps canonical metadata and structured data while template renders content and provenance", async () => {
  const page = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  const template = await readFile(join(root, "src/components/research-article-template.tsx"), "utf8");
  assert.match(page, /getPublishedArticleDetail/);
  assert.match(page, /canonicalPath/);
  assert.ok(page.includes("isMatchingLocale = article.locale === locale"));
  assert.match(page, /indexable: isMatchingLocale/);
  assert.match(page, /\"@type\": \"Article\"/);
  assert.match(page, /citation: article\.sources\.map/);
  assert.match(page, /<ResearchArticleTemplate article=\{article\} locale=\{locale\}/);
  assert.match(template, /article\.sources\.map/);
  assert.match(template, /RichTextRenderer/);
  assert.match(template, /copy\.disclaimer/);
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
