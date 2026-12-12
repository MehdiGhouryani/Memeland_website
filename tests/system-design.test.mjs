import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { posix } from "node:path";
import test from "node:test";
import ts from "typescript";

const read = (path) => readFileSync(path, "utf8");
const modules = ["calls", "content", "identity"];
const adapters = new Set([
  "app/api/auth/[...all]/route.ts",
  "app/api/member-auth/[...all]/route.ts",
  "app/api/health/ready/route.ts",
]);

// Include re-exports and literal dynamic imports as well as static imports.
function inspect(file, source) {
  const result = [];
  function visit(node) {
    const specifier = ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
      ? node.moduleSpecifier
      : ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(tree) === "require") ? node.arguments[0] : undefined;
    if (specifier && ts.isStringLiteralLike(specifier)) {
      const path = specifier.text;
      result.push(path.startsWith(".") ? posix.join(posix.dirname(file), path)
        : path.startsWith("@/") ? posix.normalize(path.slice(2)) : path);
    }
    ts.forEachChild(node, visit);
  }
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  visit(tree);
  const client = tree.statements.some((node) => ts.isExpressionStatement(node) &&
    ts.isStringLiteral(node.expression) && node.expression.text === "use client");
  const server = tree.statements.some((node) => ts.isImportDeclaration(node) &&
    !node.importClause && node.moduleSpecifier.text === "server-only");
  return { deps: result, client, server };
}

function violations(file, source) {
  const errors = [];
  const { deps, client, server } = inspect(file, source);
  const ui = file.startsWith("components/") || client;
  if (/-(service|dal)\.ts$/.test(file) && !server) errors.push("missing server-only");
  for (const dep of deps) {
    if (!file.startsWith("app/") && dep.startsWith("app/")) errors.push("reverse route dependency");
    const database = /^(lib\/prisma|generated\/prisma|@prisma\/|better-sqlite3)/.test(dep);
    if (database && (ui || (file.startsWith("app/") && !adapters.has(file)))) errors.push("direct database dependency");
  }
  return errors;
}

test("system v1 · route direction, storage adapters and server services", () => {
  const dirs = readdirSync("src/modules", { withFileTypes: true }).filter((d) => d.isDirectory());
  assert.deepEqual(dirs.map((d) => d.name).sort(), modules);
  const errors = [];
  for (const name of readdirSync("src", { recursive: true })) {
    const file = name.replaceAll("\\", "/");
    if (file.startsWith("generated/") || !/\.tsx?$/.test(file)) continue;
    for (const error of violations(file, read("src/" + file))) errors.push(file + " · " + error);
  }
  assert.deepEqual(errors, []);
  assert.match(read("prisma/schema.prisma"), /datasource\s+\w+\s*\{\s*provider\s*=\s*"sqlite"/);
});

test("system v1 · guard rejects representative boundary regressions", () => {
  assert.deepEqual(violations("modules/content/example-service.ts", ""), ["missing server-only"]);
  assert.deepEqual(violations("components/card.tsx", 'export { X } from "../app/page"'), ["reverse route dependency"]);
  assert.deepEqual(violations("modules/content/editor.tsx", '/* editor */ "use client"; import "@/lib/prisma"'), ["direct database dependency"]);
  for (const example of ['import("@/lib/prisma")', 'require("../../lib/prisma")', 'import db from "better-sqlite3"']) {
    assert.deepEqual(violations("app/foo/page.tsx", example), ["direct database dependency"]);
  }
});

test("system v1 · both palettes expose matching tokens and the diagram uses their actual colors", () => {
  const css = read("src/app/globals.css");
  const svg = read("docs/system-design.svg");
  const tokens = (selector) => new Map([...css.split(selector)[1].split("}")[0]
    .matchAll(/--([\w-]+):\s*([^;]+);/g)].filter(([, key]) => !key.startsWith("font-"))
    .map(([, key, value]) => [key, value]));
  const dark = tokens(":root {");
  const light = tokens('html[data-theme="light"] {');
  assert.deepEqual([...dark.keys()].sort(), [...light.keys()].sort());
  for (const [theme, palette] of Object.entries({ dark, light })) {
    for (const key of ["bg", "surface", "text", "muted", "accent", "danger"]) {
      const swatch = svg.match(new RegExp(`id="${theme}-${key}"[^>]*fill="(#[a-f0-9]{6})"`));
      assert.ok(swatch, theme + " " + key);
      assert.equal(swatch[1], palette.get(key), theme + " " + key);
    }
  }
});
