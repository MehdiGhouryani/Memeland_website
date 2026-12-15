import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("Admin locale preference is isolated from the public locale contract", async () => {
  const adminLocale = await source("src/lib/i18n/admin-locale.ts");
  const proxy = await source("src/proxy.ts");
  const request = await source("src/lib/i18n/request.ts");
  const rootLayout = await source("src/app/layout.tsx");

  assert.match(adminLocale, /ADMIN_LOCALE_COOKIE_NAME = "memeland_admin_locale"/);
  assert.match(adminLocale, /ADMIN_LOCALE_HEADER_NAME = "x-memeland-admin-locale"/);
  assert.match(adminLocale, /DEFAULT_ADMIN_LOCALE: SupportedLocale = "en"/);
  assert.match(adminLocale, /isSupportedLocale\(value\) \? value : DEFAULT_ADMIN_LOCALE/);
  assert.match(proxy, /requestHeaders\.delete\(ADMIN_LOCALE_HEADER_NAME\)/);
  assert.match(proxy, /request\.cookies\.get\(ADMIN_LOCALE_COOKIE_NAME\)/);
  assert.match(proxy, /if \(isAdminPath\)/);
  assert.match(proxy, /requestHeaders\.set\(\s*ADMIN_LOCALE_HEADER_NAME/);
  assert.match(request, /getRequestAdminLocale/);
  assert.match(request, /isSupportedLocale\(locale\) \? locale : null/);
  assert.match(rootLayout, /documentLocaleConfig = LOCALE_CONFIG\[adminLocale \?\? locale\]/);
  assert.match(rootLayout, /inLanguage: locale/);
});

test("Admin language switch persists only under /admin and updates semantic document direction", async () => {
  const toggle = await source("src/components/admin-language-toggle.tsx");
  const smoke = await source("scripts/smoke-admin-auth.mjs");

  assert.match(toggle, /Path=\/admin/);
  assert.match(toggle, /Max-Age=31536000/);
  assert.match(toggle, /SameSite=Lax/);
  assert.match(toggle, /document\.documentElement\.lang = nextLocale/);
  assert.match(toggle, /nextLocale === "fa" \? "rtl" : "ltr"/);
  assert.match(toggle, /router\.refresh\(\)/);
  assert.match(toggle, /const targetLabel = locale === "en"/);
  assert.match(toggle, /const compactLabel = locale === "en"/);
  assert.doesNotMatch(toggle, /aria-label=/);
  assert.match(toggle, /className="sr-only">\{label\}<\/span>/);
  assert.doesNotMatch(toggle, /aria-hidden="true"/);
  assert.match(smoke, /memeland_admin_locale=fa/);
  assert.match(smoke, /memeland_admin_locale=en/);
  assert.match(smoke, /document\.documentElement\.dir === "rtl"/);
});

test("Admin messages are independent and the login and shared navigation consume them", async () => {
  const messages = await source("src/lib/i18n/admin-messages.ts");
  const header = await source("src/components/admin-header.tsx");
  const loginPage = await source("src/app/admin/login/page.tsx");
  const loginForm = await source("src/app/admin/login/login-form.tsx");
  const layout = await source("src/app/admin/layout.tsx");

  for (const phrase of ["Dashboard", "داشبورد", "Articles", "مقالات", "Welcome back.", "خوش برگشتید."]) {
    assert.ok(messages.includes(phrase), "missing Admin translation: " + phrase);
  }
  assert.match(header, /getAdminMessages\(locale\)/);
  assert.match(header, /<AdminLanguageToggle initialLocale=\{locale\} \/>/);
  assert.match(header, /<ThemeToggle locale=\{locale\}/);
  assert.match(loginPage, /<AdminLanguageToggle initialLocale=\{locale\} \/>/);
  assert.match(loginPage, /<AdminLoginForm locale=\{locale\} \/>/);
  assert.match(loginForm, /getAdminMessages\(locale\)/);
  assert.match(layout, /getRequestAdminLocale/);
  assert.match(layout, /locale=\{locale\}/);
});

test("Admin locale preference never changes the signed public/content locale", async () => {
  const proxy = await source("src/proxy.ts");
  const request = await source("src/lib/i18n/request.ts");
  const messages = await source("src/lib/i18n/messages.ts");

  assert.match(proxy, /const locale = isAdminPath\s*\?\s*"en"\s*:/);
  assert.match(proxy, /requestHeaders\.set\(LOCALE_HEADER_NAME, locale\)/);
  assert.match(request, /readTrustedLocale\(await headers\(\)\)/);
  assert.match(messages, /const messageCatalog = \{/);
  assert.doesNotMatch(messages, /adminMessages/);
});
