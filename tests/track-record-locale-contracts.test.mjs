import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
const root = process.cwd();

test("Track Record uses localized evidence-first content and remains no-index", async () => {
  const page = await readFile(join(root, "src/app/track-record/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(page, /getRequestLocale/);
  assert.match(page, /getMessages\(locale\)\.performance/);
  assert.match(page, /localizePathname\("\/track-record", locale\)/);
  assert.match(page, /indexable: false/);
  assert.match(page, /priceMovementTitle/);
  assert.match(page, /paperSignalTitle/);
  assert.match(page, /actualExecutionTitle/);
  assert.match(messages, /No verified public performance figures are available yet\./);
  assert.match(messages, /هنوز آمار عملکرد عمومیِ تأییدشده‌ای منتشر نشده است\./);
  assert.match(messages, /Performance with evidence and context\./);
  assert.match(messages, /عملکرد، همراه با شواهد و زمینه\./);
});

test("Track Record never invents figures or conflates outcome types", async () => {
  const page = await readFile(join(root, "src/app/track-record/page.tsx"), "utf8");
  assert.doesNotMatch(page, /returnPercent|grossReturn|netReturn|winRate|\d+(?:\.\d+)?%/);
  assert.match(page, /indexable: false/);
  assert.match(page, /priceMovementTitle/);
  assert.match(page, /paperSignalTitle/);
  assert.match(page, /actualExecutionTitle/);
});
