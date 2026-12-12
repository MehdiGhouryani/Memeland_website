import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();

test("Source create and owner-only metadata forms map validation and protect unsaved changes", async () => {
  const [create, edit, validation, smoke, guard] = await Promise.all([
    readFile(join(root, "src/app/admin/sources/source-form.tsx"), "utf8"),
    readFile(join(root, "src/app/admin/sources/[sourceReferenceId]/source-reference-metadata-form.tsx"), "utf8"),
    readFile(join(root, "src/modules/content/source-form-validation.tsx"), "utf8"),
    readFile(join(root, "scripts/lib/source-validation-smoke.mjs"), "utf8"),
    readFile(join(root, "src/modules/content/use-unsaved-changes.ts"), "utf8"),
  ]);

  for (const source of [create, edit]) {
    assert.match(source, /sourceValidationErrors\(result\)/);
    assert.match(source, /aria-busy=\{pending\}/);
    assert.match(source, /useUnsavedChanges\(\)/);
    assert.doesNotMatch(source, /addEventListener\("beforeunload"/);
    assert.match(source, /setDirty\(false\)/);
    for (const field of ["canonicalUrl", "title", "publisher", "publishedAt"]) {
      assert.ok(source.includes('<SourceFieldError field="' + field + '"'), field);
    }
  }

  assert.equal((guard.match(/addEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.equal((guard.match(/removeEventListener\("beforeunload"/g) ?? []).length, 1);
  assert.match(edit, /window\.confirm/);
  assert.match(validation, /aria-invalid/);
  assert.match(validation, /aria-describedby/);
  assert.match(smoke, /credential-bearing Source URLs must be rejected/);
  assert.match(smoke, /invalid shared Source corrections must be rejected/);
  assert.match(smoke, /assertUnsavedChangeGuard/);
  assert.match(smoke, /stale form-level validation alert/);
  assert.match(smoke, /cancelling Source navigation must preserve the corrected URL/);
  assert.match(smoke, /cancelling metadata navigation must preserve the corrected URL/);
  assert.match(create, /delete next\._form/);
  assert.match(edit, /delete next\._form/);
});
