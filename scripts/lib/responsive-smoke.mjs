import assert from "node:assert/strict";

export async function checkWidths(page, contextLabel) {
  const initial = page.viewportSize();
  try {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: initial.height });
      const overflow = await page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const root = document.documentElement;
        return root.scrollWidth - root.clientWidth;
      });
      assert.ok(overflow <= 2, `${contextLabel} overflows by ${overflow}px at ${width}px`);
    }
  } finally {
    await page.setViewportSize(initial);
  }
}

// Draft-only views redirect after submission, so inspect them during creation.
export async function checkWorkspace(origin, host, cookie, paths) {
  if (process.env.CAPTURE_UI_SCREENSHOTS !== "1") return;
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    for (const theme of ["dark", "light"]) {
      const page = await browser.newPage({
        extraHTTPHeaders: {
          Cookie: cookie + "; memeland_theme=" + theme,
          "X-Forwarded-Host": host,
          "X-Forwarded-Proto": "https",
        },
      });
      for (const path of paths) {
        const response = await page.goto(origin + path);
        assert.ok(response?.ok(), path + " returned " + response?.status());
        assert.equal(new URL(page.url()).pathname, path);
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
        await page.locator("main").first().waitFor({ timeout: 5000 });
        await checkWidths(page, theme + " " + path);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
