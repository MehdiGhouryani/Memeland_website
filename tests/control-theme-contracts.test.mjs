import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";

async function tsxFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? tsxFiles(path) : path.endsWith(".tsx") ? [path] : [];
  }));
  return groups.flat();
}

test("visible text/select controls use the common theme states rather than legacy color patches", async () => {
  const missing = [];
  for (const file of await tsxFiles(join(process.cwd(), "src"))) {
    const content = await readFile(file, "utf8");
    const ast = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(ast);
        const attributes = node.attributes.properties.filter(ts.isJsxAttribute);
        const classes = attributes.find((attribute) => attribute.name.getText(ast) === "className")?.initializer;
        if (classes && ts.isStringLiteral(classes)) {
          assert.doesNotMatch(classes.text, /bg-\[#(?:090d12|0b1118|101720)\]|text-\[#0b1713\]|(?:^|:)text-white(?:\s|$)/, file);
        }
        if (["input", "select", "textarea"].includes(tag)) {
          const type = attributes.find((attribute) => attribute.name.getText(ast) === "type")?.initializer;
          if (!(type && ts.isStringLiteral(type) && ["checkbox", "radio", "hidden"].includes(type.text))) {
            if (!(classes && ts.isStringLiteral(classes) && classes.text.split(/\s+/).includes("form-control"))) missing.push(file);
          }
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }
  assert.deepEqual(missing, []);
});

test("control states have one stylesheet and no important-based Light form override", async () => {
  const styles = await readFile("src/styles/controls.css", "utf8");
  const globals = await readFile("src/app/globals.css", "utf8");
  assert.doesNotMatch(styles, /!important/);
  assert.doesNotMatch(globals, /html\[data-theme="light"\] :is\(input, textarea, select\)/);
  assert.match(styles, /\.form-control\[aria-invalid="true"\]/);
  assert.match(styles, /\.form-control\[readonly\]/);
  assert.match(styles, /\.form-control:disabled/);
  assert.match(styles, /\.form-control:focus-visible/);
  assert.match(styles, /\.action-primary:hover:where\(:not\(:disabled\)\)/);
});
