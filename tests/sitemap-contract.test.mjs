import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const root = process.cwd();

test("Sitemap XML renderer escapes URL data and emits valid URLset and index documents", async () => {
  const source = await readFile(join(root, "src/lib/sitemap-xml.ts"), "utf8");
  const target = join(root, `.sitemap-xml-${randomUUID()}.mjs`);
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  await writeFile(target, js, { flag: "wx" });
  try {
    const { renderSitemapIndex, renderSitemapUrlset, sitemapXmlHeaders } =
      await import(pathToFileURL(target).href);

    const urlset = renderSitemapUrlset([{
      url: "https://example.test/en/research/a?x=1&y=<two>",
      lastModified: new Date("2026-12-09T12:30:00.000Z"),
    }]);
    assert.ok(urlset.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(urlset.includes("<urlset xmlns="));
    assert.ok(urlset.includes("https://example.test/en/research/a?x=1&amp;y=&lt;two&gt;"));
    assert.ok(urlset.includes("<lastmod>2026-12-09T12:30:00.000Z</lastmod>"));

    const index = renderSitemapIndex([
      "https://example.test/sitemap.xml",
      "https://example.test/sitemaps/articles-en/0.xml",
    ]);
    assert.ok(index.includes("<sitemapindex xmlns="));
    assert.equal((index.match(/<sitemap>/g) ?? []).length, 2);

    const headers = sitemapXmlHeaders();
    assert.equal(headers["Content-Type"], "application/xml; charset=utf-8");
    assert.ok(headers["Cache-Control"].includes("s-maxage=900"));
  } finally {
    await unlink(target).catch(() => undefined);
  }
});

test("sitemap partitions remain bounded, public-only, and locale-aware", async () => {
  const service = await readFile(join(root, "src/modules/content/sitemap-service.ts"), "utf8");
  const rootSitemap = await readFile(join(root, "src/app/sitemap.ts"), "utf8");
  const indexRoute = await readFile(join(root, "src/app/sitemap-index.xml/route.ts"), "utf8");
  const partitionRoute = await readFile(join(root, "src/app/sitemaps/[group]/[id]/route.ts"), "utf8");
  const robots = await readFile(join(root, "src/app/robots.ts"), "utf8");

  assert.ok(service.includes("SITEMAP_CHUNK_SIZE = 10_000"));
  assert.ok(service.includes("prisma.articleTranslation.count"));
  assert.ok(service.includes("prisma.projectTranslation.count"));
  assert.ok(service.includes("prisma.opportunityCall.count"));
  assert.ok(service.includes('visibility: "PUBLIC" as const'));
  assert.ok(service.includes('status: "PUBLISHED" as const'));
  assert.ok(service.includes('status: { not: "ARCHIVED" as const }'));
  assert.ok(service.includes("projectRisksSchema.safeParse(row.risks)"));
  assert.ok(service.includes("projectCatalystsSchema.safeParse(row.catalysts ?? [])"));
  assert.ok(service.includes("latestUpdateByProject"));
  assert.ok(service.includes("latestCallsByProject"));
  assert.ok(service.includes('translation.locale === parsedLocale.data'));
  assert.ok(service.includes('translation.locale === "en"'));
  assert.ok(service.includes("callEventTypeSchema.safeParse(event.eventType)"));
  assert.ok(service.includes("isValidCallDetail(row)"));
  assert.ok(!service.includes('visibility: "ALPHA_PLUS"'));

  assert.ok(rootSitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(rootSitemap.includes("lastModified.articles[locale]"));
  assert.ok(rootSitemap.includes("lastModified.projects[locale]"));
  assert.ok(rootSitemap.includes("lastModified.updates[locale]"));
  assert.ok(rootSitemap.includes('localizedEntry("/market", "en", lastModified.market)'));
  assert.ok(indexRoute.includes('new URL("/sitemap.xml", env.APP_URL)'));
  assert.ok(indexRoute.includes("getSitemapPartitions"));
  assert.ok(partitionRoute.includes("isSitemapPartitionGroup(group)"));
  assert.ok(partitionRoute.includes("getSitemapEntries"));
  assert.ok(partitionRoute.includes("X-Sitemap-Entries"));
  assert.ok(robots.includes('new URL("/sitemap-index.xml", env.APP_URL)'));
});
