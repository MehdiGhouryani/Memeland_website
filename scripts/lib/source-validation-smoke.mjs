import assert from "node:assert/strict";
import { resolve } from "node:path";

async function assertUnsavedChangeGuard(page) {
  const prevented = await page.evaluate(() => {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  });
  assert.equal(prevented, true, "edited Source forms must guard unsaved changes");
}

export async function assertSourceValidation(context, origin, sourceReferenceId, outputDirectory) {
  const createPage = await context.newPage();
  try {
    await createPage.setViewportSize({ width: 390, height: 844 });
    assert.ok((await createPage.goto(origin + "/admin/sources"))?.ok(), "Source library must open");
    await createPage.waitForLoadState("networkidle");
    await createPage.locator("#source-url").fill("https://user:password@example.com/private");
    await createPage.locator("#source-title").fill("CI Source validation draft");

    const createResponse = createPage.waitForResponse((response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === "/api/admin/sources",
    );
    await createPage.getByRole("button", { name: "ADD SOURCE", exact: true }).click();
    assert.equal((await createResponse).status(), 400, "credential-bearing Source URLs must be rejected by the real API");

    const createUrl = createPage.locator("#source-url");
    const createError = createPage.locator("#source-error-canonicalUrl");
    await createError.waitFor();
    assert.match(await createError.innerText(), /public HTTP\(S\)|credentials/i);
    assert.equal(await createUrl.getAttribute("aria-invalid"), "true");
    assert.equal(await createUrl.getAttribute("aria-describedby"), "source-error-canonicalUrl");
    assert.equal(await createUrl.inputValue(), "https://user:password@example.com/private");
    await assertUnsavedChangeGuard(createPage);
    if (outputDirectory) {
      await createPage.screenshot({
        path: resolve(outputDirectory, "mobile-admin-source-create-validation.png"),
        fullPage: true,
      });
    }
    await createUrl.fill("https://example.com/ci-source-validation-corrected");
    assert.equal(await createUrl.getAttribute("aria-invalid"), null);
    assert.equal(await createError.count(), 0);
    assert.equal(await createPage.locator("#source-title").inputValue(), "CI Source validation draft");
  } finally {
    await createPage.close();
  }

  const editPage = await context.newPage();
  try {
    await editPage.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      (await editPage.goto(origin + "/admin/sources/" + encodeURIComponent(sourceReferenceId)))?.ok(),
      "Owner must be able to open shared Source metadata",
    );
    await editPage.waitForLoadState("networkidle");
    await editPage.locator("#source-edit-url").fill("https://user:password@example.com/private");
    editPage.once("dialog", (dialog) => dialog.accept());

    const editResponse = editPage.waitForResponse((response) =>
      response.request().method() === "PATCH" &&
      new URL(response.url()).pathname === "/api/admin/sources/" + sourceReferenceId,
    );
    await editPage.getByRole("button", { name: "SAVE SOURCE METADATA", exact: true }).click();
    assert.equal((await editResponse).status(), 400, "invalid shared Source corrections must be rejected by the real API");

    const editUrl = editPage.locator("#source-edit-url");
    const editError = editPage.locator("#source-error-canonicalUrl");
    await editError.waitFor();
    assert.match(await editError.innerText(), /public HTTP\(S\)|credentials/i);
    assert.equal(await editUrl.getAttribute("aria-invalid"), "true");
    assert.equal(await editUrl.getAttribute("aria-describedby"), "source-error-canonicalUrl");
    assert.equal(await editUrl.inputValue(), "https://user:password@example.com/private");
    await assertUnsavedChangeGuard(editPage);
    if (outputDirectory) {
      await editPage.screenshot({
        path: resolve(outputDirectory, "mobile-admin-source-edit-validation.png"),
        fullPage: true,
      });
    }
    await editUrl.fill("https://example.com/ci-source-edit-validation-corrected");
    assert.equal(await editUrl.getAttribute("aria-invalid"), null);
    assert.equal(await editError.count(), 0);
  } finally {
    await editPage.close();
  }
}
