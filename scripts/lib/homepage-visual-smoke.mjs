import assert from "node:assert/strict";
import { resolve } from "node:path";

const viewports = [
  { width: 1440, height: 1000, isMobile: false },
  { width: 390, height: 844, isMobile: true },
  { width: 360, height: 780, isMobile: true },
  { width: 320, height: 780, isMobile: true },
];

export async function captureHomepageVisualReview(browser, origin, outputDirectory) {
  for (const theme of ["dark", "light"]) {
    for (const locale of ["fa", "en"]) {
      for (const viewport of viewports) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          deviceScaleFactor: 1,
          isMobile: viewport.isMobile,
          reducedMotion: "reduce",
        });

        try {
          await context.addCookies([{ name: "memeland_theme", value: theme, url: origin }]);
          const page = await context.newPage();
          const pathname = locale === "en" ? "/en" : "/";
          const response = await page.goto(origin + pathname, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
          });
          assert.ok(response?.ok(), `Homepage ${locale}/${theme}/${viewport.width}px must load`);
          await page.evaluate(() => document.fonts.ready.then(() => true));
          await page.locator(".home-hero__signature-image").evaluate((image) => image.decode());

          const layout = await page.evaluate(() => {
            const root = document.documentElement;
            const intro = document.querySelector(".home-principles__intro");
            const heading = intro?.querySelector(".section-title");
            const navigation = document.querySelector(".site-mobile-bottom");
            if (!(intro instanceof HTMLElement) || !(heading instanceof HTMLElement) || !(navigation instanceof HTMLElement)) return null;
            const introRect = intro.getBoundingClientRect();
            const headingRect = heading.getBoundingClientRect();
            const navigationRect = navigation.getBoundingClientRect();
            return {
              theme: root.dataset.theme,
              locale: root.lang,
              direction: root.dir,
              viewportWidth: root.clientWidth,
              documentWidth: root.scrollWidth,
              introBottom: introRect.bottom,
              headingBottom: headingRect.bottom,
              navigationTop: navigationRect.top,
              navigationVisible: getComputedStyle(navigation).display !== "none" && navigationRect.height > 0,
            };
          });

          assert.ok(layout, `Homepage first-fold landmarks must exist at ${viewport.width}px`);
          assert.equal(layout.theme, theme);
          assert.equal(layout.locale, locale);
          assert.equal(layout.direction, locale === "fa" ? "rtl" : "ltr");
          assert.ok(layout.documentWidth <= layout.viewportWidth + 2,
            `Homepage ${locale}/${theme} overflows at ${viewport.width}px: ${layout.documentWidth} > ${layout.viewportWidth}`);

          if (viewport.isMobile) {
            assert.equal(layout.navigationVisible, true,
              `Mobile bottom navigation must remain visible at ${viewport.width}px`);
            assert.ok(layout.introBottom <= layout.navigationTop - 8,
              `Homepage first-section heading is obscured by bottom navigation at ${viewport.width}px (${locale}/${theme}): intro bottom=${layout.introBottom.toFixed(1)}, navigation top=${layout.navigationTop.toFixed(1)}`);
          }

          await page.screenshot({
            path: resolve(outputDirectory, `homepage-${locale}-${theme}-${viewport.width}x${viewport.height}.png`),
            fullPage: !viewport.isMobile,
            animations: "disabled",
          });
          console.log(`[homepage-visual] ${locale}/${theme}/${viewport.width}x${viewport.height} first-fold-clear=${viewport.isMobile ? layout.introBottom <= layout.navigationTop - 8 : "desktop"}`);
        } finally {
          await context.close();
        }
      }
    }
  }
}
