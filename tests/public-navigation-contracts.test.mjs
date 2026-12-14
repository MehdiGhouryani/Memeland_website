import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("desktop navigation follows the approved primary and utility hierarchy", async () => {
  const header = await readFile(join(root, "src/components/site-header.tsx"), "utf8");
  const primary = header.match(/<div className="site-nav__primary">([\s\S]*?)<\/div>/)?.[1];
  const utilities = header.match(/<div className="site-nav__utilities">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(primary, "desktop primary navigation must exist");
  assert.ok(utilities, "desktop utility navigation must exist");

  const paths = [...primary.matchAll(/path="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(paths, ["/track-record", "/market", "/research", "/about"]);
  assert.match(primary, /site-nav__link--market/);
  assert.doesNotMatch(utilities, /path="\/market"/, "Market must remain a primary destination");
  assert.match(utilities, /path="\/member\/login"/);
  assert.match(utilities, /LanguageSwitcher/);
  assert.match(utilities, /ThemeToggle/);
});

test("desktop navigation controls have readable type and practical hit areas", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(css, /\.site-nav__primary \.site-nav__link\s*\{[\s\S]*?min-height:\s*44px[\s\S]*?font-size:\s*14px/s);
  assert.match(css, /\.site-nav__link--member\s*\{[\s\S]*?min-height:\s*44px[\s\S]*?font-size:\s*12px/s);
  assert.match(css, /\.site-nav__utilities \.theme-toggle\s*\{[\s\S]*?min-height:\s*44px[\s\S]*?font-size:\s*12px/s);
  assert.match(css, /@media \(min-width:\s*851px\) and \(max-width:\s*1100px\)/);
  const compactDesktop = css.slice(css.indexOf("@media (min-width: 851px) and (max-width: 1100px)"));
  assert.match(compactDesktop, /\\.site-nav__primary \\.site-nav__link\\s*\\{[\\s\\S]*?font-size:\\s*13px/s);
  assert.match(compactDesktop, /\\.site-nav__link--market\\s*\\{[\\s\\S]*?font-size:\\s*12px/s);
  assert.match(compactDesktop, /\\.site-nav__link--member\\s*\\{[\\s\\S]*?font-size:\\s*12px/s);
  assert.match(compactDesktop, /\\.site-nav__link--language\\s*\\{[\\s\\S]*?font-size:\\s*12px/s);
  assert.match(compactDesktop, /\\.site-nav__utilities \\.theme-toggle\\s*\\{[\\s\\S]*?font-size:\\s*12px/s);
});
