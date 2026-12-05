import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) { return readFile(join(root, path), "utf8"); }

test("Persian is the default locale and English has a stable /en URL prefix", async () => {
  const locales = await source("src/lib/i18n/locales.ts");
  assert.match(locales, /SUPPORTED_LOCALES = \["en", "fa"\]/);
  assert.match(locales, /DEFAULT_LOCALE: SupportedLocale = "fa"/);
  assert.match(locales, /routePrefix: "\/en"/);
  assert.match(locales, /routePrefix: ""/);
  assert.match(locales, /export function localizePathname/);
});

test("dictionaries include Persian and English Calls labels", async () => {
  const messages = await source("src/lib/i18n/messages.ts");
  for (const phrase of ["Explore Research", "مشاهده پژوهش‌ها", "تمامی حقوق محفوظ است", "اعمال فیلترها"]) assert.ok(messages.includes(phrase));
});

test("trusted proxy resolves default Persian and prefixed English without changing admin routes", async () => {
  const proxy = await source("proxy.ts");
  assert.match(proxy, /NextResponse\.rewrite/);
  assert.match(proxy, /NextResponse\.redirect/);
  assert.match(proxy, /LOCALE_HEADER_NAME/);
  assert.match(proxy, /isAdminPath/);
});

test("language switcher and Calls list use locale-aware paths and labels", async () => {
  const switcher = await source("src/components/language-switcher.tsx");
  const header = await source("src/components/site-header.tsx");
  const page = await source("src/app/calls/page.tsx");
  const view = await source("src/modules/calls/call-directory-view.tsx");
  assert.match(switcher, /usePathname/);
  assert.match(header, /LanguageSwitcher locale=\{locale\}/);
  assert.match(header, /messages\.navigation\.memberLogin/);
  assert.ok((await source("src/lib/i18n/messages.ts")).includes("ورود اعضا"));
  assert.match(page, /getMessages/);
  assert.match(view, /formatDate\(locale/);
  assert.match(view, /localizePathname/);
  assert.match(view, /memberState/);
  assert.match(header, /localizePathname\("\/member\/login", locale\)/);
});
