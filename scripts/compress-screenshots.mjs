import { readdir, mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const inputDirectory = resolve("artifacts/screenshots");
const outputDirectory = resolve("artifacts/screenshots-webp");
let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch {
  console.warn("[screenshots] sharp is unavailable; retaining the original PNG screenshots.");
  process.exit(0);
}

let entries;
try {
  entries = await readdir(inputDirectory, { withFileTypes: true });
} catch (error) {
  if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
    console.warn("[screenshots] no screenshot directory was produced.");
    process.exit(0);
  }
  throw error;
}

const files = entries.filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".png"));
if (files.length === 0) {
  console.warn("[screenshots] no PNG screenshots were produced.");
  process.exit(0);
}

await mkdir(outputDirectory, { recursive: true });
let sourceBytes = 0;
let outputBytes = 0;
let nextIndex = 0;
const workerCount = Math.min(4, files.length);

async function worker() {
  while (nextIndex < files.length) {
    const index = nextIndex++;
    const entry = files[index];
    const sourcePath = join(inputDirectory, entry.name);
    const outputPath = join(outputDirectory, entry.name.replace(/\\.png$/i, ".webp"));
    const sourceInfo = await stat(sourcePath);
    const result = await sharp(sourcePath)
      .webp({ quality: 94, effort: 5, smartSubsample: true })
      .toFile(outputPath);
    sourceBytes += sourceInfo.size;
    outputBytes += result.size;
  }
}

await Promise.all(Array.from({ length: workerCount }, () => worker()));
const savedPercent = sourceBytes > 0 ? ((1 - outputBytes / sourceBytes) * 100).toFixed(1) : "0.0";
console.log("[screenshots] converted " + files.length + " PNGs to WebP: " + (sourceBytes / 1024 / 1024).toFixed(1) + " MiB -> " + (outputBytes / 1024 / 1024).toFixed(1) + " MiB (" + savedPercent + "% smaller).");
