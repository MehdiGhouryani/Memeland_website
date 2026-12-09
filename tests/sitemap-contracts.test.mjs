import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) { return readFile(join(root, path), "utf8"); }

test("sitemap index and XML partitions stay bounded and crawl only canonical public routes", async () => {
  const robots = await source("src/app/robots.ts");
  const rootSitemap = await source("src/app/sitemap.ts");
  const indexRoute = await source("src/app/sitemap-index.xml/route.ts");
  const partitionRoute = await source("src/app/sitemaps/[group]/[id]/route.ts");
  const service = await source("src/modules/content/sitemap-service.ts");

  assert.match(robots, /sitemap: new URL\("\/sitemap-index\.xml", env\.APP_URL\)/);
  assert.match(rootSitemap, /localizedEntry\("\/research", locale, articleDate\)/);
  assert.match(rootSitemap, /localizedEntry\("\/projects", locale, projectDate\)/);
  assert.match(rootSitemap, /localizedEntry\("\/updates", locale, updatesDate\)/);
  assert.match(rootSitemap, /localizedEntry\("\/market", "en", lastModified\.market\)/);
  assert.match(rootSitemap, /revalidate = 900/);
  assert.doesNotMatch(rootSitemap, /while\s*\(/);
  assert.match(indexRoute, /getSitemapPartitions/);
  assert.match(indexRoute, /renderSitemapIndex/);
  assert.match(partitionRoute, /getSitemapEntries/);
  assert.match(partitionRoute, /X-Sitemap-Entries/);
  assert.match(partitionRoute, /Server-Timing/);
  assert.match(partitionRoute, /durationMs > 3_000/);

  assert.match(service, /SITEMAP_CHUNK_SIZE = 10_000/);
  assert.match(service, /Math\.ceil\(count \/ SITEMAP_CHUNK_SIZE\)/);
  assert.match(service, /skip,\s*take: SITEMAP_CHUNK_SIZE/);
  assert.match(service, /status: "PUBLISHED"/);
  assert.match(service, /visibility: "PUBLIC"/);
  assert.match(service, /publishedAt: \{ not: null \}/);
  assert.doesNotMatch(service, /updatedAt/);
  assert.doesNotMatch(service, /"ALPHA_PLUS"/);
});

test("Article and Opportunity lastmod reflects public content only", async () => {
  const service = await source("src/modules/content/sitemap-service.ts");
  assert.match(service, /absoluteLocalizedUrl\("\/research\/" \+ row\.slug/);
  assert.match(service, /lastModified: row\.publishedAt/);
  assert.match(service, /projectUpdateTranslation\.findMany/);
  assert.match(service, /latestUpdateByProject/);
  assert.match(service, /translation\.locale === parsedLocale\.data/);
  assert.match(service, /translations\.find\(\(translation\) => translation\.locale === "en"\)/);
  assert.match(service, /latestCallsByProject/);
  assert.match(service, /displayedCallCount/);
  assert.match(service, /count >= 6/);
  assert.match(service, /lastModified = maxDate\(lastModified, latestUpdateByProject\.get\(row\.projectId\)\)/);
  assert.match(service, /lastModified = maxDate\(lastModified, latestCallsByProject\.get\(row\.projectId\)\)/);
  assert.match(service, /richTextDocumentSchema\.safeParse\(selected\.body\)/);
});

test("Public Call sitemap lastmod follows the latest valid public event, not internal timestamps", async () => {
  const service = await source("src/modules/content/sitemap-service.ts");
  const xml = await source("src/lib/sitemap-xml.ts");

  assert.match(service, /visibility: "PUBLIC" as const/);
  assert.match(service, /callEventTypeSchema\.safeParse\(event\.eventType\)/);
  assert.match(service, /richTextDocumentSchema\.safeParse\(event\.body\)/);
  assert.match(service, /lastModified = maxDate\(lastModified, event\.occurredAt\)/);
  assert.match(service, /orderBy: \[\{ occurredAt: "desc" \}, \{ id: "desc" \}\]/);
  assert.match(service, /take: 10/);
  assert.match(xml, /replaceAll\("&", "&amp;"\)/);
  assert.match(xml, /<lastmod>/);
  assert.match(xml, /s-maxage=900/);
});

test("Sitemap XML helpers escape values and emit a valid index envelope", async () => {
  const xml = await source("src/lib/sitemap-xml.ts");
  assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(xml, /<sitemapindex xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(xml, /replaceAll\("<", "&lt;"\)/);
  assert.match(xml, /replaceAll\("'", "&apos;"\)/);
  assert.match(xml, /application\/xml; charset=utf-8/);
});
