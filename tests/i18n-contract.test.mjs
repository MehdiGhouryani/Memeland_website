import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("locale foundation keeps English as the stable default and defines Persian RTL", async () => {
  const locales = await source("src/lib/i18n/locales.ts");
  assert.match(locales, /SUPPORTED_LOCALES = \["en", "fa"\]/);
  assert.match(locales, /DEFAULT_LOCALE: SupportedLocale = "en"/);
  assert.match(locales, /htmlLang: "en"[\s\S]*?direction: "ltr"/);
  assert.match(locales, /htmlLang: "fa"[\s\S]*?direction: "rtl"/);
  assert.match(locales, /routePrefix: "\/fa"/);
  assert.match(locales, /export function localizePathname/);
  assert.match(locales, /export function stripLocalePrefix/);
});

test("English and Persian message catalogs keep the same core interface keys", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  for (const key of ["language:", "navigation:", "footer:", "home:"]) {
    assert.ok(messages.includes(key), "missing catalog section " + key);
  }
  for (const phrase of ["Explore Research", "مشاهده پژوهش‌ها", "تمامی حقوق محفوظ است"]) {
    assert.ok(messages.includes(phrase), "missing expected localized copy " + phrase);
  }
  assert.match(messages, /satisfies Record<SupportedLocale/);
});

test("locale formatting uses explicit locale settings and stable UTC dates", async () => {
  const format = await source("src/lib/i18n/format.ts");
  assert.match(format, /Intl\.DateTimeFormat/);
  assert.match(format, /timeZone: "UTC"/);
  assert.match(format, /Intl\.NumberFormat/);
  assert.match(format, /export function formatCurrency/);
  assert.match(format, /export function formatPercent/);
});

test("document language and text direction are resolved by the server locale adapter", async () => {
  const request = await source("src/lib/i18n/request.ts");
  const layout = await source("src/app/layout.tsx");
  assert.match(request, /headers\(\)/);
  assert.match(request, /DEFAULT_LOCALE/);
  assert.match(request, /LOCALE_HEADER_NAME/);
  assert.match(layout, /getRequestLocale/);
  assert.match(layout, /lang=\{localeConfig\.htmlLang\}/);
  assert.match(layout, /dir=\{localeConfig\.direction\}/);
  assert.match(layout, /inLanguage: locale/);
});

test("RTL styles use logical properties and preserve LTR treatment for technical tokens", async () => {
  const css = await source("src/app/globals.css");
  assert.match(css, /html\[dir="rtl"\]/);
  assert.match(css, /font-family: Tahoma, "Segoe UI", Arial, sans-serif/);
  assert.match(css, /inset-inline-end: 7px/);
  assert.match(css, /border-inline-start: 2px solid/);
  assert.match(css, /unicode-bidi: isolate/);
});


test("shared public shell and Home page use locale messages and locale-aware internal paths", async () => {
  const header = await source("src/components/site-header.tsx");
  const footer = await source("src/components/site-footer.tsx");
  const mobile = await source("src/components/mobile-bottom-nav.tsx");
  const researchNav = await source("src/components/research-section-nav.tsx");
  const pageFrame = await source("src/components/page-frame.tsx");
  const home = await source("src/app/page.tsx");

  for (const component of [header, footer, mobile, researchNav]) {
    assert.match(component, /getMessages/);
    assert.match(component, /localizePathname/);
  }
  assert.match(pageFrame, /getRequestLocale/);
  assert.match(pageFrame, /SiteHeader locale=\{locale\}/);
  assert.match(pageFrame, /SiteFooter locale=\{locale\}/);
  assert.match(mobile, /stripLocalePrefix/);
  assert.match(mobile, /aria-current={active \? "page" : undefined}/);
  assert.match(researchNav, /getRequestLocale/);
  assert.match(pageFrame, /locale\?: SupportedLocale/);
  assert.match(home, /getRequestLocale/);
  assert.ok(home.includes("getPublishedProjectUpdateSummaries({"));
  assert.ok(home.includes("locale,"));
  assert.ok(home.includes("formatDate(locale,"));
  assert.ok(home.includes("homeMessages.titleLead"));
});
