import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Opportunity directory uses a compact header and centers a single published card", async () => {
  const page = await readFile(join(root, "src/app/projects/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.match(page, /description=\{copy\.description\}\s+compact/);
  assert.match(page, /projects\.items\.length === 1 \? " opportunity-card-grid--single" : ""/);
  assert.match(css, /\.opportunity-card-grid--single\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);[^}]*\}/s);
  assert.match(css, /\.opportunity-card-grid--single\s+\.opportunity-card\s*\{[^}]*width:\s*min\(100%,\s*560px\);[^}]*justify-self:\s*center;/s);
});

test("Opportunity card functional metadata stays readable", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  assert.match(css, /\.opportunity-card__topline\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.opportunity-card__type\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.opportunity-card__identity span\s*\{[^}]*font-size:\s*11px;/);
  assert.match(css, /\.opportunity-card__footer\s*\{[^}]*font-size:\s*12px;/);
});
