import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const sourcePath = join(process.cwd(), "src/modules/content/performance-contracts.ts");

async function loadContracts() {
  const source = await readFile(sourcePath, "utf8");
  const temporaryPath = join(
    dirname(fileURLToPath(import.meta.url)),
    ".performance-contracts-" + randomUUID() + ".mjs",
  );
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  await writeFile(temporaryPath, transpiled, { flag: "wx" });
  return {
    contracts: await import(pathToFileURL(temporaryPath).href),
    cleanup: () => unlink(temporaryPath).catch(() => undefined),
  };
}

test("canonical performance decimal schema accepts exact decimal strings without Number coercion", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    for (const value of [
      "0",
      "1",
      "1234567890123456789012345678901234567890",
      "0.00000000000000000012345678901234567890123456789",
      "-0.00000000000000000012345678901234567890123456789",
      "1.25",
    ]) {
      const parsed = contracts.canonicalPerformanceDecimalSchema.parse(value);
      assert.equal(parsed, value);
      assert.equal(typeof parsed, "string");
    }
  } finally {
    await cleanup();
  }
});

test("canonical performance decimal schema rejects ambiguous and non-canonical input", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    for (const value of [
      "",
      " ",
      " 1",
      "1 ",
      "+1",
      "01",
      "00.1",
      "1.0",
      "1.2300",
      ".5",
      "1.",
      "1e-8",
      "1E8",
      "NaN",
      "Infinity",
      "-0",
      "0x10",
      "1,25",
      "1\n",
      "1\\" + "2",
    ]) {
      assert.equal(
        contracts.canonicalPerformanceDecimalSchema.safeParse(value).success,
        false,
        JSON.stringify(value),
      );
    }
    assert.equal(
      contracts.canonicalPerformanceDecimalSchema.safeParse("0." + "1".repeat(65)).success,
      false,
      "fractional scale is explicitly bounded",
    );
    assert.equal(
      contracts.canonicalPerformanceDecimalSchema.safeParse("1".repeat(97)).success,
      false,
      "total string length is bounded",
    );
  } finally {
    await cleanup();
  }
});

test("positive and non-negative wrappers enforce sign rules without floating-point coercion", async () => {
  const { contracts, cleanup } = await loadContracts();
  try {
    assert.equal(contracts.positivePerformanceDecimalSchema.safeParse("0.0001").success, true);
    assert.equal(contracts.positivePerformanceDecimalSchema.safeParse("0").success, false);
    assert.equal(contracts.positivePerformanceDecimalSchema.safeParse("-0.1").success, false);
    assert.equal(contracts.nonNegativePerformanceDecimalSchema.safeParse("0").success, true);
    assert.equal(contracts.nonNegativePerformanceDecimalSchema.safeParse("0.0001").success, true);
    assert.equal(contracts.nonNegativePerformanceDecimalSchema.safeParse("-0.1").success, false);

    const precise = "0.00000000000000000012345678901234567890123456789";
    assert.equal(contracts.positivePerformanceDecimalSchema.parse(precise), precise);
  } finally {
    await cleanup();
  }
});
