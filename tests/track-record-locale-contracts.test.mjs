import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Track Record uses localized content and localized metadata while remaining no-index", async () => {
  const page = await readFile(join(root, "src/app/track-record/page.tsx"), "utf8");
  const messages = await readFile(join(root, "src/lib/i18n/messages.ts"), "utf8");
  assert.match(page, /getRequestLocale/);
  assert.match(page, /getMessages\(locale\)\.performance/);
  assert.match(page, /localizePathname\("\/track-record", locale\)/);
  assert.match(page, /indexable: false/);
  assert.match(page, /compact/);
  assert.match(messages, /A clear view of results\./);
  assert.match(messages, /نتایج، روشن و قابل‌بررسی\./);
  assert.match(messages, /Clarity before numbers\./);
  assert.match(messages, /شفافیت، پیش از اعداد\./);
});

test("Track Record does not invent performance figures or external performance links", async () => {
  const page = await readFile(join(root, "src/app/track-record/page.tsx"), "utf8");
  assert.doesNotMatch(page, /returnPercent|grossReturn|netReturn|winRate|href=/);
  assert.match(page, /indexable: false/);
});
