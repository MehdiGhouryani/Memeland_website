import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Open Graph locale follows the canonical route locale", async () => {
  const metadata = await readFile(join(root, "src/lib/metadata.ts"), "utf8");
  assert.match(metadata, /path === "\/en" \|\| path\.startsWith\("\/en\/"\)/);
  assert.match(metadata, /locale: "en_US" : "fa_IR"/);
  assert.match(metadata, /locale,/);
});
