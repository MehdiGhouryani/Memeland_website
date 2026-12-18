import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("shared public footer exposes only the official Telegram channel and Instagram", async () => {
  const footer = await readFile(join(root, "src/components/site-footer.tsx"), "utf8");
  assert.match(footer, /https:\/\/t\.me\/memetrend_fa/);
  assert.match(footer, /https:\/\/www\.instagram\.com\/memeland_pro\//);
  assert.doesNotMatch(footer, /memeland_assist/);
  assert.match(footer, /site-footer__socials/);
  assert.match(footer, /aria-label=\{link\.label\}/);
  assert.match(footer, /target="_blank"\s+rel="noopener noreferrer"/);
  assert.match(footer, /<SocialIcon platform=\{link\.platform\} \/>/);
});

test("about page social cards use the matching minimal icons and keep support available there", async () => {
  const about = await readFile(join(root, "src/app/about/page.tsx"), "utf8");
  assert.match(about, /SocialIcon/);
  assert.match(about, /memetrend_fa/);
  assert.ok(about.includes("href: supportUrl") && about.includes("handle: supportHandle"));
  assert.match(about, /memeland_pro/);
  assert.match(about, /<SocialIcon platform=\{platform\} \/>/);
  assert.match(about, /target="_blank"\s+rel="noopener noreferrer"/);
});

test("global footer is shared and keeps mobile links and social icons easy to reach", async () => {
  const layout = await readFile(join(root, "src/app/layout.tsx"), "utf8");
  const smoke = await readFile(join(root, "scripts/lib/mobile-navigation-smoke.mjs"), "utf8");
  const pageFrame = await readFile(join(root, "src/components/page-frame.tsx"), "utf8");
  const home = await readFile(join(root, "src/app/page.tsx"), "utf8");
  const notFound = await readFile(join(root, "src/app/not-found.tsx"), "utf8");
  const styles = await readFile(join(root, "src/styles/site-footer.css"), "utf8");

  assert.match(layout, /globals\.css[\s\S]*site-footer\.css/);
  assert.match(smoke, /"X-Forwarded-Proto": "http"/);
  assert.match(pageFrame, /<SiteFooter locale=\{locale\} \/>/);
  assert.match(home, /<SiteFooter locale=\{locale\} \/>/);
  assert.match(notFound, /<SiteFooter locale=\{locale\} \/>/);
  assert.match(styles, /@media \(max-width: 850px\)/);
  assert.match(styles, /grid-template-columns: minmax\(0, 1fr\) auto/);
  assert.match(styles, /min-height: 40px/);
  assert.match(styles, /width: 40px/);
  assert.match(styles, /@media \(max-width: 850px\)[\s\S]*min-height: 44px/);
  assert.match(styles, /@media \(max-width: 850px\)[\s\S]*width: 44px/);
  assert.match(styles, /@media \(max-width: 850px\)[\s\S]*\.site-footer__socials\s*\{[^}]*grid-column: 2;[^}]*grid-row: 1;/s);
  assert.match(styles, /@media \(max-width: 850px\)[\s\S]*\.site-footer__links\s*\{[^}]*grid-row: 2;/s);
});

test("mobile navigation follows the reading direction and keeps Home in the center", async () => {
  const nav = await readFile(join(root, "src/components/mobile-bottom-nav.tsx"), "utf8");
  const styles = await readFile(join(root, "src/styles/mobile-navigation.css"), "utf8");
  const layout = await readFile(join(root, "src/app/layout.tsx"), "utf8");

  assert.match(nav, /dir=\{locale === "fa" \? "rtl" : "ltr"\}/);
  assert.match(nav, /site-mobile-bottom__icon/);
  assert.match(nav, /site-mobile-bottom__label/);
  const order = [
    nav.indexOf('path: "/track-record"'),
    nav.indexOf('path: "/market"'),
    nav.indexOf('path: "/"'),
    nav.indexOf('path: "/research"'),
    nav.indexOf('path: "/about"'),
  ];
  assert.ok(order.every((position) => position >= 0));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.match(styles, /direction: inherit/);
  assert.match(styles, /grid-template-columns: repeat\(5, minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.site-mobile-bottom__link--home \.site-mobile-bottom__icon\s*\{[^}]*width: 48px;[^}]*height: 48px;/s);
  assert.match(styles, /@media \(max-width: 380px\)/);
  assert.match(layout, /mobile-navigation\.css/);
});

test("public Persian copy uses direct language and avoids vague brand slogans", async () => {
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(messages, /بازار را بررسی کنید/);
  assert.match(messages, /این صفحه پیدا نشد/);
  assert.match(messages, /بررسی بازار DEX و خبرهای پروژه‌ها/);
  assert.doesNotMatch(messages, /فراتر از هیاهو|در میان شلوغی گم شده‌اید|پژوهش پیش از ترویج/);
});
