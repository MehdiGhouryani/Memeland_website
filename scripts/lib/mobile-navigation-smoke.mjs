import assert from "node:assert/strict";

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
  assert.equal(await links.count(), 5);
  assert.deepEqual(await links.evaluateAll((items) => items.map((item) => new URL(item.href).pathname)),
    ["/track-record", "/market", "/", "/research", "/about"].map((path) => prefix + (path === "/" ? "" : path) || "/"));
  assert.ok(await links.evaluateAll((items) => items.every((item) => item.offsetWidth >= 44 && item.offsetHeight >= 44 && item.scrollWidth <= item.clientWidth + 1)));
  const actions = page.locator(".home-hero__actions a");
  const first = await actions.first().boundingBox();
  const second = await actions.last().boundingBox();
  assert.ok(Math.abs(first.y - second.y) < 2 && Math.min(first.height, second.height) >= 44);
  assert.ok(second.y + second.height < (await nav.boundingBox()).y);
  await page.screenshot({ path: directory + "/touch-home-" + locale + ".png" });

  await nav.locator('a[href$="/market"]').tap();
  await page.waitForURL((url) => url.pathname === prefix + "/market");
  await nav.locator('a[aria-current="page"][href$="/market"]').waitFor();
  await nav.locator('a[href$="/research"]').tap();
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
export async function checkMobileNavigation(browser, origin, directory) {
  for (const [locale, width, theme] of [["fa", 320, "dark"], ["en", 390, "light"]]) {
    const context = await browser.newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width, height: 740 },
      // This smoke browser talks directly to the local HTTP Next server, not the HTTPS edge.
      extraHTTPHeaders: { "X-Forwarded-Host": new URL(origin).host, "X-Forwarded-Proto": "http" },
    });
    try {
      await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
      const page = await context.newPage();
      const prefix = locale === "fa" ? "" : "/en";
      await checkMobileHome(page, origin, prefix, locale, directory);
      await checkDirectories(page, origin, prefix, locale, directory);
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
      const active = page.locator(".filter-selection");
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
      assert.equal((await card.locator(".call-card__risk").textContent()).trim(), locale === "fa" ? "ریسک زیاد" : "High risk");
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

async function checkDirectories(page, origin, prefix, locale, directory) {
  const alternate = page.locator(".site-mobile-menu a[hreflang]");
  const alternateUrl = async () => new URL(await alternate.getAttribute("href"), origin);
  const tabs = page.locator(".research-section-nav");
  const other = prefix ? "" : "/en";
  await page.goto(origin + prefix + "/research?page=2");
  assert.equal((await alternateUrl()).href, origin + other + "/research?page=2");
  await page.goto(origin + prefix + "/research", { waitUntil: "networkidle" });
  assert.deepEqual(await tabs.locator("a").allTextContents(), locale === "fa"
    ? ["مقالات", "پروژه‌ها", "تازه‌ها"]
    : ["Articles", "Projects", "Updates"]);
  const article = page.locator(".research-card").first();
  assert.equal(await article.locator("a").count(), 1);
  const footer = article.locator(".research-card__footer");
  assert.equal(await footer.getAttribute("lang"), locale);
  assert.equal(await footer.locator("span").first().textContent(), locale === "fa" ? "۱ منبع" : "1 source");
  assert.ok(await tabs.locator("a").evaluateAll((links) =>
    links.length === 3 && links.every((link) => link.offsetHeight >= 44 && link.scrollWidth <= link.clientWidth + 1)));
  await tabs.locator('a[href$="/projects"]').tap();
  const filters = page.locator(".opportunity-filter");
  await filters.locator("summary").tap();
  if (locale === "fa") await filters.locator("select").selectOption("TOKEN");
  else await filters.locator('input[name="symbol"]').fill("citest");
  await filters.locator("button").tap();
  const active = page.locator(".filter-selection");
  await active.waitFor();
  const destination = await alternateUrl();
  assert.equal(destination.pathname, other + "/projects");
  assert.equal(destination.search, locale === "fa" ? "?type=TOKEN" : "?symbol=CITEST");
  assert.equal(await filters.locator("form").isVisible(), false);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: directory + "/touch-opportunities-" + locale + ".png" });
  await active.locator("a").tap();
  await active.waitFor({ state: "detached" });
  const card = page.locator(".opportunity-card").first();
  const href = await card.locator("a").getAttribute("href");
  await card.tap();
  await page.waitForURL((url) => url.pathname === href);

  await page.goto(origin + prefix + "/updates", { waitUntil: "networkidle" });
  const search = page.locator(".updates-search");
  await search.locator("summary").tap();
  const term = locale === "fa" ? "پژوهش بازار" : "DEX & research";
  await search.locator("input").fill(term);
  await search.locator("button").tap();
  await search.locator(".updates-search__clear").waitFor();
  assert.equal((await alternateUrl()).searchParams.get("q"), term);
  await search.locator(".updates-search__clear").tap();
  await page.waitForURL((url) => url.pathname === prefix + "/updates" && !url.search);
  assert.equal(await search.locator("input").inputValue(), "");
}
