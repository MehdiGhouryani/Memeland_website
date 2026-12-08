import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("a single Call is rendered with a centered, bounded Market card layout", async () => {
  const component = await readFile(join(root, "src/modules/calls/call-directory-view.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.match(component, /dayCalls\.length === 1 \? " call-card-grid--single" : ""/);
  assert.match(css, /\.call-card-grid--single\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*\}/s);
  assert.match(css, /\.call-card-grid--single\s+\.call-card\s*\{[^}]*width:\s*min\(100%,\s*560px\);[^}]*justify-self:\s*center;/s);
});

test("Market keeps functional Call metadata above the compact-text threshold", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(css, /\.call-card__setup,[\s\S]*?\.call-card__footer time\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.call-card__entry-label\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.call-card__metadata\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.call-card__action\s*\{[^}]*font-size:\s*12px;/);
});
