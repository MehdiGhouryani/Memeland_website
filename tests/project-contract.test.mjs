import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test("admin sign-out uses the single shared component", async () => {
  const header = await readFile(join(root, "src", "components", "admin-header.tsx"), "utf8");
  const sharedButton = await readFile(join(root, "src", "components", "admin-sign-out-button.tsx"), "utf8");
  const duplicate = join(root, "src", "app", "admin", "sign-out-button.tsx");

  assert.match(header, /import \{ AdminSignOutButton \} from "\.\/admin-sign-out-button"/);
  assert.match(sharedButton, /export function AdminSignOutButton/);
  await assert.rejects(() => readFile(duplicate, "utf8"), { code: "ENOENT" });
});

test("website supports signed Telegram adapters without a bot token", async () => {
  const envSchema = await readFile(join(root, "src/lib/env.ts"), "utf8");
  const example = await readFile(join(root, ".env.example"), "utf8");
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.doesNotMatch(envSchema, /BOT_INTEGRATION_/);
  assert.doesNotMatch(example, /BOT_INTEGRATION_/);
  assert.doesNotMatch(envSchema + example, /\bBOT_TOKEN\s*[:=]/);
  assert.match(envSchema, /TELEGRAM_SYNC_KEY:/);
  assert.match(envSchema, /MINI_BRIDGE_KEY:/);
  assert.match(project, /Keep the bot token out of the web process/);
});

test("public application contains no placeholder contact or sample content", async () => {
  const files = await sourceFiles(join(root, "src", "app"));
  const forbidden = /memeland\.example|lorem ipsum|replace with .*before launch/i;
  const matches = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (forbidden.test(content)) matches.push(file.replace(root + "/", ""));
  }
  assert.deepEqual(matches, []);
});

test("project control file exists", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /Single source of truth/);
  assert.ok(project.includes("docs/UNIFIED_INTEGRATION_PLAN.md"));
});

test("committed npm lockfile matches the package manifest", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
  assert.equal(lock.lockfileVersion, 3);
  assert.deepEqual(lock.packages[""].dependencies, manifest.dependencies);
  assert.deepEqual(lock.packages[""].devDependencies, manifest.devDependencies);
});

test("Prisma packages are aligned to the supported version", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  assert.equal(manifest.dependencies["@prisma/client"], "7.10.1");
  assert.equal(manifest.dependencies["@prisma/adapter-better-sqlite3"], "7.10.1");
  assert.equal(manifest.dependencies["better-sqlite3"], "13.2.0");
  assert.equal(manifest.devDependencies.prisma, "7.10.1");
  assert.equal(manifest.overrides["@prisma/config"].effect, "3.22.1");
});

test("Prisma 7 uses config-owned connection settings and generated client output", async () => {
  const schema = await readFile(join(root, "prisma", "schema.prisma"), "utf8");
  const config = await readFile(join(root, "prisma.config.ts"), "utf8");
  assert.match(schema, /provider = "prisma-client"/);
  assert.match(schema, /output\s*= "\.\.\/src\/generated\/prisma"/);
  assert.doesNotMatch(schema, /directUrl\s*=/);
  assert.match(schema, /provider = "sqlite"/);
  assert.match(config, /env\("DATABASE_URL"\)/);
  assert.doesNotMatch(config, /DIRECT_URL/);
});

test("project control file defines modular boundaries and security gates", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /feature-first modular monolith/i);
  assert.match(project, /Data Access Layer \(DAL\)/);
  assert.match(project, /OWASP ASVS 5\.0 Level 2/);
  assert.match(project, /Safe change strategy/);
  assert.match(project, /negative security tests/i);
});

test("runtime environment access is isolated behind the server-only config boundary", async () => {
  const files = [
    ...await sourceFiles(join(root, "src", "app")),
    ...await sourceFiles(join(root, "src", "lib")),
  ];
  const directReads = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (file.endsWith(join("lib", "env.ts"))) {
      assert.match(content, /^import ["']server-only["'];/);
      continue;
    }
    if (/process\.env/.test(content)) directReads.push(file.replace(root + "/", ""));
  }
  assert.deepEqual(directReads, []);
});

test("site metadata uses the validated canonical application URL", async () => {
  const layout = await readFile(join(root, "src", "app", "layout.tsx"), "utf8");
  const example = await readFile(join(root, ".env.example"), "utf8");
  const env = await readFile(join(root, "src", "lib", "env.ts"), "utf8");
  assert.match(layout, /metadataBase:\s*new URL\(env\.APP_URL\)/);
  assert.doesNotMatch(layout, /process\.env/);
  assert.match(example, /^APP_URL=/m);
  assert.doesNotMatch(example, /^NEXT_PUBLIC_SITE_URL=/m);
  assert.match(env, /APP_URL must be an origin/);
  assert.match(env, /Production APP_URL must use HTTPS/);
  assert.match(env, /value\.NODE_ENV === "production"/);
  assert.match(env, /DATABASE_URL must be a SQLite file URL/);
  assert.match(env, /absolute file path on persistent storage/);
});


test("public SEO metadata has a canonical origin and safe organization identity", async () => {
  const layout = await readFile(join(root, "src", "app", "layout.tsx"), "utf8");
  const home = await readFile(join(root, "src", "app", "page.tsx"), "utf8");
  const metadata = await readFile(join(root, "src", "lib", "metadata.ts"), "utf8");
  const jsonLd = await readFile(join(root, "src", "components", "json-ld.tsx"), "utf8");
  assert.ok(layout.includes("metadataBase: new URL(env.APP_URL)"));
  assert.ok(layout.includes("openGraph:"));
  assert.ok(layout.includes("twitter:"));
  assert.ok(layout.includes('"@type": "Organization"'));
  assert.ok(layout.includes('"@type": "WebSite"'));
  assert.ok(layout.includes("publisher:"));
  assert.ok(home.includes('path: localizePathname("/", locale)'));
  assert.match(metadata, /alternates:\s*\{[\s\S]*canonical: path/);
  assert.ok(metadata.includes("openGraph:"));
  assert.ok(metadata.includes("twitter:"));
  assert.ok(!layout.includes("alternates:"));
  assert.ok(jsonLd.includes("replace(/</g,"));
});

test("robots policy allows search discovery while keeping AI training policy separate", async () => {
  const robots = await readFile(join(root, "src", "app", "robots.ts"), "utf8");
  assert.ok(robots.includes('userAgent: "*"'));
  assert.ok(robots.includes('userAgent: "OAI-SearchBot"'));
  assert.ok(robots.includes('userAgent: "GPTBot",\n        disallow: "/",'));
  assert.ok(robots.includes('sitemap: new URL("/sitemap-index.xml", env.APP_URL)'));
});

test("sitemap index references bounded canonical content partitions", async () => {
  const sitemap = await readFile(join(root, "src", "app", "sitemap.ts"), "utf8");
  const indexRoute = await readFile(join(root, "src", "app", "sitemap-index.xml", "route.ts"), "utf8");
  const service = await readFile(join(root, "src", "modules", "content", "sitemap-service.ts"), "utf8");
  const chunks = await readFile(join(root, "src", "app", "sitemaps", "[group]", "[id]", "route.ts"), "utf8");

  assert.ok(sitemap.includes('localizedEntry("/", locale)'));
  assert.ok(sitemap.includes('localizedEntry("/about", locale)'));
  assert.ok(sitemap.includes('localizedEntry("/research", locale, articleDate)'));
  assert.ok(sitemap.includes('localizedEntry("/projects", locale, projectDate)'));
  assert.ok(sitemap.includes('localizedEntry("/updates", locale, updatesDate)'));
  assert.ok(sitemap.includes('localizedEntry("/market", "en", lastModified.market)'));
  assert.ok(sitemap.includes("getSitemapDirectoryLastModified"));
  assert.ok(sitemap.includes("revalidate = 900"));
  assert.ok(!sitemap.includes("while ("));
  assert.ok(indexRoute.includes('new URL("/sitemap.xml", env.APP_URL)'));
  assert.ok(indexRoute.includes("getSitemapPartitions"));
  assert.ok(indexRoute.includes("renderSitemapIndex"));
  assert.ok(service.includes("SITEMAP_CHUNK_SIZE = 10_000"));
  assert.ok(service.includes("prisma.articleTranslation.count"));
  assert.ok(service.includes("prisma.projectTranslation.count"));
  assert.ok(service.includes("prisma.opportunityCall.count"));
  assert.ok(service.includes("projectOpportunitySchema.safeParse"));
  assert.ok(chunks.includes("getSitemapEntries"));
  assert.ok(chunks.includes("X-Sitemap-Entries"));
});

test("empty public content sections are not indexed until substantive content exists", async () => {
  for (const route of ["contact", "track-record"]) {
    const page = await readFile(join(root, "src", "app", route, "page.tsx"), "utf8");
    assert.ok(page.includes("indexable: false"), route);
    assert.ok(page.includes("createPageMetadata"), route);
  }
  const projects = await readFile(join(root, "src", "app", "projects", "page.tsx"), "utf8");
  assert.ok(projects.includes("getPublishedProjectSummaries"));
  assert.ok(projects.includes("path: pageHref(query, query.page, canonicalLocale)"));
  assert.ok(projects.includes("parsedQuery.success && !hasFilters && query.page === 1"));
  assert.ok(projects.includes('if (pageNumber > 1) params.set("page", String(pageNumber))'));
  const research = await readFile(join(root, "src", "app", "research", "page.tsx"), "utf8");
  assert.ok(research.includes("getPublishedArticleSummaries"));
  assert.ok(research.includes('const canonicalPath = researchHref(canonicalLocale, pageNumber)'));
  assert.ok(research.includes('(pageNumber > 1 ? "?page=" + pageNumber : "")'));
  assert.ok(research.includes("indexable: pageNumber === 1 && page.items.length > 0"));
  assert.ok(research.includes("copy.noArticles"));
  assert.equal(research.includes("No research has been published yet"), false);
  const about = await readFile(join(root, "src", "app", "about", "page.tsx"), "utf8");
  const notFound = await readFile(join(root, "src", "app", "not-found.tsx"), "utf8");
  assert.ok(!about.includes("index: false"));
  assert.ok(notFound.includes("robots: { index: false, follow: false }"));
});

test("project control file requires evidence-led SEO, GEO and AEO foundations", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  const seo = await readFile(join(root, "docs", "SEO_CONTRACT.md"), "utf8");
  assert.ok(project.includes("SEO, GEO and AEO contract"));
  assert.ok(seo.includes("OAI-SearchBot"));
  assert.ok(seo.includes("IndexNow"));
  assert.ok(seo.includes("visible content"));
  assert.ok(seo.includes("No ranking or citation guarantees"));
  const workflow = await readFile(join(root, ".github", "workflows", "ci.yml"), "utf8");
  assert.ok(workflow.includes("APP_URL: https://memeland.test"));
  assert.ok(workflow.includes("npm run db:deploy"));
  assert.ok(workflow.includes("npm run db:check-drift"));
});

test("local SQLite uses one persistent file and deployment guards", async () => {
  const ignore = await readFile(join(root, ".gitignore"), "utf8");
  const example = await readFile(join(root, ".env.example"), "utf8");
  const readme = await readFile(join(root, "README.md"), "utf8");
  assert.ok(example.includes("file:./prisma/memeland.db"));
  assert.ok(ignore.includes("prisma/*.db"));
  assert.ok(readme.includes("prisma/memeland.db"));
  assert.ok(readme.includes("one active instance"));
  assert.ok(readme.includes("persistent storage"));
  assert.ok(readme.includes("online backup API"));
  assert.ok(!readme.includes("docker compose up -d db"));
});

test("public positioning reflects the brand-first DEX research promise without inventing content", async () => {
  const home = await readFile(join(root, "src", "app", "page.tsx"), "utf8");
  const layout = await readFile(join(root, "src", "app", "layout.tsx"), "utf8");
  const calls = await readFile(join(root, "src", "app", "market", "page.tsx"), "utf8");
  const header = await readFile(join(root, "src", "components", "site-header.tsx"), "utf8");
  const navLink = await readFile(join(root, "src", "components", "site-nav-link.tsx"), "utf8");
  const messageCatalog = await readFile(join(root, "src", "lib", "i18n", "messages.ts"), "utf8");
  const mobileNav = await readFile(join(root, "src", "components", "mobile-bottom-nav.tsx"), "utf8");
  const callsView = await readFile(join(root, "src", "modules", "calls", "call-directory-view.tsx"), "utf8");
  const updatesPage = await readFile(join(root, "src", "app", "updates", "page.tsx"), "utf8");
  const researchNav = await readFile(join(root, "src", "components", "research-section-nav.tsx"), "utf8");

  assert.match(home, /getMessages/);
  assert.match(home, /getRequestLocale/);
  assert.match(home, /getPublishedProjectUpdateSummaries/);
  assert.match(home, /latestUpdates\.items\.length > 0/);
  assert.match(messageCatalog, /Understand the market./);
  assert.match(messageCatalog, /بازار را بررسی کنید./);
  assert.match(messageCatalog, /How we work/);
  assert.match(messageCatalog, /روش کار ما/);
  assert.match(layout, /MemeLand shares research on DEX markets, project updates and the risks behind them/);
  assert.doesNotMatch(layout, /Independent Digital Asset Research/);
  assert.match(header, /SiteNavLink locale=\{locale\} path="\/market"/);
  assert.match(header, /SiteNavLink locale=\{locale\} path="\/about"/);
  assert.match(header, /SiteNavLink locale=\{locale\} path="\/track-record"/);
  assert.match(navLink, /localizePathname\(path, locale\)/);

  assert.match(calls, /indexable: validChannel && parsedQuery\.success && locale === "en"/);
  assert.match(calls, /CallDirectoryView/);
  assert.match(calls, /channel === "ALPHA_PLUS" && member\?\.hasAlphaPlus/);
  assert.match(calls, /marketHref\(query, 1, "PUBLIC", locale\)/);
  assert.ok(callsView.includes("messages.alphaPlus"));
  assert.match(messageCatalog, /alphaPlus: "Alpha Plus"/);
  assert.match(updatesPage, /getPublishedProjectUpdateSummaries/);
  assert.match(updatesPage, /ResearchSectionNav active="updates" locale=\{locale\}/);
  assert.match(researchNav, /messages\.navigation\.research/);
  assert.match(researchNav, /messages\.navigation\.opportunities/);
  assert.match(researchNav, /messages\.navigation\.updates/);

  assert.match(mobileNav, /key: "home"/);
  assert.match(mobileNav, /key: "about"/);
  assert.match(mobileNav, /key: "trackRecord"/);
  assert.match(mobileNav, /key: "research"/);
  assert.match(mobileNav, /messages\.navigation\[destination\.key\]/);
  assert.doesNotMatch(mobileNav, /Updates|Opportunities|Calls/);
  assert.doesNotMatch(home, /Alpha Plus/);
  assert.match(home, /localizePathname\("\/track-record", locale\)/);
  assert.match(home, /localizePathname\("\/about", locale\)/);
  assert.ok(mobileNav.includes("path={destination.path}"));
});

test("global stylesheet preserves the Tailwind entrypoint and MEMELAND design foundation", async () => {
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");

  assert.ok(css.startsWith('@import "tailwindcss" source("../");'));
  assert.match(css, /:root\s*\{/);
  for (const token of ["--bg", "--surface", "--line", "--text", "--muted", "--accent", "--gold"]) {
    assert.ok(css.includes(token), `missing core design token ${token}`);
  }
  assert.match(css, /body\s*\{/);
  assert.match(css, /font-family:\s*var\(--font-inter\),\s*Arial/);
  assert.match(css, /\.container\s*\{/);
  assert.match(css, /\.display\s*\{/);
  assert.match(css, /\.panel\s*\{/);
  assert.match(css, /\.site-mobile-bottom\s*\{/);
});

test("CI captures actual desktop and phone browser screenshots and uploads the artifact", async () => {
  const workflow = await readFile(join(root, ".github", "workflows", "ci.yml"), "utf8");
  const smoke = await readFile(join(root, "scripts", "smoke-admin-auth.mjs"), "utf8");

  assert.ok(workflow.includes("Install Playwright Chromium for visual smoke screenshots"));
  assert.ok(workflow.includes("Run Admin/Auth smoke test and capture UI screenshots"));
  assert.ok(workflow.includes("actions/checkout@v7"));
  assert.ok(workflow.includes("actions/setup-node@v7"));
  assert.ok(workflow.includes("actions/upload-artifact@v7"));
  assert.ok(workflow.includes("actions/cache@v6"));
  assert.ok(workflow.includes("memeland-homepage-visual-review"));
  assert.ok(workflow.includes(".next/cache"));
  assert.ok(smoke.includes("captureHomepageVisualReview"));
  assert.ok(workflow.includes("memeland-main-ui-screenshots"));
  assert.ok(workflow.includes("artifacts/screenshots-webp/*.webp"));
  assert.ok(workflow.includes("Compress browser screenshots to WebP"));
  assert.ok(smoke.includes("capturePublicScreenshots"));
  assert.ok(smoke.includes("width: 1440, height: 1000"));
  assert.ok(smoke.includes("width: 1024, height: 900"));
  assert.ok(smoke.includes("width: 768, height: 1024"));
  assert.ok(smoke.includes('name: "tablet"'));
  assert.ok(smoke.includes('targetGroup === "tablet"'));
  assert.ok(smoke.includes("width: 390, height: 844"));
  assert.ok(smoke.includes("width: 360, height: 780"));
  assert.ok(smoke.includes("Market controls and results must align to the centered content measure"));
  assert.ok(smoke.includes('name: "home-fa"'));
  assert.ok(smoke.includes('name: "research-fa"'));
  assert.ok(smoke.includes('name: "opportunities-fa"'));
  assert.ok(smoke.includes('name: "updates-fa"'));
  assert.ok(smoke.includes('name: "research-en"'));
  assert.ok(smoke.includes('name: "updates-search-fa"'));
  assert.ok(smoke.includes("documentState.lang"));
  assert.ok(smoke.includes("documentState.direction"));
  assert.ok(smoke.includes("horizontal overflow"));
  assert.ok(smoke.includes('name: "admin-login"'));
  assert.ok(smoke.includes('fullPage: viewport.name === "desktop"'));
  assert.ok(smoke.includes("Members & Alpha Plus"));
  assert.ok(smoke.includes("admin member page overflows"));
});


test("shared public design system defines consistent sizing, reading width and responsive hierarchy", async () => {
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");
  assert.match(css, /--content-max:\s*1200px/);
  assert.match(css, /--reading-max:\s*740px/);
  assert.match(css, /--space-1:\s*4px/);
  assert.match(css, /--space-2:\s*8px/);
  assert.match(css, /--header-height:\s*72px/);
  assert.match(css, /--type-body:\s*15px/);
  assert.match(css, /\.container\s*\{[^}]*var\(--content-max\)/s);
  assert.match(css, /\.research-article\s*\{[^}]*var\(--reading-max\)/s);
  assert.match(css, /\.home-hero--focused\s*\{[^}]*grid-template-columns/s);
  assert.match(css, /@media \(max-width: 850px\)/);
  assert.match(css, /@media \(max-width: 600px\)/);
  assert.match(css, /html\[dir="rtl"\] \.home-hero--focused \.home-hero__title/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.ok(css.includes("page-intro--market"));
  assert.equal((css.match(/\.site-mobile-menu\s*\{\s*display:\s*block;\s*\}/g) ?? []).length, 1);
  assert.equal((css.match(/\.home-update-row\s*\{\s*padding-block:\s*14px;\s*\}/g) ?? []).length, 1);
  assert.equal((css.match(/\.site-mobile-bottom\s*\{\s*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);\s*\}/g) ?? []).length, 0);
  assert.doesNotMatch(css, /\.brand-mark\s*\{\s*width:\s*36px;\s*height:\s*36px;\s*\}/);
  assert.doesNotMatch(css, /\.site-nav__link\s*\{\s*font-size:\s*12px;\s*\}/);
});


test("public call cards expose the published entry range in both locales", async () => {
  const card = await readFile(join(root, "src", "modules", "calls", "call-directory-view.tsx"), "utf8");
  const messages = await readFile(join(root, "src", "lib", "i18n", "messages.ts"), "utf8");
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");

  assert.ok(card.includes("messages.cardEntryRange"));
  assert.ok(card.includes("call.entryMin"));
  assert.ok(card.includes("call.entryMax"));
  assert.ok(card.includes('className="call-card__entry-value" dir="ltr"'));
  assert.ok(messages.includes('cardEntryRange: "Entry range"'));
  assert.ok(messages.includes('cardEntryRange: "محدوده ورود"'));
  assert.ok(css.includes(".call-card__entry-value"));
});

test("global CSS contains no verified unused selectors and keeps dynamic UI variants", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const header = await readFile(join(root, "src/components/site-header.tsx"), "utf8");
  const loading = await readFile(join(root, "src/components/route-loading-view.tsx"), "utf8");
  const calls = await readFile(join(root, "src/modules/calls/call-directory-view.tsx"), "utf8");

  assert.doesNotMatch(css, /\.font-latin\b|\.site-nav__action\b|\.runtime-loading__line--short\b/);
  assert.ok(css.includes(".site-nav__links{ display: none; }"));
  assert.ok(header.includes('className="site-nav__links"'));
  assert.ok(loading.includes('className="runtime-loading__line runtime-loading__line--title"'));
  assert.ok(loading.includes('className="runtime-loading__line runtime-loading__line--wide"'));
  assert.ok(loading.includes('className="runtime-loading__line runtime-loading__line--medium"'));
  assert.ok(calls.includes('className={"call-card__risk call-card__risk--" + call.riskLevel.toLowerCase()}'));
  for (const risk of ["low", "medium", "high", "extreme"]) {
    assert.ok(css.includes(".call-card__risk--" + risk));
  }
});
