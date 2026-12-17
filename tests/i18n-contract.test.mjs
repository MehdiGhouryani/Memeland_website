import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) { return readFile(join(root, path), "utf8"); }

test("locale modules expose only shared locale contracts", async () => {
  const locales = await source("src/lib/i18n/locales.ts");
  const messages = await source("src/lib/i18n/messages.ts");

  assert.match(locales, /^export type SupportedLocale/m);
  assert.match(locales, /^export function isSupportedLocale/m);
  assert.match(locales, /^export function getLocaleFromPathname/m);
  assert.match(locales, /^export function stripLocalePrefix/m);
  assert.match(locales, /^export function localizePathname/m);
  assert.doesNotMatch(locales, /^export type TextDirection/m);
  assert.doesNotMatch(locales, /^export function getLocaleDirection/m);
  assert.match(locales, /^type TextDirection/m);

  assert.match(messages, /^export type CallsMessages/m);
  assert.match(messages, /^export function getMessages/m);
  assert.doesNotMatch(messages, /^export type MessageCatalog/m);
  assert.match(messages, /^type MessageCatalog/m);
});

test("Persian is the default locale and English has a stable /en URL prefix", async () => {
  const locales = await source("src/lib/i18n/locales.ts");
  assert.match(locales, /SUPPORTED_LOCALES = \["en", "fa"\]/);
  assert.match(locales, /DEFAULT_LOCALE: SupportedLocale = "fa"/);
  assert.match(locales, /routePrefix: "\/en"/);
  assert.match(locales, /routePrefix: ""/);
  assert.match(locales, /export function localizePathname/);
});

test("shared date formatting remains locale-aware and UTC-normalized", async () => {
  const format = await source("src/lib/i18n/format.ts");
  assert.match(format, /export function formatDate/);
  assert.match(format, /timeZone: "UTC"/);
});

test("dictionaries include Persian and English Calls labels", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  for (const phrase of ["Read articles", "خواندن مقالات", "تمامی حقوق محفوظ است", "اعمال فیلترها", "MemeLand"]) assert.ok(messages.includes(phrase));
  assert.doesNotMatch(messages, /مم‌لند|مم لند|MEMELAND/);
});

test("trusted proxy derives locale only from the canonical route and overrides inbound headers", async () => {
  const proxy = await source("src/proxy.ts");
  assert.match(proxy, /NextResponse\.rewrite/);
  assert.match(proxy, /NextResponse\.redirect/);
  assert.match(proxy, /LOCALE_HEADER_NAME/);
  assert.match(proxy, /isAdminPath/);
  assert.match(proxy, /const inheritedLocale = readTrustedLocale\(request\.headers\)/);
  assert.match(proxy, /const locale = isAdminPath\s*\?\s*"en"\s*:\s*isEnglishPath\s*\?\s*"en"\s*:\s*inheritedLocale \?\? DEFAULT_LOCALE/);
  assert.match(proxy, /readTrustedLocale\(request\.headers\)/);
  assert.match(proxy, /requestHeaders\.set\(LOCALE_HEADER_NAME, locale\)/);
  assert.match(proxy, /requestHeaders\.set\(LOCALE_SIGNATURE_HEADER_NAME, signLocale\(locale\)\)/);
  assert.doesNotMatch(proxy, /request\.headers\.get\(LOCALE_HEADER_NAME\)/);
  const trusted = await source("src/lib/i18n/trusted-locale.ts");
  assert.match(trusted, /createHmac/);
  assert.match(trusted, /timingSafeEqual/);
  assert.match(trusted, /AUTH_SECRET/);
  assert.match(trusted, /isSupportedLocale\(locale\)/);
  const request = await source("src/lib/i18n/request.ts");
  assert.match(request, /readTrustedLocale\(await headers\(\)\)/);
});

test("language switcher and Calls list use locale-aware paths and labels", async () => {
  const switcher = await source("src/components/language-switcher.tsx");
  const header = await source("src/components/site-header.tsx");
  const page = await source("src/app/market/page.tsx");
  const view = await source("src/modules/calls/call-directory-view.tsx");
  assert.match(switcher, /usePathname/);
  assert.match(header, /LanguageSwitcher locale=\{locale\}/);
  assert.match(header, /messages\.navigation\.memberLogin/);
  assert.ok((await source("src/lib/i18n/messages.ts")).includes("ورود اعضا"));
  assert.match(page, /getMessages/);
  assert.match(page, /channel\?: string/);
  assert.match(view, /formatDate\(locale/);
  const messages = await source("src/lib/i18n/messages.ts");
  assert.match(messages, /market: "Market"/);
  assert.match(messages, /market: "بازار"/);
  assert.match(page, /localizePathname\("\/market", locale\)/);
  assert.match(view, /localizePathname/);
  assert.match(view, /memberState/);
  assert.match(header, /SiteNavLink locale=\{locale\} path="\/member\/login"/);
  const navLink = await source("src/components/site-nav-link.tsx");
  assert.match(navLink, /localizePathname\(path, locale\)/);
});

 
test("Research, Opportunities and Updates UI is bilingual and locale-aware", async () => {
  const routes = [
    "src/app/research/page.tsx",
    "src/app/research/[slug]/page.tsx",
    "src/app/projects/page.tsx",
    "src/app/projects/[slug]/page.tsx",
    "src/app/updates/page.tsx",
  ];
  for (const route of routes) {
    const page = await source(route);
    assert.match(page, /getRequestLocale/);
    assert.match(page, /getMessages/);
    assert.match(page, /localizePathname/);
  }
  const messages = await source("src/lib/i18n/messages.ts");
  for (const key of ["research:", "opportunities:", "updates:", "articleDetail:", "projectDetail:"]) {
    assert.ok(messages.includes(key), "missing translation section " + key);
  }
  for (const phrase of [
    "No articles have been published yet.",
    "هنوز مقاله‌ای منتشر نشده است.",
    "Filter projects",
    "فیلتر پروژه‌ها",
    "Find updates by project or token",
    "جست‌وجو در تازه‌ها",
    "Sources and further reading",
    "منابع و مطالعهٔ بیشتر",
  ]) assert.ok(messages.includes(phrase), "missing localized content " + phrase);
});

test("published CMS content is explicitly marked with its source locale", async () => {
  const dal = await source("src/modules/content/public-dal.ts");
  assert.match(dal, /page\.items\.length === 0 && query\.locale !== "en"/);
  assert.match(dal, /if \(!article && query\.locale !== "en"\)/);
  assert.match(dal, /if \(!project && query\.locale !== "en"\)/);
  assert.match(dal, /locale: translation\.locale as SupportedLocale/);
  const projects = await source("src/app/projects/page.tsx");
  const updates = await source("src/app/updates/page.tsx");
  const opportunityDetail = await source("src/components/opportunity-detail-content.tsx");
  const updateEntry = await source("src/components/opportunity-update-entry.tsx");
  assert.match(projects, /lang=\{project\.locale\}/);
  assert.match(opportunityDetail, /lang=\{project\.locale\}/);
  assert.match(opportunityDetail, /dir=\{project\.locale === "fa" \? "rtl" : "ltr"\}/);
  assert.match(updates, /<OpportunityUpdateEntry/);
  assert.match(updateEntry, /lang=\{update\.locale\}/);
  assert.match(updateEntry, /dir=\{update\.locale === "fa" \? "rtl" : "ltr"\}/);
});

test("localized headings, shared sub-navigation and sitemap use explicit locale routing", async () => {
  const frame = await source("src/components/page-frame.tsx");
  const nav = await source("src/components/research-section-nav.tsx");
  const sitemap = await source("src/app/sitemap.ts");
  assert.match(frame, /<h1[^>]*dir="auto"/);
  assert.match(frame, /<p[^>]*dir="auto"/);
  assert.match(nav, /localizePathname\(section\.path, locale\)/);
  assert.match(sitemap, /SUPPORTED_LOCALES/);
  assert.match(sitemap, /localizePathname/);
});

 
test("Opportunity type labels use the locale catalog in lists, detail pages and Updates", async () => {
  const labels = await source("src/lib/i18n/content-labels.ts");
  assert.match(labels, /getMessages\(locale\)\.opportunities/);
  for (const key of ["token", "protocol", "product", "narrative", "unclassified"]) {
    assert.ok(labels.includes("copy." + key));
  }
  const listPage = await source("src/app/projects/page.tsx");
  const opportunityDetail = await source("src/components/opportunity-detail-content.tsx");
  const updatesPage = await source("src/app/updates/page.tsx");
  const updateEntry = await source("src/components/opportunity-update-entry.tsx");
  assert.match(listPage, /getOpportunityTypeLabel/);
  assert.match(opportunityDetail, /getOpportunityTypeLabel/);
  assert.match(updatesPage, /<OpportunityUpdateEntry/);
  assert.match(updateEntry, /getOpportunityTypeLabel/);
});


test("CMS fallback language is visibly disclosed instead of presenting English as Persian", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  assert.ok(messages.includes("Original content is in English."));
  assert.ok(messages.includes("متن اصلی به زبان انگلیسی منتشر شده است."));
  for (const route of [
    "src/app/page.tsx",
    "src/app/research/page.tsx",
    "src/app/projects/page.tsx",
  ]) {
    const page = await source(route);
    assert.ok(page.includes("contentEnglish"), "missing content-language disclosure in " + route);
  }
  const opportunityDetail = await source("src/components/opportunity-detail-content.tsx");
  const updateEntry = await source("src/components/opportunity-update-entry.tsx");
  assert.ok(opportunityDetail.includes("contentEnglish"), "Opportunity fallback language must be disclosed in the shared public renderer");
  assert.ok(opportunityDetail.includes("contentPersian"), "Persian-origin Opportunity fallback must also be disclosed");
  assert.ok(updateEntry.includes("contentEnglish"), "Update fallback language must be disclosed in the shared public renderer");
  assert.ok(updateEntry.includes("contentPersian"), "Persian-origin Update fallback must also be disclosed");
  const articleTemplate = await source("src/components/research-article-template.tsx");
  assert.ok(articleTemplate.includes("article.locale !== locale"));
  assert.ok(articleTemplate.includes("contentEnglish"), "Article fallback language must be disclosed by the shared public template");
  assert.ok(articleTemplate.includes("contentPersian"), "Persian-origin fallback must also be disclosed");
  const sitemap = await source("src/app/sitemap.ts");
  const sitemapService = await source("src/modules/content/sitemap-service.ts");
  assert.match(sitemap, /lastModified\.articles\[locale\]/);
  assert.match(sitemap, /lastModified\.projects\[locale\]/);
  assert.match(sitemap, /lastModified\.updates\[locale\]/);
  assert.match(sitemapService, /locale,\s*status: "PUBLISHED"/);
  assert.match(sitemapService, /category: \{ translations: \{ some: \{ locale \} \} \}/);
  assert.match(sitemapService, /translation\.locale === parsedLocale\.data/);
});


test("runtime loading and error recovery messages are localized in Persian and English", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  const runtime = await source("src/lib/i18n/runtime-messages.ts");
  assert.match(messages, /import "server-only"/);
  assert.doesNotMatch(runtime, /from ".\/messages"/);
  for (const phrase of [
    "Loading MemeLand…",
    "We couldn't load this page.",
    "Try again",
    "صفحه در حال بارگذاری است…",
    "بارگذاری صفحه با مشکل روبه‌رو شد.",
    "تلاش دوباره",
  ]) assert.ok(runtime.includes(phrase), "missing runtime message " + phrase);
  assert.match(messages, /runtime: Record<string, string>/);
});


test("published locale routing uses actual sibling slugs and directory fallbacks", async () => {
  const locales = await source("src/lib/i18n/locales.ts");
  const switcher = await source("src/components/language-switcher.tsx");
  const header = await source("src/components/site-header.tsx");
  const frame = await source("src/components/page-frame.tsx");
  const articleTemplate = await source("src/components/research-article-template.tsx");

  assert.match(locales, /getPublishedLocaleAlternates/);
  assert.match(locales, /getPublishedLocaleSwitchLinks/);
  assert.match(locales, /translation \? pathForSlug\(translation\.slug\) : fallbackPath/);
  assert.match(switcher, /links\?\.\[nextLocale\]/);
  assert.match(header, /languageSwitchLinks/);
  assert.match(frame, /languageSwitchLinks\?: LanguageSwitchLinks/);
  assert.match(articleTemplate, /languageSwitchLinks=\{languageSwitchLinks\}/);
});

test("UTC date formats stay isolated by locale and preset across repeated renders", async () => {
  const { default: ts } = await import("typescript");
  const moduleUrl = (code) => {
    const output = ts.transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return "data:text/javascript;base64," + Buffer.from(output).toString("base64");
  };
  const locales = moduleUrl(await source("src/lib/i18n/locales.ts"));
  const code = await source("src/lib/i18n/format.ts");
  const { formatDate, formatUtcDateTime } = await import(moduleUrl(code.replace("./locales", locales)));
  for (const value of ["2026-03-20T23:59:00Z", new Date("2026-03-21T00:01:00Z")]) {
    for (const [locale, tag] of [["fa", "fa-IR"], ["en", "en-US"]]) {
      for (const dateStyle of ["medium", "long"]) {
        for (const timeStyle of [undefined, "short"]) {
          const options = { dateStyle, timeStyle };
          const expected = new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" }).format(new Date(value));
          assert.equal(formatDate(locale, value, options), expected);
          if (locale === "en" && timeStyle && dateStyle === "medium") {
            assert.equal(formatUtcDateTime(value), expected + " UTC");
          }
        }
      }
    }
  }
});

test("switching locale requests a fresh document for the rewritten root layout", async () => {
  const switcher = await source("src/components/language-switcher.tsx");
  assert.match(switcher, /<a\s+href=\{links\?\.\[nextLocale\] \?\? localizePathname\(pathname, nextLocale\)\}/);
  assert.doesNotMatch(switcher, /next\/link/);
});
