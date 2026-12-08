import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("issued Call detail uses compact responsive title and readable record metadata", async () => {
  const page = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(page, /description=\{\x60\$\{call\.opportunity\.name\}[\s\S]*?compact/);
  assert.match(page, /className="call-detail__meta mb-10/);
  assert.match(css, /\.call-detail__meta\s*\{[^}]*font-size:\s*12px;/);
});

test("Call detail keeps the public/private entitlement boundary and exact numeric renderers", async () => {
  const page = await readFile(join(root, "src/app/calls/[slug]/page.tsx"), "utf8");
  const dal = await readFile(join(root, "src/modules/content/public-call-dal.ts"), "utf8");
  assert.match(page, /getPublishedCallDetail/);
  assert.match(page, /if \(!member\?\.hasAlphaPlus\) return null/);
  assert.match(page, /getAlphaPlusCallDetail/);
  assert.match(page, /call-detail__numeric/);
  assert.match(page, /target\.price/);
  assert.match(page, /call\.invalidationPrice/);
  assert.match(dal, /getPublishedCallDetail/);
});
