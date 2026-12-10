import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("About page uses the geometric MemeLand emblem scene instead of the frog illustration", async () => {
  const page = await source("src/app/about/page.tsx");
  const scene = await source("src/components/brand/memeland-emblem-scene.tsx");
  const messages = await source("src/lib/i18n/messages.ts");

  assert.match(page, /MemeLandEmblemScene/);
  assert.match(page, /<MemeLandEmblemScene alt=\{copy\.imageAlt\}/);
  assert.doesNotMatch(page, /next\/image|memeland-frog-coin\.webp|قورباغه|frog/i);
  assert.match(scene, /viewBox="0 0 640 560"/);
  assert.match(scene, /role="img" aria-label=\{alt\}/);
  assert.match(scene, /MEMELAND/);
  assert.match(messages, /A luminous three-dimensional geometric M emblem/);
  assert.match(messages, /نشان هندسی سه‌بعدی M/);
});

test("About emblem scene has explicit dark/light palettes and reduced-motion handling", async () => {
  const styles = await source("src/components/brand/memeland-emblem-scene.module.css");

  assert.match(styles, /--scene-emblem-highlight:/);
  assert.match(styles, /:global\(html\[data-theme="light"\]\) \.memeland-emblem-scene/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(styles, /animation: none !important/);
  assert.match(styles, /@media \(max-width: 720px\)/);
});

test("About visual card uses semantic surfaces so it adapts to both themes", async () => {
  const css = await source("src/app/globals.css");

  const start = css.indexOf("/* Dedicated MemeLand meme-culture art");
  const end = css.indexOf("/* MemeLand wordmark", start);
  assert.ok(start >= 0 && end > start, "the About artwork styles must remain a focused section");
  const aboutStyles = css.slice(start, end);

  assert.match(aboutStyles, /background:[\s\S]*var\(--surface\)/);
  assert.match(aboutStyles, /border:[\s\S]*var\(--line\)/);
  assert.doesNotMatch(aboutStyles, /linear-gradient\(145deg, rgba\(20, 38, 32/);
});
