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
  assert.match(messages, /We cover DEX markets and new projects\./);
  assert.match(messages, /بازار DEX و پروژه‌های تازه را بررسی می‌کنیم\./);
  assert.match(messages, /How we review projects/);
  assert.match(messages, /چطور پروژه‌ها را بررسی می‌کنیم/);
});
