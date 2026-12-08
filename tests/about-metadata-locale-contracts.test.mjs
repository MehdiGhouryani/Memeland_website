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
});
