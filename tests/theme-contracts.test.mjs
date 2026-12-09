import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("root document reads only the allow-listed persisted theme preference", async () => {
  const layout = await source("src/app/layout.tsx");
  const toggle = await source("src/components/theme-toggle.tsx");

  assert.match(layout, /import \{ cookies \} from "next\/headers"/);
  assert.match(layout, /cookieStore\.get\("memeland_theme"\)\?\.value === "light" \? "light" : "dark"/);
  assert.match(layout, /data-theme=\{theme\}/);
  assert.match(toggle, /type Theme = "dark" \| "light"/);
  assert.match(toggle, /document\.documentElement\.dataset\.theme = nextTheme/);
  assert.match(toggle, /addEventListener\("memeland-theme-change"/);
  assert.match(toggle, /dispatchEvent\(new Event\("memeland-theme-change"\)\)/);
  assert.match(toggle, /memeland_theme=/);
  assert.match(toggle, /Max-Age=31536000/);
  assert.match(toggle, /aria-pressed=\{theme === "light"\}/);
  assert.match(toggle, /locale === "fa"/);
});

test("public and Admin navigation expose the same persistent theme control", async () => {
  const siteHeader = await source("src/components/site-header.tsx");
  const adminHeader = await source("src/components/admin-header.tsx");
  const toggle = await source("src/components/theme-toggle.tsx");

  assert.match(siteHeader, /<ThemeToggle locale=\{locale\} \/>/);
  assert.match(siteHeader, /<ThemeToggle locale=\{locale\} \/>[\s\S]*site-mobile-menu/);
  assert.match(adminHeader, /<ThemeToggle locale="en" \/>/);
  assert.match(toggle, /className="theme-toggle"/);
  assert.match(toggle, /theme-toggle__icon/);
});

test("light theme has semantic token values for surfaces, text, borders, fields and focus", async () => {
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
    "--field-background:",
    "--mobile-bottom-background:",
  ]) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /html\[data-theme="light"\] :is\(input, textarea, select\)/);
  assert.match(css, /html\[data-theme="light"\] \.site-mobile-menu__panel/);
  assert.match(css, /\.theme-toggle:hover/);
  assert.match(css, /\.panel\{\s*background: var\(--panel-background\)/);
});
