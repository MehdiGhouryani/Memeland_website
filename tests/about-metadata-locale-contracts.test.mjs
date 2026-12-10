import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("About page metadata follows the active Persian or English locale", async () => {
  const page = await readFile(join(root, "src/app/about/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(page, /generateMetadata/);
  assert.match(page, /getMessages\(locale\)\.about/);
  assert.match(page, /localizePathname\("\/about", locale\)/);
  assert.match(messages, /Meme culture\. Market curiosity\./);
  assert.match(messages, /فرهنگ میم\. کنجکاوی بازار\./);
  assert.doesNotMatch(page, /title: "About"/);
  assert.match(messages, /MemeLand brings a distinct visual identity/);
  assert.match(messages, /هویت بصری و متمایز می‌سازد/);
  assert.doesNotMatch(page, /memeland-frog-coin|next\\/image/);
});

test("About page uses the geometric MemeLand emblem scene instead of the frog illustration", async () => {
  const page = await readFile(join(root, "src/app/about/page.tsx"), "utf8");
  const scene = await readFile(join(root, "src/components/brand/memeland-emblem-scene.tsx"), "utf8");
  const styles = await readFile(join(root, "src/components/brand/memeland-emblem-scene.module.css"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");

  assert.match(page, /MemeLandEmblemScene/);
  assert.match(page, /<MemeLandEmblemScene alt=\{copy\.imageAlt\}/);
  assert.doesNotMatch(page, /memeland-frog-coin\.webp|قورباغه|frog/i);
  assert.match(scene, /viewBox="0 0 640 560"/);
  assert.match(scene, /role="img" aria-label=\{alt\}/);
  assert.match(styles, /:global\(html\[data-theme="light"\]\)/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(messages, /A luminous three-dimensional geometric M emblem/);
  assert.match(messages, /نشان هندسی سه‌بعدی M/);
});

test("About visual card uses semantic surfaces for dark and light themes", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const start = css.indexOf("/* About page identity scene");
  const end = css.indexOf("/* MemeLand wordmark", start);
  assert.ok(start >= 0 && end > start);
  const aboutStyles = css.slice(start, end);
  assert.match(aboutStyles, /var\(--surface-raised\)/);
  assert.match(aboutStyles, /var\(--surface\)/);
  assert.match(aboutStyles, /var\(--line\)/);
  assert.doesNotMatch(aboutStyles, /rgba\(20, 38, 32/);
});
