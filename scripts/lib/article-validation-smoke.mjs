import assert from "node:assert/strict";
import { resolve } from "node:path";

export async function assertArticleValidation(context, origin, outputDirectory) {
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok((await page.goto(origin + "/admin/articles/new"))?.ok(), "Article editor must open");
    await page.waitForLoadState("networkidle");
    assert.ok(await page.locator("#article-category").inputValue(), "Article validation requires an existing category");
    const title = "A browser validation draft";
    const excerpt = "A preserved summary for testing Article validation feedback without creating a record.";
    await page.locator("#article-title").fill("First title");
    assert.equal(await page.locator("#article-slug").inputValue(), "first-title");
    await page.locator("#article-excerpt").fill(excerpt);
    await page.locator("#article-slug").fill("Invalid slug!");
    await page.locator("#article-title").fill(title);
    assert.equal(await page.locator("#article-slug").inputValue(), "Invalid slug!");
    const response = page.waitForResponse((candidate) => candidate.request().method() === "POST" && new URL(candidate.url()).pathname === "/api/admin/articles");
    await page.getByRole("button", { name: "CREATE DRAFT", exact: true }).click();
    assert.equal((await response).status(), 400, "invalid slug must be rejected by the real API");
    const field = page.locator("#article-slug");
    const error = page.locator("#article-error-slug");
    await error.waitFor();
    assert.match(await error.innerText(), /letters or numbers|lowercase/i);
    assert.equal(await field.getAttribute("aria-invalid"), "true");
    assert.equal(await field.getAttribute("aria-describedby"), "article-error-slug");
    assert.equal(await page.locator("#article-title").inputValue(), title);
    assert.equal(await page.locator("#article-excerpt").inputValue(), excerpt);
    await field.scrollIntoViewIfNeeded();
    if (outputDirectory) await page.screenshot({ path: resolve(outputDirectory, "mobile-admin-article-validation.png") });
    await field.fill("valid-slug");
    assert.equal(await field.getAttribute("aria-invalid"), null, "correcting a field clears its error");
    assert.equal(await error.count(), 0);
    assert.equal(await page.locator("form [role='alert']").count(), 0,
      "correcting an Article field must also clear the stale form-level validation alert");
    assert.equal(await page.locator("#article-title").inputValue(), title);

    const editorUrl = page.url();
    const sourceLibraryLink = page.getByRole("link", { name: /MANAGE SOURCE LIBRARY/i });
    page.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.dismiss();
    });
    await sourceLibraryLink.click();
    assert.equal(page.url(), editorUrl, "cancelling in-app navigation must keep the editor open");
    assert.equal(await page.locator("#article-title").inputValue(), title,
      "cancelling in-app navigation must preserve the unsaved title");

    page.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.accept();
    });
    await sourceLibraryLink.click();
    await page.waitForURL((url) => url.pathname === "/admin/sources");
  } finally {
    await page.close();
  }
}
