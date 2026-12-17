import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile("src/lib/metadata.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
});
const { createPageMetadata } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

test("compact bilingual homepage previews share a public square PNG", async () => {
  for (const [path, title] of [["/", "میم‌لند | MemeLand"], ["/en", "MemeLand"]]) {
    const { openGraph, twitter } = createPageMetadata({ path, title: "Headline", description: "Page copy" });
    assert.equal(openGraph.title, title);
    assert.equal(twitter.title, title);
    assert.equal(twitter.card, "summary");
    assert.equal(openGraph.description, twitter.description);
    assert.ok(openGraph.description.length < 90);
    assert.deepEqual(twitter.images, openGraph.images);
    const [image] = openGraph.images;
    assert.equal(image.type, "image/png");
    assert.match(image.url, /^\/brand\/[a-z0-9-]+\.png$/);
    const png = await readFile("public" + image.url);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), image.width);
    assert.equal(png.readUInt32BE(20), image.height);
    assert.equal(image.width, image.height);
    assert.ok(image.width >= 200 && png.length < 64 * 1024);
  }
});

test("shared deep links retain their page title and description", () => {
  const page = createPageMetadata({ path: "/en/research/story", title: "Story", description: "Excerpt" });
  assert.equal(page.openGraph.title, "Story | MemeLand");
  assert.equal(page.twitter.description, "Excerpt");
  assert.equal(page.openGraph.url, "/en/research/story");
});
