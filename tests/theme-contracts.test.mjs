import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("root document and shared shells read one allow-listed server theme preference", async () => {
  const layout = await source("src/app/layout.tsx");
  const helper = await source("src/lib/theme.ts");
  const siteHeader = await source("src/components/site-header.tsx");
  const adminLayout = await source("src/app/admin/layout.tsx");

  assert.match(layout, /getThemePreference\(\)/);
  assert.match(layout, /data-theme=\{theme\}/);
  assert.match(helper, /cookieStore\.get\("memeland_theme"\)\?\.value === "light" \? "light" : "dark"/);
  assert.match(siteHeader, /export async function SiteHeader/);
  assert.match(siteHeader, /const initialTheme = await getThemePreference\(\)/);
  assert.match(adminLayout, /initialTheme=\{initialTheme\}/);
});

test("theme toggle hydrates from the server preference and remains synchronized", async () => {
  const toggle = await source("src/components/theme-toggle.tsx");

  assert.match(toggle, /initialTheme: Theme/);
  assert.match(toggle, /useState<Theme>\(initialTheme\)/);
  assert.match(toggle, /document\.documentElement\.dataset\.theme = nextTheme/);
  assert.match(toggle, /addEventListener\("memeland-theme-change"/);
  assert.match(toggle, /dispatchEvent\(new Event\("memeland-theme-change"\)\)/);
  assert.match(toggle, /memeland_theme=/);
  assert.match(toggle, /Max-Age=31536000/);
  assert.match(toggle, /aria-pressed=\{theme === "light"\}/);
  assert.match(toggle, /locale === "fa"/);
});

test("public, authenticated Admin and standalone Admin login expose the shared theme control", async () => {
  const siteHeader = await source("src/components/site-header.tsx");
  const adminHeader = await source("src/components/admin-header.tsx");
  const adminLogin = await source("src/app/admin/login/page.tsx");
  const toggle = await source("src/components/theme-toggle.tsx");

  assert.match(siteHeader, /<ThemeToggle locale=\{locale\} initialTheme=\{initialTheme\} \/>/);
  assert.match(adminHeader, /<ThemeToggle locale=\{locale\} initialTheme=\{initialTheme\} \/>/);
  assert.match(adminLogin, /<ThemeToggle locale=\{locale\} initialTheme=\{initialTheme\} \/>/);
  assert.match(toggle, /className="theme-toggle"/);
  assert.match(toggle, /theme-toggle__icon/);
});

test("mobile primary destinations are not duplicated in the secondary menu", async () => {
  const siteHeader = await source("src/components/site-header.tsx");
  const smoke = await source("scripts/smoke-admin-auth.mjs");

  assert.match(siteHeader, /<MobileBottomNav locale=\{locale\} \/>/);
  assert.doesNotMatch(siteHeader, /site-mobile-menu__primary/);
  assert.match(siteHeader, /site-mobile-menu__utility/);
  assert.match(smoke, /mobile menu must not duplicate bottom navigation destinations/);
});

test("both themes define semantic surface, text, status and focus tokens", async () => {
  const css = await source("src/app/globals.css");

  assert.match(css, /html\[data-theme="light"\]\s*\{[\s\S]*--bg:/);
  for (const token of [
    "--surface:",
    "--surface-raised:",
    "--line:",
    "--line-strong:",
    "--text:",
    "--muted:",
    "--accent:",
    "--danger:",
    "--success:",
    "--warning:",
    "--info:",
    "--focus:",
    "--field-background:",
    "--mobile-bottom-background:",
  ]) {
    assert.ok(css.includes(token), token);
  }
  assert.doesNotMatch(css, /--mobile-bottom-background:\s*var\(--mobile-bottom-background\)/);
  assert.match(css, /:focus-visible\{ outline: 2px solid var\(--focus\)/);
  assert.match(css, /@import "\.\.\/styles\/controls\.css"/);
  assert.doesNotMatch(css, /html\[data-theme="light"\] :is\(input, textarea, select\)/);
  assert.match(css, /html\[data-theme="light"\] \.site-mobile-menu__panel/);
  assert.match(css, /\.theme-toggle:hover/);
  assert.match(css, /\.panel\{\s*background: var\(--panel-background\)/);
});

test("empty surfaces and hover states have targeted bilingual browser contrast coverage", async () => {
  const css = await source("src/app/globals.css");
  const regression = await source("scripts/lib/theme-regression-smoke.mjs");
  const smoke = await source("scripts/smoke-admin-auth.mjs");
  assert.match(css, /\.brand-empty-state\s*\{[^}]*background:\s*var\(--empty-state-background\)/);
  assert.match(smoke, /await assertThemeRegressions\(browser, localOrigin, outputDirectory\)/);
  assert.match(regression, /primary\.hover\(\)/);
  assert.match(regression, /ratio >= 4\.5/);
  assert.match(regression, /\["fa", "en"\]/);
  assert.match(regression, /\[1440, 390\]/);
});

test("global error restores only the explicit allow-listed theme and has standalone Light tokens", async () => {
  const globalError = await source("src/app/global-error.tsx");
  const fallback = await source("public/runtime-error-fallback.css");
  assert.match(globalError, /document\.cookie\.split\(";"\)/);
  assert.match(globalError, /cookie\.trim\(\) === "memeland_theme=light"/);
  assert.match(globalError, /document\.documentElement\.dataset\.theme = lightTheme \? "light" : "dark"/);
  assert.match(fallback, /html\[data-theme="light"\]/);
  assert.match(fallback, /color-scheme: light/);
  assert.match(fallback, /:focus-visible\s*\{[^}]*outline:/);
  assert.doesNotMatch(fallback, /@import/);
});
