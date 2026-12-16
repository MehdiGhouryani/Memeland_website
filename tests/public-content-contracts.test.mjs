import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("public DAL keeps implementation DTO types private and preserves consumed Call contracts", async () => {
  const contentDal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const callDal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");

  for (const name of [
    "PublicSourceSummary", "PublicArticleSummary", "PublicArticleDetail",
    "PublicProjectSummary", "PublicContentPage", "PublicProjectUpdate",
    "PublicProjectUpdateSummary", "PublicProjectDetail",
  ]) {
    assert.doesNotMatch(contentDal, new RegExp("^export type " + name + "\\b", "m"), name);
  }
  for (const name of ["PublicCallSource", "PublicCallEvent", "PublicCallPage"]) {
    assert.doesNotMatch(callDal, new RegExp("^export type " + name + "\\b", "m"), name);
  }

  assert.match(callDal, /^export type PublicCallSummary/m);
  assert.match(callDal, /^export type PublicCallDetail/m);
  assert.match(contentDal, /^export async function getPublishedArticleSummaries/m);
  assert.match(contentDal, /^export async function getPublishedProjectSummaries/m);
  assert.match(contentDal, /^export async function getPublishedProjectUpdateSummaries/m);
  assert.match(callDal, /^export async function getPublishedCallSummaries/m);
  assert.match(callDal, /^export async function getAlphaPlusCallSummaries/m);
});

test("public article list and detail DAL are strictly publication-gated", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  assert.ok((dal.match(/status: "PUBLISHED"/g) ?? []).length >= 3);
  assert.ok((dal.match(/publishedAt: \{ not: null \}/g) ?? []).length >= 3);
  assert.ok(dal.includes("richTextDocumentSchema.safeParse(row.body)"));
  assert.ok(dal.includes("export async function getPublishedArticleDetail"));
  assert.ok(dal.includes("export async function getPublishedProjectDetail"));
  assert.ok(dal.includes("projectRisksSchema.safeParse(row.risks)"));
  assert.ok(dal.includes("publicContentSlugQuerySchema.parse(input)"));
});

test("public article route delegates rendering to the shared template after publication-gated DAL lookup", async () => {
  const page = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  const template = await readFile(join(root, "src/components/research-article-template.tsx"), "utf8");
  assert.ok(page.includes("getPublishedArticleDetail"));
  assert.ok(page.includes("if (!article) notFound()"));
  assert.ok(page.includes('type: "article"'));
  assert.ok(page.includes('"@type": "Article"'));
  assert.ok(page.includes("citation: article.sources.map"));
  assert.ok(page.includes("<JsonLd data={structuredData} />"));
  assert.ok(page.includes("<ResearchArticleTemplate article={article} locale={locale}"));
  assert.ok(template.includes("<RichTextRenderer document={article.body}"));
});

test("public sitemap partitions only published and renderable Article and Opportunity details", async () => {
  const sitemap = await readFile(join(root, "src/app/sitemap.ts"), "utf8");
  const service = await readFile(join(root, "src/modules/content/sitemap-service.ts"), "utf8");
  const indexRoute = await readFile(join(root, "src/app/sitemap-index.xml/route.ts"), "utf8");

  assert.ok(sitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(sitemap.includes("lastModified.articles[locale]"));
  assert.ok(sitemap.includes("lastModified.projects[locale]"));
  assert.ok(service.includes('status: "PUBLISHED"'));
  assert.ok(service.includes('category: { translations: { some: { locale } } }'));
  assert.ok(service.includes("richTextDocumentSchema.safeParse(row.body)"));
  assert.ok(service.includes('absoluteLocalizedUrl("/research/" + row.slug, parsedLocale.data)'));
  assert.ok(service.includes('absoluteLocalizedUrl("/projects/" + row.slug, parsedLocale.data)'));
  assert.ok(service.includes("projectRisksSchema.safeParse(row.risks)"));
  assert.ok(service.includes("projectCatalystsSchema.safeParse(row.catalysts ?? [])"));
  assert.ok(service.includes("latestUpdateByProject"));
  assert.ok(service.includes("latestCallsByProject"));
  assert.ok(indexRoute.includes("getSitemapPartitions"));
});

test("Article category translations are locale-specific, Owner-managed and audited", async () => {
  const contracts = await readFile(join(root, "src/modules/content/contracts.ts"), "utf8");
  const service = await readFile(join(root, "src/modules/content/article-service.ts"), "utf8");
  const page = await readFile(join(root, "src/app/admin/articles/categories/page.tsx"), "utf8");
  const form = await readFile(join(root, "src/app/admin/articles/categories/category-translation-form.tsx"), "utf8");
  const route = await readFile(join(root, "src/app/api/admin/articles/categories/[categoryId]/translations/route.ts"), "utf8");

  assert.ok(contracts.includes("articleCategoryTranslationCreateSchema"));
  assert.ok(service.includes("export async function listAdminArticleCategories"));
  assert.ok(service.includes("export async function createArticleCategoryTranslation"));
  assert.ok(service.includes("ARTICLE_CATEGORY_TRANSLATION_CREATED"));
  assert.ok(service.includes('actor.role !== "OWNER"'));
  assert.ok(service.includes("This Article category already has a translation for the selected language."));
  assert.ok(service.includes("Another Article category already uses this URL slug in the selected language."));
  assert.ok(page.includes("listAdminArticleCategories"));
  assert.ok(page.includes("ArticleCategoryTranslationForm"));
  assert.ok(page.includes("Category translations"));
  assert.ok(form.includes("/api/admin/articles/categories/"));
  assert.ok(form.includes("router.refresh"));
  assert.ok(route.includes("createArticleCategoryTranslation"));
  assert.ok(route.includes("export async function POST"));
});

test("Source Library search is bounded and usage discovery is author-scoped", async () => {
  const contracts = await readFile(join(root, "src/modules/content/contracts.ts"), "utf8");
  const service = await readFile(join(root, "src/modules/content/source-reference-service.ts"), "utf8");
  const page = await readFile(join(root, "src/app/admin/sources/page.tsx"), "utf8");
  const detail = await readFile(join(root, "src/app/admin/sources/[sourceReferenceId]/page.tsx"), "utf8");
  const route = await readFile(join(root, "src/app/api/admin/sources/route.ts"), "utf8");
  const updateRoute = await readFile(join(root, "src/app/api/admin/sources/[sourceReferenceId]/route.ts"), "utf8");

  assert.match(contracts, /sourceReferenceListQuerySchema[\s\S]*q: adminContentSearchSchema/);
  assert.ok(service.includes("export async function updateSourceReference"));
  assert.ok(service.includes('actor.role !== "OWNER"'));
  assert.ok(service.includes('"SOURCE_REFERENCE_UPDATED"'));
  assert.ok(service.includes("changedFields"));
  assert.ok(service.includes("retrievedAt: source.retrievedAt.toISOString()"));
  assert.ok(contracts.includes("Provide at least one Source metadata field"));
  assert.ok(detail.includes("SourceReferenceMetadataForm"));
  assert.ok(detail.includes('adminUser.role === "OWNER"'));
  assert.match(contracts, /sourceReferenceUpdateSchema[\s\S]*canonicalUrl: publicSourceUrlSchema\.optional\(\)/);
  assert.ok(service.includes("export async function getAdminSourceReference"));
  assert.ok(service.includes('requireAdminPermission("articles", "readPrivate")'));
  assert.ok(service.includes('translation: { authorId: actor.id }'));
  assert.match(service, /const ownCall = actor\.role === "OWNER"[\s\S]*authorId: actor\.id, visibility: "PUBLIC"/);
  assert.ok(service.includes('performanceRecord: { createdById: actor.id }'));
  assert.ok(service.includes("projectUpdateTranslationSource"));
  assert.ok(service.includes("opportunityCallSource"));
  assert.ok(page.includes('name="q"'));
  assert.ok(page.includes("source.usage.total"));
  assert.ok(page.includes("/admin/sources/"));
  assert.ok(detail.includes("getAdminSourceReference"));
  assert.ok(detail.includes("noarchive: true"));
  assert.ok(service.includes("/admin/project-updates/"));
  assert.ok(route.includes('q: params.get("q") ?? undefined'));
  assert.ok(updateRoute.includes("updateSourceReference"));
  assert.ok(updateRoute.includes("export async function PATCH"));
});

test("Source usage sections use independent stable cursors and exact role-scoped counts", async () => {
  const service = await readFile(join(root, "src/modules/content/source-reference-service.ts"), "utf8");
  const usageStart = service.indexOf("const SOURCE_USAGE_PAGE_SIZE = 25;");
  const usageEnd = service.indexOf("\nexport async function updateSourceReference", usageStart);
  assert.ok(usageStart >= 0 && usageEnd > usageStart, "Source usage service block should be identifiable");
  const usageService = service.slice(usageStart, usageEnd);
  const detail = await readFile(join(root, "src/app/admin/sources/[sourceReferenceId]/page.tsx"), "utf8");

  assert.ok(usageService.includes("SOURCE_USAGE_PAGE_SIZE = 25"));
  for (const cursor of ["articlesCursor", "opportunitiesCursor", "updatesCursor", "callsCursor", "performanceCursor"]) {
    assert.ok(service.includes(cursor), "missing service cursor " + cursor);
    assert.ok(detail.includes(cursor), "missing route cursor " + cursor);
  }
  assert.match(service, /decodeSourceUsageCursor\(requestedCursors\.articlesCursor, sourceReferenceId, "articles"\)/);
  assert.match(service, /decodeSourceUsageCursor\(requestedCursors\.callsCursor, sourceReferenceId, "calls"\)/);
  assert.ok(service.includes("!/^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$/.test(value)"));
  assert.match(service, /createHmac\("sha256", SOURCE_USAGE_CURSOR_SECRET\)/);
  assert.match(service, /timingSafeEqual\(actualSignature, expectedSignature\)/);
  assert.match(service, /const \[payload, suppliedSignature\] = value.split\("\."\)/);
  assert.match(service, /return payload \+ "\." \+ signature/);
  assert.match(service, /cursor\.sourceReferenceId !== sourceReferenceId/);
  assert.match(service, /cursor\.group !== group/);
  assert.match(service, /cursor\.direction !== "after" && cursor\.direction !== "before"/);
  assert.match(service, /cursor\.updatedAt !== undefined|timestamp\.toISOString\(\) !== cursor\.updatedAt/);
  assert.match(usageService, /async function sourceUsageCursorIds/);
  assert.match(usageService, /record\."updatedAt" < \?/);
  assert.match(usageService, /record\."updatedAt" = \?/);
  assert.match(usageService, /record\."updatedAt" > \?/);
  assert.match(usageService, /record\."id" > \?/);
  assert.match(usageService, /record\."id" < \?/);
  assert.match(usageService, /cursor\.updatedAt\.toISOString\(\)/);
  assert.match(usageService, /prisma\.\$queryRawUnsafe<Array<\{ id: string \}>>\(query, \.\.\.values\)/);
  assert.match(usageService, /INNER JOIN/);
  assert.match(usageService, /LIMIT \?/);
  assert.match(usageService, /authorColumn: "authorId"/);
  assert.match(usageService, /publicOnlyForNonOwner: true/);
  assert.doesNotMatch(usageService, /sourceUsageCursorWhere/);
  assert.match(service, /cursors\.articles[\s\S]*?articleCursorRecord\?\.updatedAt\.toISOString\(\)/);
  assert.match(service, /cursors\.calls[\s\S]*?callCursorRecord\?\.updatedAt\.toISOString\(\)/);
  assert.doesNotMatch(usageService, /\bskip:\s*\(\d|\bskip:\s*\(query\./, "Source usage must not use offset/skip pagination");
  const normalizedUsageService = service.replace(/\s+/g, " ");
  for (const group of ["articles", "opportunities", "updates", "calls", "performance"]) {
    const expectedOrder = `orderBy: cursors.${group}?.direction === "before" ? [{ updatedAt: "asc" }, { id: "desc" }] : [{ updatedAt: "desc" }, { id: "asc" }]`;
    assert.ok(normalizedUsageService.includes(expectedOrder), "the " + group + " query must use the stable updatedAt/id keyset order");
  }

  for (const model of [
    "articleTranslation",
    "projectTranslation",
    "projectUpdateTranslation",
    "opportunityCall",
    "performanceRecord",
  ]) {
    assert.match(service, new RegExp("prisma\\." + model + "\\.(?:findMany|count)\\("));
  }
  assert.equal((service.match(/sources: \{ some: \{ sourceReferenceId \} \}/g) ?? []).length, 5,
    "each content model must be scoped through its own Source relation before cursor filtering");
  for (const total of ["articleTotal", "projectTotal", "updateTotal", "callTotal", "performanceTotal"]) {
    assert.ok(service.includes(total), "missing exact visible usage count " + total);
  }
  assert.match(service, /const ownTranslation = actor\.role === "OWNER" \? \{\} : \{ authorId: actor\.id \}/);
  assert.match(service, /authorId: actor\.id, visibility: "PUBLIC"/);
  assert.match(service, /performanceVisible = actor\.role !== "EDITOR"/);
  assert.match(service, /const performanceVisibilityWhere: Prisma\.PerformanceRecordWhereInput/);

  assert.match(detail, /sourceUsageCursorHref/);
  assert.match(detail, /const nextCursors = \{ \.\.\.cursors, \[group\.cursorParam\]: cursor \?\? undefined \}/);
  assert.match(detail, /hasPrevious/);
  assert.match(detail, /hasNext/);
  assert.match(detail, /previousCursor/);
  assert.match(detail, /nextCursor/);
  assert.match(detail, /totalCount\.toLocaleString/);
  assert.match(detail, /rel="prev"/);
  assert.match(detail, /rel="next"/);
});

test("admin content UI uses protected API routes and contains no direct database writes", async () => {
  const editor = await readFile(join(root, "src/modules/content/article-editor.tsx"), "utf8");
  const sourcePage = await readFile(join(root, "src/app/admin/sources/page.tsx"), "utf8");
  const sourceForm = await readFile(join(root, "src/app/admin/sources/source-form.tsx"), "utf8");
  const categoriesPage = await readFile(join(root, "src/app/admin/articles/categories/page.tsx"), "utf8");
  assert.ok(editor.includes("/api/admin/articles"));
  assert.ok(editor.includes("/admin/sources"));
  assert.ok(sourceForm.includes("/api/admin/sources"));
  assert.ok(sourcePage.includes("listAdminSourceReferences"));
  assert.ok(categoriesPage.includes("adminUser.role !== \"OWNER\""));
  assert.doesNotMatch(editor, /process\.env|better-sqlite3|PrismaClient/);
});


test("public and Alpha Plus Calls use separate server-side visibility gates", async () => {
  const page = await readFile(join(root, "src/app/market/page.tsx"), "utf8");
  const dal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");
  const view = await readFile(join(root, "src/modules/calls/call-directory-view.tsx"), "utf8");
  const brand = await readFile(join(root, "src/components/brand-mark.tsx"), "utf8");
  const header = await readFile(join(root, "src/components/site-header.tsx"), "utf8");
  const footer = await readFile(join(root, "src/components/site-footer.tsx"), "utf8");
  const adminLogin = await readFile(join(root, "src/app/admin/login/page.tsx"), "utf8");
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const brandEmptyState = await readFile(join(root, "src/components/brand-empty-state.tsx"), "utf8");
  const rootLayout = await readFile(join(root, "src/app/layout.tsx"), "utf8");
  const detail = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const emblem = await readFile(join(root, "public/brand/memeland-emblem.webp"));
  const heroArtwork = await readFile(join(root, "public/brand/memeland-hero-frog.webp"));
  const browserSmoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");

  assert.ok(page.includes("getPublishedCallSummaries"));
  assert.ok(page.includes("getAlphaPlusCallSummaries"));
  assert.ok(page.includes('channel === "ALPHA_PLUS" && member?.hasAlphaPlus'));
  assert.ok(page.includes('robots: { index: false, follow: false }'));
  assert.ok(page.includes("getCurrentMember"));
  assert.ok(page.includes("memberState={memberState}"));
  assert.ok(page.includes("alphaPlusCalls={alphaPlusCalls?.items ?? []}"));
  assert.ok(dal.includes('visibility: "PUBLIC"'));
  assert.ok(dal.includes('loadPublishedCallSummaries(\n    "PUBLIC"'));
  assert.ok(dal.includes('loadPublishedCallSummaries(\n    "ALPHA_PLUS"'));
  assert.ok(dal.includes("await requireAlphaPlusMember()"));
  assert.ok(dal.includes('loadPublishedCallDetail(query.slug, "ALPHA_PLUS")'));
  assert.ok(view.includes("export function CallAudienceTabs"));
  assert.ok(view.includes('aria-current={channel === "PUBLIC" ? "page" : undefined}'));
  assert.ok(view.includes('aria-current={channel === "ALPHA_PLUS" ? "page" : undefined}'));
  assert.ok(page.includes("<CallAudienceTabs"));
  assert.ok(page.indexOf("<CallAudienceTabs") < page.indexOf('<div className="call-tools">'));
  assert.match(css, /\.market-controls\s*\{\s*display:\s*grid;\s*justify-items:\s*start;\s*gap:\s*12px;\s*\}/);
  assert.ok(view.includes("messages.memberOnly"));
  assert.ok(view.includes('<BrandMark className="call-locked-panel__icon" />'));
  assert.ok(brand.includes('className={classes}'));
  assert.doesNotMatch(brand, /next\/image|<Image/);
  assert.match(css, /\.brand-mark\s*\{[^}]*background-image:\s*url\("\/brand\/memeland-emblem\.webp"\);[^}]*background-size:\s*contain;/s);
  assert.ok(header.includes("<BrandMark />"));
  assert.ok(footer.includes("<BrandMark />"));
  assert.ok(adminLogin.includes("<BrandMark />"));
  assert.ok(home.includes('src="/brand/memeland-hero-frog.webp"'));
  assert.ok(home.includes("home-hero__signature-image"));
  assert.ok(home.includes("latestUpdates.items.length > 0"));
  assert.doesNotMatch(home, /BrandEmptyState/);
  assert.ok(brandEmptyState.includes("<BrandMark"));
  assert.ok(brandEmptyState.includes("brand-empty-state__emblem"));
  assert.doesNotMatch(brandEmptyState, /frog|mascot/i);
  for (const route of [
    "src/app/research/page.tsx",
    "src/app/projects/page.tsx",
    "src/app/updates/page.tsx",
    "src/modules/calls/call-directory-view.tsx",
  ]) {
    const routeSource = await readFile(join(root, route), "utf8");
    assert.ok(routeSource.includes("<BrandEmptyState"), "missing shared branded empty state in " + route);
  }
  assert.ok(rootLayout.includes('url: "/brand/memeland-emblem.webp"'));
  assert.equal(emblem.toString("ascii", 0, 4), "RIFF");
  assert.equal(emblem.toString("ascii", 8, 12), "WEBP");
  assert.equal(heroArtwork.toString("ascii", 0, 4), "RIFF");
  assert.equal(heroArtwork.toString("ascii", 8, 12), "WEBP");
  assert.ok(emblem.length > 4_000 && emblem.length < 20_000);
  assert.ok(heroArtwork.length > 20_000 && heroArtwork.length < 32_000);
  await assert.rejects(readFile(join(root, "public/brand/memeland-emblem.svg")));
  await assert.rejects(readFile(join(root, "public/brand/memeland-frog-mascot.svg")));
  assert.ok(browserSmoke.includes("image.naturalWidth > 0 && image.naturalHeight > 0"));
  assert.ok(browserSmoke.includes("heroImage.naturalWidth > 0 && heroImage.naturalHeight > 0"));
  assert.ok(!browserSmoke.includes("naturalWidth === 64"));
  assert.ok(view.includes('memberState === "vip"'));
  assert.ok(view.includes("/member/login"));
  assert.ok(!view.includes("invalidationRule"));
  assert.ok(!view.includes("targetLevels"));
  assert.ok(detail.includes("getAlphaPlusCallDetail"));
  assert.ok(detail.includes("getCurrentMember"));
  assert.ok(detail.includes('if (isAlphaPlus)'));
  assert.ok(detail.includes('robots: { index: false, follow: false }'));
  assert.ok(detail.includes('indexable: locale === "en"'));
  assert.ok(detail.includes("!isAlphaPlus ? <JsonLd"));
});




test("Market uses a compact product header while preserving shared PageFrame defaults", async () => {
  const market = await readFile(join(root, "src/app/market/page.tsx"), "utf8");
  const frame = await readFile(join(root, "src/components/page-frame.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(market, /description=\{copy\.description\} compact/);
  assert.match(frame, /compact\?: boolean/);
  assert.match(frame, /page-intro--compact/);
  assert.match(css, /\.page-intro--compact \.display/);
  assert.match(css, /@media \(max-width: 600px\)[\s\S]*\.page-intro--compact/);
  assert.match(css, /html\[dir="rtl"\] \.page-intro--market \.display\s*\{\s*font-size: clamp\(30px, 7\.8vw, 36px\);\s*line-height: 1\.3;/s);
});

test("Call filters are validated and applied by the public server-side DAL", async () => {
  const contracts = await readFile(join(root, "src/modules/content/call-contracts.ts"), "utf8");
  const dal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");
  const page = await readFile(join(root, "src/app/market/page.tsx"), "utf8");

  assert.ok(contracts.includes("symbol: z.string()"));
  assert.ok(contracts.includes("horizon: callHorizonSchema.optional()"));
  assert.ok(contracts.includes("riskLevel: callRiskLevelSchema.optional()"));
  assert.ok(dal.includes("...(horizon ? { horizon } : {})"));
  assert.ok(dal.includes("...(riskLevel ? { riskLevel } : {})"));
  assert.ok(dal.includes("...(symbol ? { symbol } : {})"));
  assert.ok(page.includes('name="symbol"'));
  assert.ok(page.includes('name="horizon"'));
  assert.ok(page.includes('name="riskLevel"'));
  assert.ok(page.includes('action={localizePathname("/market", locale)} method="get"'));
  assert.ok(page.includes('name="channel"'));
  assert.ok(page.includes("activeCalls.hasMore"));
  assert.ok(page.includes('marketHref(query, 1, "PUBLIC", locale)'));
  assert.ok(page.includes('marketHref(query, 1, "ALPHA_PLUS", locale)'));
});


test("Opportunity filters are validated and applied by the published-only server DAL", async () => {
  const contracts = await readFile(join(root, "src/modules/content/project-contracts.ts"), "utf8");
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const page = await readFile(join(root, "src/app/projects/page.tsx"), "utf8");

  assert.ok(contracts.includes("publicOpportunityListQuerySchema"));
  assert.ok(dal.includes("publicOpportunityListQuerySchema.parse(input)"));
  assert.ok(dal.includes("...(opportunityType ? { opportunityType } : {})"));
  assert.ok(dal.includes("...(symbol ? { symbol } : {})"));
  assert.ok(page.includes('name="type"'));
  assert.ok(page.includes('name="symbol"'));
  assert.ok(page.includes('action={path} method="get"'));
  assert.ok(page.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(page.includes("parsedQuery.success && !hasFilters && query.page === 1"));
  assert.ok(page.includes("projects.hasMore"));
});


test("public Updates archive exposes only published updates for published parent Opportunities", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const page = await readFile(join(root, "src/app/updates/page.tsx"), "utf8");
  const updateEntry = await readFile(join(root, "src/components/opportunity-update-entry.tsx"), "utf8");
  const projectDetail = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  const sitemap = await readFile(join(root, "src/app/sitemap.ts"), "utf8");
  const sitemapService = await readFile(join(root, "src/modules/content/sitemap-service.ts"), "utf8");

  assert.ok(dal.includes("export async function getPublishedProjectUpdateSummaries"));
  assert.ok(dal.includes("prisma.projectUpdateTranslation.findMany"));
  assert.ok(dal.includes('status: "PUBLISHED"'));
  assert.ok(dal.includes('publishedAt: { not: null }'));
  assert.ok(dal.includes('status: { not: "ARCHIVED" }'));
  assert.ok(dal.includes("richTextDocumentSchema.safeParse(row.body)"));
  assert.ok(dal.includes("sources: toPublicSources(row.sources, locale)"));
  assert.ok(dal.includes("sources: toPublicSources(translation.sources, translation.locale as SupportedLocale)"));
  assert.ok(page.includes("getPublishedProjectUpdateSummaries"));
  assert.ok(updateEntry.includes("update.sources.length > 0"));
  assert.ok(updateEntry.includes("copy.noSources"));
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.ok(messages.includes("No separate source is listed for this update."));
  assert.ok(page.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(page.includes("parsedQuery.success && !hasSearch && query.page === 1"));
  assert.ok(page.includes('if (pageNumber > 1) params.set("page", String(pageNumber))'));
  assert.ok(updateEntry.includes('localizePathname("/projects/" + update.project.slug, locale)'));
  assert.ok(projectDetail.includes('id={"project-updates-" + update.id}'));
  assert.ok(projectDetail.includes("update.sources.length > 0"));
  assert.ok(projectDetail.includes("project-update__sources"));
  assert.ok(sitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(sitemap.includes("lastModified.updates[locale]"));
  assert.ok(sitemapService.includes("projectUpdateTranslation.findMany"));
  assert.ok(sitemapService.includes("updateTranslations"));
  assert.ok(sitemapService.includes('translation.locale === parsedLocale.data'));
  assert.ok(sitemapService.includes('translation.locale === "en"'));
  assert.ok(!sitemapService.includes('group: "updates-en"'));
});


test("Research article template uses a readable layout and preserves source provenance", async () => {
  const detail = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  const template = await readFile(join(root, "src/components/research-article-template.tsx"), "utf8");
  const frame = await readFile(join(root, "src/components/page-frame.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.ok(detail.includes("<ResearchArticleTemplate article={article} locale={locale}"));
  assert.ok(template.includes('<ResearchSectionNav active="articles" locale={locale} />'));
  assert.ok(template.includes('layout="article"'));
  assert.ok(template.includes('className="research-article__body article-copy"'));
  assert.ok(template.includes("article.author.displayName"));
  assert.ok(template.includes("source.publisher"));
  assert.ok(template.includes("source.publishedAt"));
  assert.ok(template.includes('rel="noopener noreferrer"'));
  assert.ok(frame.includes('layout?: "default" | "article"'));
  assert.ok(css.includes(".research-article__body"));
  assert.ok(css.includes("max-width: 720px") || css.includes("width: min(100%, 720px)"));
});


test("Updates search filters published parents by project name or token and preserves noindex rules", async () => {
  const contracts = await readFile(join(root, "src/modules/content/project-contracts.ts"), "utf8");
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const page = await readFile(join(root, "src/app/updates/page.tsx"), "utf8");

  assert.ok(contracts.includes("publicProjectUpdateListQuerySchema"));
  assert.ok(dal.includes("publicProjectUpdateListQuerySchema.parse(input)"));
  assert.ok(dal.includes("symbol: { contains: search.toUpperCase() }"));
  assert.ok(dal.includes("{ name: { contains: search } }"));
  assert.ok(dal.includes("{ slug: { contains: search } }"));
  assert.ok(page.includes('name="q"'));
  assert.ok(page.includes('action={localizePathname("/updates", locale)} method="get"'));
  assert.ok(page.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(page.includes("parsedQuery.success && !hasSearch && query.page === 1"));
  assert.ok(page.includes('params.set("q", query.search)'));
  assert.ok(page.includes("copy.noMatch"));
  assert.ok((await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8")).includes("No updates match this search."));
});


test("Research, Opportunity and Update routes localize every visible control without changing public DAL gates", async () => {
  const routes = [
    "src/app/research/page.tsx",
    "src/app/research/[slug]/page.tsx",
    "src/app/projects/page.tsx",
    "src/app/projects/[slug]/page.tsx",
    "src/app/updates/page.tsx",
  ];
  for (const path of routes) {
    const source = await readFile(join(root, path), "utf8");
    assert.ok(source.includes("getRequestLocale"), path);
    assert.ok(source.includes("getMessages"), path);
    assert.ok(source.includes("localizePathname"), path);
  }

  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  assert.ok(dal.includes('if (page.items.length === 0 && query.locale !== "en")'));
  assert.ok(dal.includes('if (!article && query.locale !== "en")'));
  assert.ok(dal.includes('if (!project && query.locale !== "en")'));
  assert.ok(dal.includes("locale: translation.locale as SupportedLocale"));
  assert.ok(dal.includes("locale: locale,"));
});


test("Persian, Latin UI and MemeLand brand typography use separate licensed font roles", async () => {
  const layout = await readFile(join(root, "src/app/layout.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const estedadFont = await readFile(join(root, "public/fonts/Estedad-Variable.woff2"));
  const interFont = await readFile(join(root, "public/fonts/Inter-Variable.woff2"));
  const spaceGroteskFont = await readFile(join(root, "public/fonts/SpaceGrotesk-Variable.woff2"));
  const spaceGroteskLicense = await readFile(join(root, "public/fonts/OFL-SpaceGrotesk.txt"), "utf8");
  const brandWordmark = await readFile(join(root, "src/components/brand-mark.tsx"), "utf8");
  const estedadLicense = await readFile(join(root, "public/fonts/OFL-Estedad.txt"), "utf8");
  const interLicense = await readFile(join(root, "public/fonts/OFL-Inter.txt"), "utf8");

  assert.equal(estedadFont.subarray(0, 4).toString("ascii"), "wOF2", "Estedad must be a valid WOFF2 font");
  assert.equal(interFont.subarray(0, 4).toString("ascii"), "wOF2", "Inter must be a valid WOFF2 font");
  assert.equal(spaceGroteskFont.subarray(0, 4).toString("ascii"), "wOF2", "Space Grotesk must be a valid WOFF2 font");
  assert.ok(spaceGroteskFont.length < 20_000, "Space Grotesk must remain a compact ASCII brand subset");
  assert.match(estedadLicense, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(interLicense, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(spaceGroteskLicense, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.ok(layout.includes("SpaceGrotesk-Variable.woff2"));
  assert.match(layout, /variable: "--font-space-grotesk"/);
  assert.match(layout, /weight: "300 700"/);
  assert.match(css, /font-family: var\(--font-space-grotesk\)/);
  assert.match(brandWordmark, /<span>Meme<\/span><span className="brand-wordmark__accent">Land<\/span>/);
  assert.match(layout, /from "next\/font\/local"/);
  assert.ok(layout.includes("Estedad-Variable.woff2"));
  assert.ok(layout.includes("Inter-Variable.woff2"));
  assert.ok(layout.includes('weight: "100 900"'));
  assert.ok(layout.includes("preload: false"));
  assert.match(css, /html\[dir="rtl"\]\s*\{[^}]*--font-body:\s*var\(--font-estedad\), Tahoma, "Segoe UI", Arial, sans-serif;[^}]*--font-latin-data:\s*system-ui, "Segoe UI", Arial, sans-serif;/s);
  assert.match(css, /html\[dir="ltr"\]\s*\{[^}]*--font-body:\s*var\(--font-inter\), Arial, Helvetica, sans-serif;[^}]*--font-latin-data:\s*var\(--font-inter\), Arial, Helvetica, sans-serif;/s);
  assert.match(css, /body\s*\{[^}]*font-family:\s*var\(--font-body\);/s);
  assert.match(layout, /const estedad = localFont\(\{[\s\S]*?display: "swap"/);
  assert.match(layout, /const inter = localFont\(\{[\s\S]*?display: "optional"/);
  assert.match(css, /font-variant-numeric: tabular-nums lining-nums/);
  assert.match(css, /html\[dir="rtl"\] :is\(\.display, \.section-title, \.home-hero__title/);
  assert.match(css, /\.site-mobile-bottom__link[\s\S]*font-size: 11px/);
  assert.match(css, /\.home-update-row__meta[\s\S]*font-size: 11px/);
});


test("Persian brand accents reuse Space Grotesk without forcing Inter", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const header = await readFile(join(root, "src/components/site-header.tsx"), "utf8");
  const scene = await readFile(join(root, "src/components/brand/memeland-emblem-scene.module.css"), "utf8");
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const updateEntry = await readFile(join(root, "src/components/opportunity-update-entry.tsx"), "utf8");

  assert.match(css, /html\[dir="rtl"\] :is\(\[dir="ltr"\], \[lang\^="en"\], code, pre, \.call-card__asset\)\s*\{\s*font-family: var\(--font-latin-data\);/s);
  assert.match(css, /html\[dir="rtl"\] :is\(\[dir="rtl"\], \[lang\^="fa"\]\)\s*\{\s*font-family: var\(--font-body\);/s);
  assert.match(css, /\.font-numeric,[\s\S]*?font-family: var\(--font-latin-data\);/s);
  assert.match(scene, /font-family: var\(--font-space-grotesk\), system-ui, sans-serif;/);
  assert.match(css, /html\[dir="rtl"\] :is\(\.brand-tagline, \.home-hero__signature-caption, \.site-nav__link--language\)\s*\{\s*font-family: var\(--font-space-grotesk\), var\(--font-estedad\), sans-serif;/s);
  assert.match(css, /\.brand-wordmark\s*\{[^}]*font-family:\s*var\(--font-space-grotesk\), sans-serif;/s);
  assert.match(css, /html\[dir="rtl"\] \.brand-wordmark\s*\{\s*font-family:\s*var\(--font-space-grotesk\), sans-serif;/s);
  assert.match(header, /<LanguageSwitcher locale=\{locale\} className="site-nav__link site-nav__link--language"/);
  assert.match(header, /className="site-mobile-menu__link site-nav__link--language"/);
  assert.ok(home.includes('lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}'));
  assert.ok(updateEntry.includes('lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}'));
  assert.match(updateEntry, /<bdi>\{update\.author\.displayName\}<\/bdi>/);
});

test("market price values use tabular locale-appropriate Latin numerals in signal and opportunity details", async () => {
  const callDetail = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const opportunityDetail = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.match(callDetail, /font-numeric[^"]*["'][^>]*>\{call\.entryMin\}/);
  assert.match(callDetail, /font-numeric[^"]*["'][^>]*>\{call\.invalidationPrice/);
  assert.match(callDetail, /className="[^"]*font-numeric[^"]*">\{target\.price\}/);
  assert.match(opportunityDetail, /font-numeric[^"]*["'][^>]*>\{call\.entryMin\}/);
  assert.match(css, /font-family: var\(--font-latin-data\);[\s\S]{0,120}font-variant-numeric: tabular-nums lining-nums/);
});


test("scoped public loading and error boundaries preserve protected redirects and safe recovery", async () => {
  const marketLoading = await readFile(join(root, "src/app/market/loading.tsx"), "utf8");
  const updatesLoading = await readFile(join(root, "src/app/updates/loading.tsx"), "utf8");
  const routeLoading = await readFile(join(root, "src/components/route-loading-view.tsx"), "utf8");
  const error = await readFile(join(root, "src/app/error.tsx"), "utf8");
  const globalError = await readFile(join(root, "src/app/global-error.tsx"), "utf8");
  const view = await readFile(join(root, "src/components/runtime-error-view.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  await assert.rejects(() => readFile(join(root, "src/app/loading.tsx"), "utf8"));
  await assert.rejects(() => readFile(join(root, "src/app/admin/loading.tsx"), "utf8"));
  await assert.rejects(() => readFile(join(root, "src/app/research/loading.tsx"), "utf8"));
  await assert.rejects(() => readFile(join(root, "src/app/projects/loading.tsx"), "utf8"));
  assert.ok(marketLoading.includes("<RouteLoadingView"));
  assert.ok(updatesLoading.includes("<RouteLoadingView"));
  assert.ok(routeLoading.includes("getRequestLocale"));
  assert.ok(routeLoading.includes("getMessages"));
  assert.ok(routeLoading.includes("aria-busy"));
  assert.ok(routeLoading.includes("role=\"status\""));
  assert.ok(error.includes('"use client"'));
  assert.ok(error.includes("reset"));
  assert.ok(error.includes("useEffect"));
  assert.ok(error.includes("getLocaleFromPathname"));
  assert.ok(globalError.includes('"use client"'));
  assert.ok(globalError.includes("<html"));
  assert.ok(globalError.includes("<body"));
  assert.ok(globalError.includes("reset"));
  assert.ok(view.includes("runtimeMessages[locale]"));
  assert.ok(view.includes("copy.retry"));
  assert.ok(view.includes("copy.backHome"));
  assert.doesNotMatch(view, /error\.message/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*runtime-loading__line/);
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.ok(smoke.includes("assert.equal(staleAdminPage.status, 307)"));
});


test("functional financial, research and update metadata remains readable at compact sizes", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  for (const selector of [
    ".call-card__metadata",
    ".call-card__setup",
    ".opportunity-card__topline",
    ".research-card__meta",
    ".updates-entry__meta",
    ".home-update-row__meta",
  ]) {
    const start = css.indexOf(selector);
    assert.notEqual(start, -1, "missing typography selector " + selector);
    const block = css.slice(start, start + 360);
    assert.match(block, /font-size: 11px/, selector + " should use readable 11px metadata");
  }

  assert.match(css, /\.opportunity-card__type[\s\S]{0,100}font-size: 10px/);
  assert.match(css, /\.updates-entry__project-type[\s\S]{0,100}font-size: 10px/);
  assert.match(css, /\.research-article__meta-label[\s\S]{0,120}font-size: 10px/);
  assert.match(css, /\.site-mobile-bottom__link[\s\S]*font-size: 11px/);
  assert.match(css, /\.home-hero__signature\s*\{\s*width:\s*min\(48vw,\s*184px\);\s*\}/);
  assert.match(css, /\.home-hero__signature-caption\s*\{\s*font-size:\s*8px;\s*\}/);
});

test("removed legacy Home and Call selectors stay out of markup and CSS", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const emptyState = await readFile(join(root, "src/components/brand-empty-state.tsx"), "utf8");
  const calls = await readFile(join(root, "src/modules/calls/call-directory-view.tsx"), "utf8");
  for (const selector of ["home-hero__notes","home-hero__note","home-hero__note-mark","radar-panel","radar-panel__top","radar-panel__bottom","radar-core","radar-core__ring","radar-core__ring--outer","radar-core__ring--middle","radar-core__ring--inner","radar-core__coin","radar-core__point","radar-core__point--one","radar-core__point--two","radar-tags","radar-tag","home-section","home-section--soft","section-heading","section-heading__description","feature-grid","feature-card","feature-card__icon","process-grid","process-step","process-step__number","trust-panel","trust-panel__stamp","home-areas","home-areas__heading","home-area-grid","home-area-card","home-area-card__top","home-membership-hint","home-membership-hint__copy","home-hero__signature-core","home-updates-empty__mascot","call-empty"]) {
    assert.doesNotMatch(css + home + emptyState + calls, new RegExp(selector));
  }
});


test("Article and Opportunity metadata emit hreflang only for published sibling translations", async () => {
  const dal = await readFile(join(root, "src/modules/content/public-dal.ts"), "utf8");
  const metadata = await readFile(join(root, "src/lib/metadata.ts"), "utf8");
  const article = await readFile(join(root, "src/app/research/[slug]/page.tsx"), "utf8");
  const opportunity = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");

  assert.match(dal, /translations:\s*\{\s*where: \{ status: "PUBLISHED", publishedAt: \{ not: null \} \}/);
  assert.match(dal, /categoryIsLocalized/);
  assert.match(dal, /publishedTranslations: row\.article\.translations/);
  assert.match(dal, /publishedTranslations: row\.project\.translations/);
  assert.match(metadata, /languages\?: Partial<Record<SupportedLocale, string>>/);
  assert.match(metadata, /\.\.\.\(languages && Object\.keys\(languages\)\.length > 0[\s\S]*\{ languages \}/);
  for (const page of [article, opportunity]) {
    assert.match(page, /getPublishedLocaleAlternates/);
    assert.match(page, /getPublishedLocaleSwitchLinks/);
    assert.match(page, /isMatchingLocale/);
    assert.match(page, /languages: isMatchingLocale/);
  }
  assert.match(article, /languageSwitchLinks=\{languageSwitchLinks\}/);
  assert.match(opportunity, /languageSwitchLinks=\{languageSwitchLinks\}/);
});

test("Public Call details have one English indexable canonical and Persian noindex variants", async () => {
  const page = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const robots = await readFile(join(root, "src/app/robots.ts"), "utf8");

  assert.match(page, /path: localizePathname\("\/calls\/".*?, "en"\)/);
  assert.match(page, /indexable: locale === "en"/);
  assert.match(page, /if \(isAlphaPlus\)[\s\S]*robots: \{ index: false, follow: false \}/);
  assert.match(page, /const canonicalPath = localizePathname\("\/calls\/".*?, "en"\)/);
  assert.match(robots, /disallow: \["\/api", "\/api\/", "\/admin", "\/admin\/"\]/);
});


test("public list pagination retains distinct canonicals while search and filters stay noindex", async () => {
  const research = await readFile(join(root, "src/app/research/page.tsx"), "utf8");
  const projects = await readFile(join(root, "src/app/projects/page.tsx"), "utf8");
  const updates = await readFile(join(root, "src/app/updates/page.tsx"), "utf8");
  const market = await readFile(join(root, "src/app/market/page.tsx"), "utf8");

  assert.ok(research.includes('(pageNumber > 1 ? "?page=" + pageNumber : "")'));
  assert.ok(research.includes("indexable: pageNumber === 1"));
  assert.ok(projects.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(projects.includes("!hasFilters && query.page === 1"));
  assert.ok(updates.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(updates.includes("!hasSearch && query.page === 1"));
  assert.ok(market.includes('const base = localizePathname("/market", "en")'));
  assert.ok(market.includes("path: marketCanonicalPath(query)"));
  assert.ok(market.includes("locale === \"en\" && !hasCallFilters(query) && query.page === 1"));
  assert.ok(market.includes("if (channel === \"ALPHA_PLUS\")"));
  assert.ok(!market.includes('alternates: { canonical: localizePathname("/market", locale) }'));
});

test("English first-view font stays compact and retains an extended fallback", async () => {
  const font = await readFile(join(root, "public/fonts/Inter-Latin.woff2"));
  assert.equal(font.subarray(0, 4).toString("ascii"), "wOF2");
  assert.ok(font.length < 230000);
  const layout = await readFile(join(root, "src/app/layout.tsx"), "utf8");
  assert.match(layout, /Inter-Latin\.woff2/);
  assert.match(layout, /prop: "unicode-range"/);
});
