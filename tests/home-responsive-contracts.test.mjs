import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Home Hero uses a single readable column at tablet and mobile widths", async () => {
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");
  const breakpoint = css.lastIndexOf("@media (max-width: 850px)");
  assert.notEqual(breakpoint, -1, "a final compact-layout override must exist");

  const compactRules = css.slice(breakpoint);
  assert.match(
    compactRules,
    /\.home-hero--client\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)[^}]*\}/s,
    "the Home Hero must switch to one full-width column below 850px",
  );
});
