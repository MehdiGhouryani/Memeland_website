import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
const root = process.cwd();

test("About keeps locale-aware metadata, the emblem story and brand principles", async () => {
  const page = await readFile(join(root, "src/app/about/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(page, /getRequestLocale/);
  assert.match(page, /createPageMetadata/);
  assert.match(page, /MemeLandEmblemScene/);
  assert.match(page, /about-principles/);
  assert.match(messages, /A research-led view of emerging DEX markets\./);
  assert.match(messages, /نگاهی پژوهش‌محور به بازارهای نوظهور DEX\./);
  assert.match(messages, /Research before promotion/);
  assert.match(messages, /پژوهش پیش از ترویج/);
});
