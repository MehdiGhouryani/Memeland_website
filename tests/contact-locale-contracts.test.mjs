import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Contact route localizes page copy and metadata for both supported locales", async () => {
  const page = await readFile(join(root, "src/app/contact/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(page, /getRequestLocale/);
  assert.match(page, /getMessages\(locale\)\.contact/);
  assert.match(page, /localizePathname\("\/contact", locale\)/);
  assert.match(page, /indexable: false/);
  assert.match(messages, /CONTACT/);
  assert.match(messages, /تماس/);
  assert.match(messages, /Follow MemeLand/);
  assert.match(messages, /راه‌های ارتباط با ما/);
});

test("Contact route publishes the supplied contact destinations", async () => {
  const page = await readFile(join(root, "src/app/contact/page.tsx"), "utf8");
  assert.match(page, /contact-placeholder/);
  assert.match(page, /https:\/\/t\.me\/memetrend_fa/);
  assert.match(page, /https:\/\/t\.me\/memeland_assist/);
  assert.match(page, /https:\/\/www\.instagram\.com\/memeland_pro\//);
  assert.match(page, /indexable: false/);
});
