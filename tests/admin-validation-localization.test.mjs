import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";
import { z } from "zod";

test("Admin validation copy translates actual Zod bounds and preserves English and unknown text", async () => {
  const source = await readFile(join(process.cwd(), "src/lib/i18n/admin-messages.ts"), "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const { translateAdminText: t } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
  const cases = [
    [z.string().min(8), "short", /حداقل ۸ نویسه/],
    [z.string().max(2), "long", /حداکثر ۲ نویسه/],
    [z.array(z.string()).min(1), [], /حداقل ۱ مورد/],
    [z.number().max(5), 8, /حداکثر ۵/],
  ];
  for (const [schema, value, expected] of cases) {
    const result = schema.safeParse(value);
    assert.equal(result.success, false);
    const message = result.error.issues[0].message;
    assert.match(t("fa", message), expected, message);
    assert.equal(t("en", message), message);
  }
  const custom = "The maximum entry must be greater than or equal to the minimum entry.";
  assert.match(t("fa", custom), /حداکثر قیمت ورود/);
  assert.equal(t("en", custom), custom);
  assert.equal(t("fa", "unrecognized diagnostic"), "unrecognized diagnostic");
  assert.equal(t("fa", "toString"), "toString");
});

test("Source errors, filter actions and unsaved navigation use the Admin translator", async () => {
  const read = path => readFile(join(process.cwd(), path), "utf8");
  const [source, filters, guard] = await Promise.all([
    read("src/modules/content/source-form-validation.tsx"),
    read("src/components/admin-list-filters.tsx"),
    read("src/modules/content/use-unsaved-changes.ts"),
  ]);
  assert.match(source, /messages\.map\(t\)\.join/);
  assert.ok(filters.includes('t("Apply filters")'));
  assert.ok(filters.includes('t("Clear")'));
  assert.ok(guard.includes('translateAdminText(locale, "You have unsaved changes. Leave this page?")'));
});


test("RTL Admin keeps machine values LTR and allows either slug direction", async () => {
  const fields = {
  "src/modules/content/article-editor.tsx": {
    "article-slug": "auto"
  },
  "src/modules/content/project-editor.tsx": {
    "project-slug": "auto",
    "opportunity-symbol": "ltr",
    "opportunity-chain": "ltr",
    "opportunity-contract": "ltr",
    "opportunity-website": "ltr",
    "opportunity-dex": "ltr",
    "opportunity-twitter": "ltr",
    "opportunity-telegram": "ltr"
  },
  "src/modules/content/call-editor.tsx": {
    "call-slug": "auto",
    "call-quote-symbol": "ltr",
    "call-entry-min": "ltr",
    "call-entry-max": "ltr",
    "call-targets": "ltr",
    "call-invalidation": "ltr"
  },
  "src/app/admin/sources/source-form.tsx": {
    "source-url": "ltr"
  },
  "src/app/admin/sources/[sourceReferenceId]/source-reference-metadata-form.tsx": {
    "source-edit-url": "ltr"
  }
};
  for (const [path, ids] of Object.entries(fields)) {
    const source = await readFile(join(process.cwd(), path), "utf8");
    for (const [id, direction] of Object.entries(ids)) {
      assert.ok(source.includes('id="' + id + '" dir="' + direction + '"'), id);
    }
  }
  const rich = await readFile(join(process.cwd(), "src/modules/content/rich-text-block-editor.tsx"), "utf8");
  assert.ok(rich.includes('dir="ltr" value={node.href}'));
  assert.ok(rich.includes('dir="ltr" value={block.text}'));
});
