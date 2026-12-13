import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Home Hero uses a single readable column at tablet and mobile widths", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const breakpoint = css.lastIndexOf("@media (max-width: 850px)");
  assert.notEqual(breakpoint, -1, "a final compact-layout override must exist");

  const compactRules = css.slice(breakpoint);
  assert.match(
    compactRules,
    /\.home-hero--client\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)[^}]*\}/s,
    "the Home Hero must switch to one full-width column below 850px",
  );
});


test("brand-first Home leads with the approach and Track Record, and hides empty update blocks", async () => {
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(home, /home-principles/);
  assert.match(home, /localizePathname\("\/about", locale\)/);
  assert.match(home, /localizePathname\("\/track-record", locale\)/);
  assert.match(home, /latestUpdates\.items\.length > 0/);
  assert.doesNotMatch(home, /BrandEmptyState/);
  assert.match(messages, /Understand the market./);
  assert.match(messages, /بازار را بررسی کنید./);
});

test("primary mobile navigation includes Market and centers Home", async () => {
  const nav = await readFile(join(root, "src/components/mobile-bottom-nav.tsx"), "utf8");
  const header = await readFile(join(root, "src/components/site-header.tsx"), "utf8");
  assert.match(nav, /path: "\/", key: "home"/);
  assert.match(nav, /path: "\/about", key: "about"/);
  assert.match(nav, /path: "\/track-record", key: "trackRecord"/);
  assert.match(nav, /path: "\/research", key: "research"/);
  assert.match(nav, /path: "\/market", key: "market"/);
  assert.ok(nav.indexOf('path: "/track-record"') < nav.indexOf('path: "/market"'));
  assert.ok(nav.indexOf('path: "/market"') < nav.indexOf('path: "/", key: "home"'));
  assert.ok(nav.indexOf('path: "/", key: "home"') < nav.indexOf('path: "/research"'));
  assert.ok(nav.indexOf('path: "/research"') < nav.indexOf('path: "/about"'));
  assert.match(nav, /<SiteNavLink/);
  assert.doesNotMatch(nav, /"use client"/);
  const link = await readFile(join(root, "src/components/site-nav-link.tsx"), "utf8");
  assert.match(link, /aria-current=\{active \? "page" : undefined\}/);
  assert.match(header, /SiteNavLink locale=\{locale\} path="\/track-record"/);
});

test("directory metadata and results share the same pagination and locale inputs", async () => {
  for (const [route, loader, args] of [
    ["research", "getPublishedArticleSummaries", "{ locale, page: pageNumber, pageSize: 24 }"],
    ["projects", "getPublishedProjectSummaries", "query"],
    ["updates", "getPublishedProjectUpdateSummaries", "query"],
  ]) {
    const page = await readFile(join(root, "src/app", route, "page.tsx"), "utf8");
    assert.equal(page.split(loader + "(" + args + ")").length - 1, 2, route);
    assert.match(page, /languageSwitchLinks=\{\{ fa: .*en: /);
  }
});


test("Home visual refinement keeps every existing homepage section and the wide hero artwork", async () => {
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  for (const section of ["home-principles", "home-latest-updates", "home-research-entry", "home-track-record"]) {
    assert.match(home, new RegExp(section), `the existing ${section} section must remain`);
  }
  assert.match(home, /memeland-hero-frog\.webp/);
  const finalHeroRule = css.slice(css.lastIndexOf(".home-hero__signature{"));
  assert.match(finalHeroRule, /aspect-ratio:\s*16\s*\/\s*9/);
});
