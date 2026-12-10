import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Market filter fields use the active theme's semantic field and text tokens", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const start = css.indexOf(".call-filter__form input,");
  const end = css.indexOf(".call-filter__actions", start);
  assert.ok(start >= 0 && end > start, "the Market filter control styles must remain a focused block");

  const controls = css.slice(start, end);
  assert.match(controls, /background:\s*var\(--field-background\)/);
  assert.match(controls, /color:\s*var\(--text\)/);
  assert.doesNotMatch(controls, /background:\s*#[0-9a-f]{3,8}/i);

  assert.match(css, /--field-background:\s*#090d12/);
  assert.match(css, /html\[data-theme="light"\]\s*\{[\s\S]*--field-background:\s*#ffffff/);
});

test("Chromium smoke inspects Market form colors and contrast in both themes", async () => {
  const smoke = await readFile(join(root, "scripts/smoke-admin-auth.mjs"), "utf8");
  assert.match(smoke, /desktop-market-light-en-filter-open\.png/);
  assert.match(smoke, /desktop-market-dark-en-filter-open\.png/);
  assert.match(smoke, /lightFilterColors\.fields\.every/);
  assert.match(smoke, /field\.contrast >= 4\.5/);
});
