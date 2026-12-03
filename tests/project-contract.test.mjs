import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

async function sourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await sourceFiles(path));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(path);
  }
  return files;
}

test("bot integration stays disabled by default", async () => {
  const env = await readFile(join(root, ".env.example"), "utf8");
  assert.match(env, /^BOT_INTEGRATION_ENABLED="false"$/m);
});

test("public application contains no placeholder contact or sample content", async () => {
  const files = await sourceFiles(join(root, "src", "app"));
  const forbidden = /memeland\.example|lorem ipsum|replace with .*before launch/i;
  const matches = [];
  for (const file of files) {
    const content = await readFile(file, "utf8");
    if (forbidden.test(content)) matches.push(file.replace(root + "/", ""));
  }
  assert.deepEqual(matches, []);
});

test("project control file exists", async () => {
  const project = await readFile(join(root, "PROJECT.md"), "utf8");
  assert.match(project, /Single source of truth/);
  assert.match(project, /MVP delivery roadmap/);
});

test("committed npm lockfile matches the package manifest", async () => {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
  assert.equal(lock.lockfileVersion, 3);
  assert.deepEqual(lock.packages[""].dependencies, manifest.dependencies);
  assert.deepEqual(lock.packages[""].devDependencies, manifest.devDependencies);
});
