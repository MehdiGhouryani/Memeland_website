import { auditMemberAccount } from "./public-accessibility.mjs";
import { checkWidths } from "./responsive-smoke.mjs";
import assert from "node:assert/strict";
import { resolve } from "node:path";

// Run after all other Member checks: the last action revokes the real session.
export async function assertMemberSignOut(browser, origin, cookieHeader, host, outputDirectory) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    extraHTTPHeaders: { "X-Forwarded-Host": host, "X-Forwarded-Proto": "https" },
  });
  await context.addCookies(cookieHeader.split("; ").map((pair) => {
    const separator = pair.indexOf("=");
    return { name: pair.slice(0, separator), value: pair.slice(separator + 1), url: origin.replace(/^http:/, "https:"), secure: true };
  }));
  const page = await context.newPage();
  const signOutUrl = "**/api/member-auth/sign-out";
  try {
    await auditMemberAccount(context, origin);
    for (const [path, label, errorText] of [
      ["/member", "خروج از حساب", "خروج از حساب انجام نشد. لطفاً دوباره تلاش کنید."],
      ["/en/member", "SIGN OUT", "Sign out could not be completed. Please try again."],
    ]) {
      await page.setExtraHTTPHeaders(path.startsWith("/en/")
        ? { "X-Forwarded-Host": new URL(origin).host, "X-Forwarded-Proto": "http" }
        : { "X-Forwarded-Host": host, "X-Forwarded-Proto": "https" });
      assert.ok((await page.goto(origin + path))?.ok(), path + ": member account must open");
      await page.waitForLoadState("networkidle");
      await checkWidths(page, path);
      await page.route(signOutUrl, (route) => route.fulfill({
        status: 500, contentType: "application/json", body: JSON.stringify({ message: "Test failure" }),
      }));
      const button = page.getByRole("button", { name: label, exact: true });
      await button.click();
      const error = page.locator('.member-account [role="alert"]');
      await error.waitFor();
      assert.equal(await error.innerText(), errorText);
      assert.equal(new URL(page.url()).pathname, path, "failure must keep the Member on the account page");
      assert.equal(await button.isEnabled(), true, "failure must permit retry");
      if (outputDirectory) await page.screenshot({ path: resolve(outputDirectory, `member-signout-failure-${path.startsWith("/en/") ? "en" : "fa"}.png`) });
      await page.unroute(signOutUrl);
    }
    // The local HTTP browser represents the canonical HTTPS deployment origin.
    // Keep the API's normal origin check enabled while testing the real endpoint.
    await page.route(signOutUrl, (route) => route.continue({
      headers: { ...route.request().headers(), origin: `https://${host}`, "x-forwarded-host": host, "x-forwarded-proto": "https" },
    }));
    const response = page.waitForResponse((candidate) =>
      candidate.request().method() === "POST" && new URL(candidate.url()).pathname === "/api/member-auth/sign-out",
    );
    await page.getByRole("button", { name: "SIGN OUT", exact: true }).click();
    assert.equal((await response).status(), 200, "retry must use the real Member sign-out endpoint");
    await page.waitForURL((url) => url.pathname === "/en");
  } finally {
    await context.close();
  }
}
