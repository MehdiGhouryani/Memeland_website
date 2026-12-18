import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const origin = "http://127.0.0.1:3198";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3198"], { stdio: "inherit" });
let browser;
try {
  for (let i = 0; i < 80; i++) {
    if (server.exitCode !== null) throw new Error("Test server exited");
    if (await fetch(origin + "/api/health/ready").then(r => r.ok, () => false)) break;
    await delay(250);
  }
  browser = await chromium.launch({ executablePath: process.env.TEST_CHROMIUM });
  const market = await browser.newPage({ viewport: { width: 320, height: 740 } });
  await market.route("**/api/market/quotes", route => route.fulfill({ json: {
    prices: { BTC: 123456.78, ETH: 9876.54, SOL: 123.45 }, at: Date.now(), stale: true,
  } }));
  for (const path of ["/market", "/en/market"]) {
    await market.goto(origin + path);
    await market.getByText("$123,456.78", { exact: true }).waitFor();
    await market.getByText(path === "/market" ? /با تأخیر/ : /Delayed/).first().waitFor();
    const fits = await market.evaluate(async () => {
      const style = document.createElement("style");
      style.nonce = document.querySelector("script[nonce]").nonce;
      style.textContent = "body * { letter-spacing:.12em!important; word-spacing:.16em!important; line-height:1.5!important }";
      document.head.append(style);
      await document.fonts.ready;
      const quotes = document.querySelector('a[href="https://www.coinlore.com/"]').closest("section");
      return [...quotes.querySelectorAll("div")].every(node =>
        parseFloat(getComputedStyle(node).letterSpacing) > 1 && node.scrollWidth <= node.clientWidth + 2);
    });
    assert.ok(fits, path + " prices must fit with increased letter spacing");
  }
  await market.close();
  for (const width of [320, 360, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 740 } });
    await page.addInitScript(() => {
      window.TelegramWebviewProxy = { postEvent: (type, payload) => { window.sent = [type, JSON.parse(payload)]; } };
    });
    let vip = false;
    await page.route("**/api/mini", route => route.fulfill({ json: {
      id: "4000000001", name: "A very long Telegram display name", admin: true, vip, botVip: false,
      support: width === 320 ? null : width === 360 ? "tg://user?id=5" : "https://example.invalid",
      expires: Date.now() / 1000 + 1800,
    } }));
    await page.goto(origin);
    assert.equal(await page.locator(".mini-user").count(), 0);
    for (const locale of ["", "en"]) {
      await page.goto(origin + "/" + locale + "?sample=1#tgWebAppData=fixture");
      await page.waitForSelector(".mini-user");
      const centers = await page.evaluate(() => [".brand-lockup", ".mini-user", ".site-mobile-menu"].map(selector => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return rect.y + rect.height / 2;
      }));
      assert.ok(Math.max(...centers) - Math.min(...centers) < 3);
      await page.click(".mini-user");
      const link = page.locator(".mini-card .mini-action");
      assert.equal(await link.getAttribute("href"), "https://t.me/memeland_assist");
      assert.equal(await link.innerText(), locale ? "Join Alpha Plus" : "عضو Alpha Plus شو");
      await link.click();
      assert.deepEqual(await page.evaluate(() => window.sent), ["web_app_open_tg_link", { path_full: "/memeland_assist" }]);
      await page.keyboard.press("Escape");
    }
    vip = true;
    await page.reload();
    await page.click(".mini-user");
    await page.waitForSelector('a[href*="channel=ALPHA_PLUS"]');
    assert.equal(await page.locator(".mini-contact").count(), 0);
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
