import assert from "node:assert/strict";
import { resolve } from "node:path";

export async function assertCallValidation(context, origin, projectId, outputDirectory) {
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    const pageResponse = await page.goto(
      origin + "/admin/calls/new?opportunityId=" + encodeURIComponent(projectId),
    );
    assert.ok(pageResponse?.ok(), "Call editor must open");
    await page.waitForLoadState("networkidle");
    assert.equal(await page.locator("#call-opportunity").inputValue(), projectId);

    await page.locator("#call-title").fill("First title");
    assert.equal(await page.locator("#call-slug").inputValue(), "first-title");
    await page.locator("#call-slug").fill("Invalid slug!");
    await page.locator("#call-title").fill("CI Call validation draft");
    assert.equal(await page.locator("#call-slug").inputValue(), "Invalid slug!");
    await page.locator("#call-thesis").fill(
      "This test-only thesis is long enough to satisfy the existing Call contract without creating a draft.",
    );
    await page.locator("#call-quote-symbol").fill("USDC");
    await page.locator("#call-entry-min").fill("0.002");
    await page.locator("#call-entry-max").fill("0.001");
    await page.locator("#call-targets").fill("TP1|0.003\nTP2|0.004");
    await page.locator("#call-invalidation-rule").fill(
      "A close below the documented test-only level invalidates this draft setup.",
    );

    const createResponse = page.waitForResponse((response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === "/api/admin/calls",
    );
    await page.getByRole("button", { name: "CREATE CALL DRAFT", exact: true }).click();
    assert.equal((await createResponse).status(), 400, "invalid Call draft must be rejected by the real API");

    const slug = page.locator("#call-slug");
    const slugError = page.locator("#call-field-error-slug");
    const entryMax = page.locator("#call-entry-max");
    const entryMaxError = page.locator("#call-field-error-entryMax");
    await slugError.waitFor();
    await entryMaxError.waitFor();
    assert.match(await slugError.innerText(), /letters or numbers|lowercase/i);
    assert.match(await entryMaxError.innerText(), /greater than or equal/i);
    assert.equal(await slug.getAttribute("aria-invalid"), "true");
    assert.equal(await slug.getAttribute("aria-describedby"), "call-field-error-slug");
    assert.equal(await entryMax.getAttribute("aria-invalid"), "true");
    assert.equal(await entryMax.getAttribute("aria-describedby"), "call-field-error-entryMax");

    await slug.fill("valid-call-validation");
    assert.equal(await slug.getAttribute("aria-invalid"), null, "correcting a field clears only its own error");
    assert.equal(await slugError.count(), 0);
    assert.equal(await page.locator("form [role='alert']").count(), 0,
      "correcting a Call field must also clear the stale form-level validation alert");
    assert.equal(await entryMax.getAttribute("aria-invalid"), "true", "unrelated field errors remain visible");
    assert.equal(await page.locator("#call-title").inputValue(), "CI Call validation draft");

    const beforeUnloadPrevented = await page.evaluate(() => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    });
    assert.equal(beforeUnloadPrevented, true, "unsaved Call changes must register a beforeunload guard");

    if (outputDirectory) {
      await page.screenshot({
        path: resolve(outputDirectory, "mobile-admin-call-validation.png"),
        fullPage: true,
      });
    }

    const retryResponse = page.waitForResponse((response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === "/api/admin/calls",
    );
    await page.getByRole("button", { name: "CREATE CALL DRAFT", exact: true }).click();
    assert.equal((await retryResponse).status(), 400);
    assert.equal(await slug.getAttribute("aria-invalid"), null);
    assert.equal(await entryMax.getAttribute("aria-invalid"), "true");
  } finally {
    await page.close();
  }
}
