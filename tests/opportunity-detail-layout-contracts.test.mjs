import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Opportunity profile uses a compact responsive header and explicit metadata hierarchy", async () => {
  const page = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.match(page, /description=\{project\.summary\}\s+compact/);
  assert.match(page, /className="project-detail__meta mb-10/);
  assert.match(page, /className="project-detail__type rounded-full/);
  assert.match(css, /\.project-detail__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.project-detail__type\s*\{[^}]*font-size:\s*11px;/);
});

test("Opportunity profile retains published Call linkage, source provenance and disclaimer", async () => {
  const page = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  assert.match(page, /getPublishedCallsForOpportunity/);
  assert.match(page, /localizePathname\("\/calls\/" \+ call\.slug, locale\)/);
  assert.match(page, /project\.sources\.map/);
  assert.match(page, /project\.thesis/);
  assert.match(page, /project\.risks\.map/);
  assert.match(page, /project\.catalysts/);
  assert.match(page, /copy\.disclaimer/);
  assert.match(page, /notFound\(\)/);
});
