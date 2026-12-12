import assert from "node:assert/strict";
import { auditPage } from "./responsive-smoke.mjs";

const report = "artifacts/public-a11y.jsonl";

export const publicScenarios = [
  ...["home", "about", "contact", "track-record", "research", "article-detail", "opportunities",
    "opportunity-detail", "calls-detail", "updates", "market", "market-private-locked", "member-login",
    "otp-error", "member-account"].flatMap((name) => [name + "-fa", name + "-en"]),
  "admin-login", "updates-search-fa",
];

// Hold a mocked response until the browser has rendered its pending state.
async function whilePending(page, url, trigger, check, status) {
  const handler = async (route) => {
    await page.locator('form[aria-busy="true"]').waitFor();
    await check();
    await route.fulfill({ status, json: status === 200 ? { success: true } : { message: "Test failure" } });
  };
  await page.route(url, handler, { times: 1 });
  await Promise.all([page.waitForResponse(url), trigger.click()]);
  await page.locator('form[aria-busy="false"]').waitFor();
}

async function checkLoginRecovery(page, locale, theme) {
  const send = "**/api/member-auth/email-otp/send-verification-otp";
  const verify = "**/api/member-auth/sign-in/email-otp";
  const submit = page.locator('form button[type="submit"]');
  const input = page.locator('input[type="email"]');
  const error = page.locator("#member-login-error");
  const recipient = "qa-forms@memeland.test";
  await page.waitForLoadState("networkidle");
  await input.fill("first@memeland.test");
  await whilePending(page, send, submit, async () => {
    assert.equal(await input.isEditable(), false);
    assert.ok(await submit.isDisabled());
  }, 500);
  await error.waitFor();
  await input.fill(recipient);
  await error.waitFor({ state: "detached" });
  await whilePending(page, send, submit, async () => {
    assert.equal(await input.isEditable(), false);
  }, 200);
  const otp = page.locator('input[autocomplete="one-time-code"]');
  await otp.waitFor();
  assert.equal(await page.locator(".member-login__email-target").innerText(), recipient);
  const resend = page.locator("form button[type=button]").last();
  const resendLabel = await resend.innerText();
  await otp.focus();
  await page.keyboard.insertText("۰١٢- ۳۴۵");
  assert.equal(await otp.inputValue(), "012345");
  assert.ok(await submit.isEnabled());
  await otp.fill("۱۲۳۴۵۶");
  await whilePending(page, verify, submit, async () => {
    assert.equal(await otp.isEditable(), false);
    assert.equal(await resend.innerText(), resendLabel);
    assert.ok(await resend.isDisabled());
  }, 400);
  await error.waitFor();
  assert.equal(await page.locator('form + [role="status"], #member-login-error + [role="status"]').count(), 0);
  assert.equal(await otp.inputValue(), "123456");
  await auditPage(page, theme, "otp-error-" + locale, report);
  await otp.fill("12345");
  await error.waitFor({ state: "detached" });
  const verifyLabel = await submit.innerText();
  for (const status of [500, 200]) {
    await whilePending(page, send, resend, async () => {
      assert.equal(await submit.innerText(), verifyLabel);
      assert.ok(await submit.isDisabled());
    }, status);
    assert.equal(await otp.inputValue(), status === 500 ? "12345" : "");
  }
  assert.ok(await otp.evaluate((field) => field === document.activeElement));
  await page.locator("form button[type=button]").first().click();
  await input.waitFor();
  assert.equal(await input.inputValue(), recipient);
  assert.ok(await input.evaluate((field) => field === document.activeElement));
  assert.equal(await page.locator("#member-login-error, form + [role=status]").count(), 0);
}

export async function auditPublic(browser, origin, targets) {
  if (!process.env.AXE_MODULE_PATH) return;
  for (const theme of ["dark", "light"]) {
    const context = await browser.newContext();
    try {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      const page = await context.newPage();
      for (const target of targets) {
        if (target.expectedRedirectPath) continue;
        const url = new URL(target.path, origin);
        const response = await page.goto(url.href);
        assert.ok(response?.ok(), target.name);
        assert.equal(new URL(page.url()).pathname, url.pathname);
        assert.equal(await page.locator("html").getAttribute("lang"), target.locale);
        await auditPage(page, theme, target.name, report);
        if (target.name.startsWith("member-login-")) await checkLoginRecovery(page, target.locale, theme);
      }
    } finally {
      await context.close();
    }
  }
}

export async function auditMemberAccount(context, origin) {
  if (!process.env.AXE_MODULE_PATH) return;
  const page = await context.newPage();
  try {
    for (const theme of ["light", "dark"]) {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      for (const locale of ["fa", "en"]) {
        const path = locale === "en" ? "/en/member" : "/member";
        // Match the local English rewrite origin used by the sign-out smoke.
        await page.setExtraHTTPHeaders(locale === "en"
          ? { "X-Forwarded-Host": new URL(origin).host, "X-Forwarded-Proto": "http" }
          : {});
        const response = await page.goto(origin + path);
        assert.ok(response?.ok());
        assert.equal(new URL(page.url()).pathname, path);
        assert.equal(await page.locator("html").getAttribute("lang"), locale);
        await page.locator(".member-account").waitFor();
        await auditPage(page, theme, "member-account-" + locale, report);
      }
    }
  } finally {
    await page.close();
  }
}
