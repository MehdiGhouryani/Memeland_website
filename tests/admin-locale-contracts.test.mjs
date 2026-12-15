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
  assert.match(header, /<AdminLanguageToggle \/>/);
  assert.match(header, /<ThemeToggle locale=\{locale\}/);
  assert.match(loginPage, /<AdminLanguageToggle \/>/);
  assert.match(loginPage, /<AdminLoginForm locale=\{locale\} \/>/);
  assert.match(loginForm, /getAdminMessages\(locale\)/);
  assert.match(layout, /getRequestAdminLocale/);
  assert.match(layout, /locale=\{locale\}/);
  const provider = await source("src/components/admin-locale-provider.tsx");
  const toggle = await source("src/components/admin-language-toggle.tsx");
  assert.match(layout, /<AdminLocaleProvider initialLocale=\{locale\}>/);
  assert.match(provider, /createContext<AdminLocaleContextValue \| null>/);
  assert.match(provider, /export function useAdminTranslator/);
  assert.match(toggle, /setLocale\(nextLocale\)/);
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


test("Admin workspace pages use the independent locale for visible copy", async () => {
  const pages = [
    "src/app/admin/page.tsx",
    "src/app/admin/articles/page.tsx",
    "src/app/admin/articles/new/page.tsx",
    "src/app/admin/articles/categories/page.tsx",
    "src/app/admin/projects/page.tsx",
    "src/app/admin/projects/new/page.tsx",
    "src/app/admin/project-updates/page.tsx",
    "src/app/admin/calls/page.tsx",
    "src/app/admin/calls/new/page.tsx",
    "src/app/admin/performance/page.tsx",
    "src/app/admin/performance/[performanceRecordId]/page.tsx",
    "src/app/admin/sources/page.tsx",
    "src/app/admin/sources/[sourceReferenceId]/page.tsx",
    "src/app/admin/audit/page.tsx",
    "src/app/admin/members/page.tsx",
    "src/app/admin/team/page.tsx",
    "src/app/admin/team/[adminId]/sessions/page.tsx",
    "src/app/admin/articles/[translationId]/page.tsx",
    "src/app/admin/articles/[translationId]/edit/page.tsx",
    "src/app/admin/articles/[translationId]/preview/page.tsx",
    "src/app/admin/articles/[translationId]/revisions/[revisionNumber]/page.tsx",
    "src/app/admin/projects/[translationId]/page.tsx",
    "src/app/admin/projects/[translationId]/edit/page.tsx",
    "src/app/admin/projects/[translationId]/preview/page.tsx",
    "src/app/admin/projects/[translationId]/revisions/[revisionNumber]/page.tsx",
    "src/app/admin/projects/[translationId]/updates/new/page.tsx",
    "src/app/admin/project-updates/[translationId]/page.tsx",
    "src/app/admin/project-updates/[translationId]/edit/page.tsx",
    "src/app/admin/project-updates/[translationId]/preview/page.tsx",
    "src/app/admin/project-updates/[translationId]/revisions/[revisionNumber]/page.tsx",
    "src/app/admin/calls/[callId]/page.tsx",
    "src/app/admin/calls/[callId]/edit/page.tsx",
  ];
  for (const path of pages) {
    const page = await source(path);
    assert.match(page, /getRequestAdminLocale/, path + " must resolve the Admin locale");
    assert.match(page, /translateAdminText/, path + " must translate static Admin copy");
  }
});

test("Admin client editors use the shared locale state", async () => {
  const paths = [
    "src/modules/content/article-editor.tsx",
    "src/modules/content/project-editor.tsx",
    "src/modules/content/call-editor.tsx",
    "src/modules/content/rich-text-block-editor.tsx",
    "src/modules/content/call-workflow-actions.tsx",
    "src/modules/content/project-workflow-actions.tsx",
    "src/modules/content/revision-restore-button.tsx",
    "src/modules/content/create-translation-button.tsx",
    "src/modules/content/source-reference-list.tsx",
    "src/app/admin/articles/[translationId]/workflow-actions.tsx",
    "src/app/admin/sources/source-form.tsx",
    "src/app/admin/sources/[sourceReferenceId]/source-reference-metadata-form.tsx",
    "src/app/admin/articles/categories/category-form.tsx",
    "src/app/admin/articles/categories/category-translation-form.tsx",
    "src/components/admin-sign-out-button.tsx",
    "src/modules/identity/member-manager.tsx",
    "src/modules/identity/admin-team-manager.tsx",
    "src/modules/identity/admin-team-sessions-manager.tsx",
  ];
  for (const path of paths) {
    const component = await source(path);
    assert.match(component, /useAdminTranslator/, path + " must use the Admin locale context");
  }
});


test("Admin review feedback uses the selected Admin locale", async () => {
  const feedback = await source("src/components/admin-review-feedback.tsx");
  assert.match(feedback, /getRequestAdminLocale/);
  assert.match(feedback, /translateAdminText/);
});


test("Member, team and session management localize controls and dynamic labels", async () => {
  const messages = await source("src/lib/i18n/admin-messages.ts");
  const member = await source("src/modules/identity/member-manager.tsx");
  const team = await source("src/modules/identity/admin-team-manager.tsx");
  const sessions = await source("src/modules/identity/admin-team-sessions-manager.tsx");
  for (const [component, keys] of [
    [member, ["VIP EXPIRY (OPTIONAL)", "Revoke Alpha Plus for {name}?", "{total} total · {count} on this page", "Expires"]],
    [team, ["{count} administrators", "{count} active sessions", "Role for {email}"]],
    [sessions, ["Session created", "Last seen:", "Browser:", "Expires:", "Not recorded", "← BACK TO ADMIN TEAM"]],
  ]) {
    for (const key of keys) {
      assert.ok(component.includes("t(" + JSON.stringify(key) + ")"), key);
      assert.ok(messages.includes(JSON.stringify(key) + ":"), key);
    }
  }
  assert.match(member, /t\(action === "invite" \? "SAVING…" : "CREATE INVITED MEMBER"\)/);
  assert.match(member, /t\(action === "grant" \? "SAVING…" : "GRANT VIP TO INVITED MEMBER"\)/);
  assert.match(team, /t\(option\.label\)/);
  assert.match(team, /t\(admin\.isActive \? "Active" : "Deactivated"\)/);
});


test("Admin editorial controls and list empty states use the Persian catalog", async () => {
  const messages = await source("src/lib/i18n/admin-messages.ts");
  for (const [path, keys] of [
    ["src/modules/content/rich-text-block-editor.tsx", ["+ Link", "BLOCK", "ITEM", "Move block {count} up", "Move block {count} down", "Preview"]],
    ["src/modules/content/call-editor.tsx", ["ENTRY MIN", "ENTRY MAX", "TARGETS", "OPTIONAL"]],
    ["src/app/admin/page.tsx", ["Showing {count} of {total} records.", "records"]],
  ]) {
    const component = await source(path);
    for (const key of keys) {
      assert.ok(component.includes("t(" + JSON.stringify(key) + ")"), key);
      assert.ok(messages.includes(JSON.stringify(key) + ":"), key);
    }
  }
  for (const [path, key] of [
    ["src/app/admin/articles/page.tsx", "NO MATCHING ARTICLES"],
    ["src/app/admin/calls/page.tsx", "NO MATCHING CALLS"],
    ["src/app/admin/project-updates/page.tsx", "NO MATCHING UPDATES"],
  ]) {
    assert.ok((await source(path)).includes("t(filterActive ? " + JSON.stringify(key)), key);
  }
  const smoke = await source("scripts/smoke-admin-auth.mjs");
  assert.match(smoke, /persianEditorialRoutes/);
  assert.match(smoke, /نوع بلوک 1/);
});
