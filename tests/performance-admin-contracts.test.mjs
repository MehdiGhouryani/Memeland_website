import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const sourcePath = join(process.cwd(), "src/modules/content/performance-admin-contracts.ts");
async function loadContracts() {
  const source = await readFile(sourcePath, "utf8");
  const temporaryPath = join(dirname(fileURLToPath(import.meta.url)), ".performance-admin-contracts-" + randomUUID() + ".mjs");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  await writeFile(temporaryPath, transpiled, { flag: "wx" });
  return { contracts: await import(pathToFileURL(temporaryPath).href), cleanup: () => unlink(temporaryPath).catch(() => undefined) };
}

test("Performance inventory query accepts only supported states and bounded search", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    assert.deepEqual(contracts.adminPerformanceListQuerySchema.parse({}), { page: 1, pageSize: 20 });
    assert.deepEqual(contracts.adminPerformanceListQuerySchema.parse({
      q: " BTC/USDT ", status: "IN_REVIEW", page: "3", pageSize: "25",
    }), { q: "BTC/USDT", status: "IN_REVIEW", page: 3, pageSize: 25 });
    for (const invalid of [
      { status: "PUBLISHED" }, { status: "ARCHIVED" }, { status: "__proto__" },
      { q: "x" }, { q: "x".repeat(101) }, { page: 0 }, { page: 10_001 },
      { pageSize: 51 }, { unknown: "field" },
    ]) {
      assert.equal(contracts.adminPerformanceListQuerySchema.safeParse(invalid).success, false, JSON.stringify(invalid));
    }
  } finally { await cleanup(); }
});
