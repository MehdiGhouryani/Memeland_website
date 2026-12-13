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

async function checkMobileHome(page, origin, prefix, locale, directory) {
  await page.goto(origin + prefix + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (locale === "fa") {
    const viewport = page.viewportSize();
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ ...viewport, width });
      const shift = await page.locator(".home-hero__title").evaluate((title) => {
        const artwork = document.querySelector(".home-hero__signature");
        const top = artwork.getBoundingClientRect().top;
        try {
          title.style.fontFamily = 'Tahoma, "Segoe UI", Arial, sans-serif';
          return Math.abs(artwork.getBoundingClientRect().top - top);
        } finally {
          title.style.removeProperty("font-family");
        }
      });
      assert.ok(shift < 2, `Persian heading moved artwork by ${shift}px at ${width}px`);
    }
    await page.setViewportSize(viewport);
  }
  const nav = page.locator(".site-mobile-bottom");
  const links = nav.locator("a");
  const current = nav.locator('[aria-current="page"]');
  assert.equal(await current.getAttribute("href"), prefix || "/");
  assert.equal(await links.count(), 4);
  const actions = page.locator(".home-hero__actions a");
  const first = await actions.first().boundingBox();
  const second = await actions.last().boundingBox();
  assert.ok(Math.abs(first.y - second.y) < 2 && Math.min(first.height, second.height) >= 44);
  assert.ok(second.y + second.height < (await nav.boundingBox()).y);
  await page.screenshot({ path: directory + "/touch-home-" + locale + ".png" });

  await links.last().tap();
  await page.waitForURL((url) => url.pathname === prefix + "/research");
  await nav.locator('a[aria-current="page"][href$="/research"]').waitFor();
  await page.locator(".site-mobile-menu summary").tap();
  await page.locator(".site-mobile-menu__link--action").tap();
  const email = page.locator(".member-login-panel input[type=email]");
  await email.waitFor();
  await email.tap();
  await nav.waitFor({ state: "hidden" });
  assert.ok(await email.evaluate((field) => parseFloat(getComputedStyle(field).fontSize) >= 16));
  await email.fill("phone@example.test");
  const { width } = page.viewportSize();
  await page.setViewportSize({ width, height: 380 });
  await email.scrollIntoViewIfNeeded();
  const field = await email.boundingBox();
  assert.ok(field.y >= 0 && field.y + field.height <= 380);
  await page.setViewportSize({ width, height: 740 });
  await email.blur();
  await nav.waitFor();
  assert.equal(await email.inputValue(), "phone@example.test");
}

// Use native taps and GET navigation, including the empty controls sent by browsers.
export async function checkMobileMarket(browser, origin, directory) {
  for (const [locale, width, theme] of [["fa", 320, "dark"], ["en", 390, "light"]]) {
    const context = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width, height: 740 } });
    try {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      const page = await context.newPage();
      const prefix = locale === "fa" ? "" : "/en";
      await checkMobileHome(page, origin, prefix, locale, directory);
      await page.goto(origin + prefix + "/market?channel=PUBLIC", { waitUntil: "networkidle" });
      const summary = page.locator(".call-filter > summary");
      const form = page.locator(".call-filter__form");
      const tabs = page.locator(".call-audience-switch");
      const button = await summary.boundingBox();
      const track = await tabs.boundingBox();
      assert.ok(button.height >= 44 && button.width >= 44 && Math.abs(track.y - button.y) < 2);
      assert.ok(button.x >= track.x + track.width || track.x >= button.x + button.width);
      await summary.tap();
      await form.waitFor();
      assert.ok(await form.locator(".form-control").evaluateAll((fields) => fields.length === 3 &&
        fields.every((field) => field.offsetHeight >= 44 && parseFloat(getComputedStyle(field).fontSize) >= 16)));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: directory + "/touch-market-filters-" + locale + ".png", fullPage: true });
      await form.locator("[name=riskLevel]").selectOption("HIGH");
      await Promise.all([
        page.waitForURL((url) => url.searchParams.get("riskLevel") === "HIGH"),
        form.locator("button").tap(),
      ]);
      const active = page.locator(".market-selection");
      await active.waitFor();
      assert.equal(await form.isVisible(), false);
      assert.equal(await form.locator("[name=riskLevel]").inputValue(), "HIGH");
      assert.match(await tabs.locator('a[href*="ALPHA_PLUS"]').getAttribute("href"), /riskLevel=HIGH/);
      const language = page.locator(".site-mobile-menu a[hreflang]");
      const alternate = new URL(await language.getAttribute("href"), origin);
      assert.equal(alternate.pathname, prefix ? "/market" : "/en/market");
      assert.equal(alternate.searchParams.get("riskLevel"), "HIGH");
      assert.equal(alternate.searchParams.get("channel"), "PUBLIC");
      await active.locator("a").tap();
      await active.waitFor({ state: "detached" });
      const card = page.locator(".call-card").first();
      await card.waitFor();
      const link = card.locator("a");
      assert.equal(await link.count(), 1);
      const href = await link.getAttribute("href");
      await card.scrollIntoViewIfNeeded();
      const rect = await card.boundingBox();
      await page.touchscreen.tap(rect.x + 14, rect.y + 14);
      await page.waitForURL((url) => url.pathname === href);
      await page.setViewportSize({ width: 740, height: width });
      const menu = page.locator(".site-mobile-menu");
      await menu.locator("summary").tap();
      const panel = menu.locator(".site-mobile-menu__panel");
      const bounds = await panel.boundingBox();
      assert.ok(bounds && bounds.y + bounds.height <= (await page.locator(".site-mobile-bottom").boundingBox()).y);
      await page.touchscreen.tap(370, 140);
      await panel.waitFor({ state: "hidden" });
    } finally {
      await context.close();
    }
  }
}
