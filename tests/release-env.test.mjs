import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(new URL("../src/lib/env.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText
  .replace('import "server-only";', "")
  .replace('"zod"', JSON.stringify(import.meta.resolve("zod")))
  .replace("export const env = schema.parse(process.env);", "export { schema };");
const { schema } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));
const production = {
  NODE_ENV: "production",
  APP_URL: "https://example.org",
  DATABASE_URL: "file:/data/site.db",
  AUTH_SECRET: "a".repeat(40),
  MEMBER_AUTH_SECRET: "b".repeat(40),
  MEMBER_EMAIL_FROM: "test@example.org",
  RESEND_API_KEY: "fixture",
};

test("CI origin exception requires both CI and the reserved test origin", () => {
  const smoke = { ...production, CI: "true", APP_URL: "https://memeland.test", MEMELAND_CI_TRUST_LOOPBACK_ORIGIN: "1" };
  assert.ok(schema.safeParse(smoke).success);
  assert.ok(!schema.safeParse({ ...smoke, CI: undefined }).success);
  assert.ok(!schema.safeParse({ ...smoke, APP_URL: production.APP_URL }).success);
});

test("production requires independent signing secrets", () => {
  assert.ok(schema.safeParse(production).success);
  assert.ok(!schema.safeParse({ ...production, MEMBER_AUTH_SECRET: production.AUTH_SECRET }).success);
});

test("production can serve Telegram members without an email provider", () => {
  assert.ok(schema.safeParse({ ...production, RESEND_API_KEY: "", MEMBER_EMAIL_FROM: "" }).success);
});
