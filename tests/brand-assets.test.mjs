import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";
import { test } from "node:test";

const root = process.cwd();
const brandDirectory = join(root, "public", "brand");

async function inspectWebp(path) {
  const bytes = await readFile(path);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", "WebP must use a RIFF container");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", "WebP signature must be present");

  let offset = 12;
  let width = null;
  let height = null;
  let hasAlpha = false;
  while (offset + 8 <= bytes.length) {
    const chunk = bytes.toString("ascii", offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (chunk === "VP8X") {
      assert.ok(length >= 10, "extended WebP header must be complete");
      const flags = bytes[start];
      hasAlpha = (flags & 0x10) !== 0;
      width = 1 + bytes.readUIntLE(start + 4, 3);
      height = 1 + bytes.readUIntLE(start + 7, 3);
    } else if (chunk === "VP8 ") {
      assert.ok(length >= 10, "lossy WebP frame header must be complete");
      assert.deepEqual([...bytes.subarray(start + 3, start + 6)], [0x9d, 0x01, 0x2a],
        "lossy WebP frame sync code must be present");
      width = bytes.readUInt16LE(start + 6) & 0x3fff;
      height = bytes.readUInt16LE(start + 8) & 0x3fff;
    }
    offset = start + length + (length % 2);
  }

  return { bytes: bytes.length, width, height, hasAlpha };
}

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await sourceFiles(path));
    else if (/\.(?:ts|tsx)$/.test(entry.name)) result.push(path);
  }
  return result;
}

test("Market radar is a compact transparent 128px WebP", async () => {
  const asset = await inspectWebp(join(brandDirectory, "memeland-market-radar.webp"));
  assert.equal(asset.width, 128);
  assert.equal(asset.height, 128);
  assert.equal(asset.hasAlpha, true, "radar mark must preserve its transparent background");
  assert.ok(asset.bytes < 8 * 1024, `radar mark exceeds the 8 KB budget: ${asset.bytes}`);
});

test("supporting identity assets stay confined to their approved public sections", async () => {
  const files = await sourceFiles(join(root, "src"));
  const frogUsers = [];
  const radarUsers = [];

  for (const path of files) {
    const source = await readFile(path, "utf8");
    if (source.includes("/brand/memeland-frog-coin.webp")) frogUsers.push(relative(root, path));
    if (source.includes("/brand/memeland-market-radar.webp")) radarUsers.push(relative(root, path));
  }

  assert.deepEqual(frogUsers, []);
  assert.deepEqual(radarUsers, ["src/app/market/page.tsx"]);

  const brandMark = await readFile(join(root, "src", "components", "brand-mark.tsx"), "utf8");
  const header = await readFile(join(root, "src", "components", "site-header.tsx"), "utf8");
  const footer = await readFile(join(root, "src", "components", "site-footer.tsx"), "utf8");
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");
  assert.match(css, /\.brand-mark\s*\{[^}]*background-image:\s*url\("\/brand\/memeland-emblem\.webp"\);/s);
  assert.doesNotMatch(brandMark, /next\/image|memeland-emblem\.webp/);
  assert.doesNotMatch(brandMark + header + footer, /memeland-frog-coin\.webp|memeland-market-radar\.webp/);
});

test("MemeLand wordmark keeps its Latin reading order inside Persian RTL layouts", async () => {
  const component = await readFile(join(root, "src", "components", "brand-mark.tsx"), "utf8");
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");
  assert.match(component, /className="brand-wordmark" dir="ltr" lang="en" aria-label="MemeLand"/);
  assert.match(css, /\.brand-wordmark\s*\{[^}]*direction:\s*ltr;[^}]*unicode-bidi:\s*isolate;/s);
  assert.match(css, /html\[dir="rtl"\]\s+\.brand-wordmark\s*\{[^}]*font-family:\s*var\(--font-space-grotesk\)/s,
    "the dedicated wordmark font must win over the generic RTL Latin-font rule");
});

test("Home Hero uses a compact frog-inspired WebP while keeping the M ribbon primary", async () => {
  const css = await readFile(join(root, "src", "app", "globals.css"), "utf8");
  const home = await readFile(join(root, "src", "app", "page.tsx"), "utf8");
  const asset = await inspectWebp(join(brandDirectory, "memeland-hero-frog.webp"));

  assert.equal(asset.width, 768);
  assert.equal(asset.height, 432);
  assert.equal(asset.hasAlpha, false);
  assert.ok(asset.bytes < 16 * 1024, `Home Hero artwork exceeds the 16 KB budget: ${asset.bytes}`);
  assert.match(css, /\.brand-mark\s*\{[^}]*background-image:\s*url\("\/brand\/memeland-emblem\.webp"\);/s);
  assert.match(home, /src="\/brand\/memeland-hero-frog\.webp"/);
  assert.doesNotMatch(home, /memeland-hero\.webp/);
  assert.doesNotMatch(home, /home-hero__signature-caption/);
  assert.match(css, /@media \(min-width:\s*851px\)[\s\S]*?\.home-hero__signature\s*\{[^}]*aspect-ratio:\s*16\s*\/\s*9/s);
});
