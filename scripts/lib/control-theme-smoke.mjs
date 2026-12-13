import assert from "node:assert/strict";
import { resolve } from "node:path";

export async function assertControlStates(page, label, outputDirectory) {
  const row = page.locator(".admin-directory-row:visible").first();
  if (await row.count()) {
    await row.hover();
    const state = await controlState(row);
    assert.equal(state.background, state.tokens["--row-hover-background"], label + ": directory row hover");
    await page.mouse.move(0, 0);
  }
  const fields = page.locator("input.form-control:visible, textarea.form-control:visible, select.form-control:visible");
  if (!await fields.count()) return;
  await page.mouse.move(0, 0);
  for (const field of await fields.all()) {
    const state = await controlState(field);
    assert.equal(state.background, state.tokens[state.inactive ? "--surface-raised" : "--field-background"], label + ": field surface");
    assert.equal(state.color, state.tokens[state.inactive ? "--muted" : "--text"], label + ": field text");
    if (!state.inactive) {
      assert.ok(contrast(state.color, state.background) >= 4.5, label + ": field text contrast");
      assert.ok(contrast(state.border, state.background) >= 3, label + ": field boundary contrast");
      if (state.placeholder) assert.ok(contrast(state.placeholder, state.background) >= 4.5, label + ": placeholder contrast");
    }
  }

  // Keep locators stable while temporarily changing disabled/readonly states.
  const fieldIndex = await fields.evaluateAll((elements) => {
    const text = elements.findIndex((element) => element.tagName !== "SELECT" && !element.matches(":disabled, [readonly]"));
    return text >= 0 ? text : elements.findIndex((element) => !element.matches(":disabled, [readonly]"));
  });
  if (fieldIndex < 0) return;
  const field = fields.nth(fieldIndex);
  const saved = await field.evaluate((element) => Object.fromEntries(
    ["aria-invalid", "readonly", "disabled"].map((name) => [name, element.getAttribute(name)]),
  ));
  try {
    await field.hover();
    let state = await controlState(field);
    assert.equal(state.border, state.tokens["--field-hover-border"], label + ": hover border");
    await page.keyboard.press("Tab");
    await field.focus();
    state = await controlState(field);
    assert.equal(state.border, state.tokens["--focus"], label + ": focus border must not be masked");
    assert.equal(state.outlineStyle, "solid", label + ": visible keyboard focus");
    assert.equal(state.outlineColor, state.tokens["--focus"], label + ": semantic focus color");
    await field.evaluate((element) => element.setAttribute("aria-invalid", "true"));
    state = await controlState(field);
    assert.equal(state.border, state.tokens["--danger"], label + ": invalid border survives hover/focus");
    if (outputDirectory) await page.screenshot({ path: resolve(outputDirectory, `phase2-field-error-${label}.png`), animations: "disabled" });
    await field.evaluate((element) => { element.removeAttribute("aria-invalid"); element.blur(); });
    if (await field.evaluate((element) => element.tagName !== "SELECT")) {
      await field.evaluate((element) => element.setAttribute("readonly", ""));
      state = await controlState(field);
      assert.equal(state.background, state.tokens["--surface-raised"], label + ": readonly surface");
      assert.equal(state.color, state.tokens["--muted"], label + ": readonly text");
      await field.evaluate((element) => element.removeAttribute("readonly"));
    }
    await field.evaluate((element) => element.setAttribute("disabled", ""));
    state = await controlState(field);
    assert.equal(state.background, state.tokens["--surface-raised"], label + ": disabled surface");
    assert.equal(state.cursor, "not-allowed", label + ": disabled cursor");
  } finally {
    await field.evaluate((element, attributes) => {
      for (const [name, value] of Object.entries(attributes)) {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }
      element.blur();
    }, saved);
    await page.mouse.move(0, 0);
  }

  const actions = page.locator(".action-primary:visible, .button-primary:visible");
  const actionIndex = await actions.evaluateAll((elements) => elements.findIndex((element) => !element.matches(":disabled")));
  if (actionIndex >= 0) {
    const action = actions.nth(actionIndex);
    await action.hover();
    let state = await controlState(action);
    assert.equal(state.background, state.tokens["--accent-hover"], label + ": primary hover");
    assert.ok(contrast(state.color, state.background) >= 4.5, label + ": primary hover contrast");
    if (await action.evaluate((element) => element.tagName === "BUTTON")) {
      try {
        await action.evaluate((element) => element.setAttribute("disabled", ""));
        state = await controlState(action);
        assert.equal(state.background, state.tokens["--accent"], label + ": disabled action must not hover");
        assert.equal(state.cursor, "not-allowed", label + ": disabled action cursor");
      } finally {
        await action.evaluate((element) => element.removeAttribute("disabled"));
      }
    }
    await page.mouse.move(0, 0);
  }
}

export async function assertPublicControlThemes(browser, origin, outputDirectory) {
  for (const theme of ["dark", "light"]) {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    try {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      const page = await context.newPage();
      for (const width of [1440, 768, 360]) {
        await page.setViewportSize({ width, height: 1000 });
        for (const [name, path] of [
          ["member-fa", "/member/login"], ["member-en", "/en/member/login"], ["admin-login", "/admin/login"],
          ["market-fa", "/market?symbol=MLTHEMEEMPTY"], ["opportunities-en", "/en/projects?type=TOKEN"], ["updates-fa", "/updates?q=theme"],
        ]) {
          const label = `${theme}-${name}-${width}`;
          assert.ok((await page.goto(origin + path))?.ok(), label + ": route must render");
          if (name === "market-fa" || name === "opportunities-en") {
            await page.locator(".call-filter > summary, .opportunity-filter > summary").click();
            await page.locator(".call-filter__form, .opportunity-filter__form").waitFor({ state: "visible" });
          }
          assert.ok(await page.locator(".form-control:visible").count(), label + ": expected visible fields");
          await assertControlStates(page, label, outputDirectory);
          if (name.startsWith("member-")) {
            // Presentation-only OTP-step fixture. Real auth/delivery boundaries
            // remain exercised separately by the existing Member E2E smoke.
            const otpUrl = "**/api/member-auth/email-otp/send-verification-otp";
            await page.route(otpUrl, (route) => route.fulfill({
              status: 200, contentType: "application/json", body: JSON.stringify({ success: true }),
            }));
            try {
              await page.waitForLoadState("networkidle");
              await page.locator('input[type="email"]').fill("theme-ui@memeland.test");
              await page.locator('button[type="submit"]').click();
              await page.locator('input[autocomplete="one-time-code"]').waitFor();
              const back = page.locator("form button.action-secondary");
              await back.hover();
              const state = await controlState(back);
              assert.equal(state.color, state.tokens["--text"], label + ": OTP back hover text");
              if (outputDirectory) await page.screenshot({ path: resolve(outputDirectory, `phase2-otp-back-${label}.png`), animations: "disabled" });
            } finally {
              await page.unroute(otpUrl);
            }
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, label + ": no overflow");
        }
      }
    } finally {
      await context.close();
    }
  }
}

async function controlState(locator) {
  await locator.evaluate((element) => Promise.allSettled(
    element.getAnimations().map((animation) => animation.finished),
  ));
  return locator.evaluate((element) => {
    const style = getComputedStyle(element);
    const probe = document.createElement("span");
    // The reduced-motion reset gives every element a tiny transition duration;
    // color probes must resolve tokens immediately rather than interpolate.
    probe.style.setProperty("transition", "none", "important");
    document.body.append(probe);
    const tokens = Object.fromEntries(["--text", "--muted", "--field-background", "--field-border", "--field-hover-border", "--surface-raised", "--focus", "--danger", "--accent", "--accent-hover", "--row-hover-background"].map((name) => {
      probe.style.color = `var(${name})`;
      return [name, getComputedStyle(probe).color];
    }));
    probe.remove();
    return {
      tokens, background: style.backgroundColor, color: style.color, border: style.borderTopColor,
      cursor: style.cursor, outlineStyle: style.outlineStyle, outlineColor: style.outlineColor,
      inactive: element.matches(":disabled, [readonly]"),
      placeholder: element.hasAttribute("placeholder") ? getComputedStyle(element, "::placeholder").color : null,
    };
  });
}

function contrast(first, second) {
  const luminance = (color) => {
    const values = color.match(/[\d.]+/g)?.map(Number);
    assert.ok(values?.length >= 3, "Unrecognized computed color: " + color);
    return values.slice(0, 3).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  };
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
