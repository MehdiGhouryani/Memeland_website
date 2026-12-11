import assert from "node:assert/strict";
import { resolve } from "node:path";

// Kept separate from the workflow smoke so visual-state checks can also run
// against a freshly migrated, empty local database without provisioning users.
export async function assertThemeRegressions(browser, origin, outputDirectory) {
  for (const theme of ["dark", "light"]) {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    try {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      const page = await context.newPage();
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        for (const locale of ["fa", "en"]) {
          const prefix = locale === "en" ? "/en" : "";
          const label = `${theme}-${locale}-${width}`;
          const home = await page.goto(origin + (prefix || "/"));
          assert.ok(home?.ok(), label + ": Home must render");
          assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
          const primary = page.locator(".home-hero__actions .button-primary");
          await assertPaintContrast(primary, label + " primary normal");
          await primary.hover();
          await assertPaintContrast(primary, label + " primary hover");
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: resolve(outputDirectory, `phase1-primary-hover-${label}.png`),
            animations: "disabled",
          });

          const market = await page.goto(origin + prefix + "/market?symbol=MLTHEMEEMPTY");
          assert.ok(market?.ok(), label + ": empty Market must render");
          const empty = page.locator(".brand-empty-state");
          assert.equal(await empty.count(), 1, label + ": fixture symbol must have no Calls");
          for (const selector of [".brand-empty-state__title", ".brand-empty-state__description"]) {
            await assertPaintContrast(empty.locator(selector), label + " " + selector, ".brand-empty-state");
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false,
            label + ": empty Market must not overflow");
          await page.screenshot({
            path: resolve(outputDirectory, `phase1-empty-state-${label}.png`),
            fullPage: true,
            animations: "disabled",
          });
        }
      }
    } finally {
      await context.close();
    }
  }
}

async function assertPaintContrast(locator, label, backgroundSelector) {
  const ratios = await locator.evaluate((element, selector) => {
    const parse = (value) => {
      const channels = value.match(/[\d.]+/g)?.map(Number);
      if (!channels || channels.length < 3) throw new Error("Unrecognized computed color: " + value);
      return [...channels.slice(0, 3), channels[3] ?? 1];
    };
    const over = (front, back) => front.slice(0, 3)
      .map((channel, index) => channel * front[3] + back[index] * (1 - front[3]));
    const luminance = (color) => color.slice(0, 3).map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
    const foreground = parse(getComputedStyle(element).color);
    let backgrounds;
    if (selector) {
      const panel = element.closest(selector);
      const image = getComputedStyle(panel).backgroundImage;
      const stops = [...image.matchAll(/rgba?\([^)]+\)/g)].map(([color]) => parse(color));
      // Bound the current two-stop linear surface and its radial overlay at
      // zero/full opacity. Never silently skip a gradient as the broad audit does.
      if (stops.length !== 4) throw new Error("Review the empty-state gradient contrast sampler: " + image);
      const probe = document.createElement("span");
      probe.style.setProperty("transition", "none", "important");
      probe.style.color = "var(--bg)";
      document.body.append(probe);
      const root = parse(getComputedStyle(probe).color);
      probe.remove();
      const base = stops.slice(2).map((stop) => over(stop, root));
      backgrounds = stops.slice(0, 2).flatMap((overlay) =>
        base.map((color) => over(overlay, color)),
      );
    } else {
      const background = parse(getComputedStyle(element).backgroundColor);
      if (background[3] !== 1) throw new Error("Primary background must be opaque for this assertion");
      backgrounds = [background];
    }
    return backgrounds.map((background) => {
      const front = luminance(over(foreground, background));
      const back = luminance(background);
      return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05);
    });
  }, backgroundSelector);
  assert.ok(ratios.every((ratio) => ratio >= 4.5), label + ": insufficient text contrast " + JSON.stringify(ratios));
}
