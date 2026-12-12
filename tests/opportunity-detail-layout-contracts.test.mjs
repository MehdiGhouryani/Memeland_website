import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Opportunity profile uses a compact responsive header and explicit metadata hierarchy", async () => {
  const page = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  const content = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  const css = await readFile(join(root, "src/app/globals.css"), "utf8");

  assert.match(page, /description=\{project\.summary\}\s+compact/);
  assert.match(content, /className="project-detail__meta mb-10/);
  assert.match(content, /className="project-detail__type rounded-full/);
  assert.match(css, /\.project-detail__meta\s*\{[^}]*font-size:\s*12px;/);
  assert.match(css, /\.project-detail__type\s*\{[^}]*font-size:\s*11px;/);
});

test("Opportunity profile retains published Call linkage, source provenance and disclaimer", async () => {
  const page = await readFile(join(root, "src/app/projects/[slug]/page.tsx"), "utf8");
  const content = await readFile(join(root, "src/components/opportunity-detail-content.tsx"), "utf8");
  assert.match(page, /getPublishedCallsForOpportunity/);
  assert.match(content, /localizePathname\("\/calls\/" \+ call\.slug, locale\)/);
  assert.match(content, /project\.sources\.map/);
  assert.match(content, /project\.thesis/);
  assert.match(content, /project\.risks\.map/);
  assert.match(content, /project\.catalysts/);
  assert.match(content, /copy\.disclaimer/);
  assert.match(page, /notFound\(\)/);
});

test("narrow detail pages reserve a date row during font loading", async () => {
  const css = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 480px\)\s*\{\s*:is\(\.project-detail__meta, \.call-detail__meta\) > time\s*\{\s*flex-basis: 100%/);
});
