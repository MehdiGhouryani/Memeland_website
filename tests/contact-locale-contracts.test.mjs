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
  assert.match(messages, /CONTACT MEMELAND/);
  assert.match(messages, /راه‌های ارتباطی MemeLand/);
  assert.match(messages, /Verified contact details are not public yet/);
  assert.match(messages, /اطلاعات تماس هنوز منتشر نشده است/);
});

test("Contact route does not publish unverified contact destinations", async () => {
  const page = await readFile(join(root, "src/app/contact/page.tsx"), "utf8");
  assert.match(page, /contact-placeholder/);
  assert.doesNotMatch(page, /href=/);
  assert.match(page, /indexable: false/);
});
