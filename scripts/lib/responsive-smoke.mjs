import { appendFile, readFile } from "node:fs/promises";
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


export async function checkPublicNavigation(page, contextLabel = "public navigation") {
  const initial = page.viewportSize();
  if (!initial || !await page.locator(".site-nav__primary").count()) return;

  try {
    for (const width of [851, 900, 1024, 1100, 1280, 1440]) {
      await page.setViewportSize({ width, height: initial.height });
      const state = await page.evaluate(() => {
        const header = document.querySelector(".site-header");
        const nav = header?.querySelector(".site-nav");
        const brand = nav?.querySelector(".brand-lockup");
        const links = nav?.querySelector(".site-nav__links");
        const primary = nav?.querySelector(".site-nav__primary");
        const utilities = nav?.querySelector(".site-nav__utilities");
        const mobileMenu = nav?.querySelector(".site-mobile-menu");
        const box = (node) => {
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
        };
        const visible = (node) => !!node && getComputedStyle(node).display !== "none";
        const primaryItems = Array.from(primary?.querySelectorAll(":scope > a") ?? []).map((item) => ({
          path: (item.getAttribute("href") ?? "").replace(/^\/en(?=\/|$)/, "") || "/",
          box: box(item),
          fontSize: Number.parseFloat(getComputedStyle(item).fontSize),
        }));
        const utilityItems = Array.from(utilities?.querySelectorAll(":scope > a, :scope > button") ?? []).map((item) => ({
          label: item.getAttribute("aria-label") || item.textContent?.trim() || item.getAttribute("href") || "control",
          box: box(item),
        }));
        const regions = [brand, primary, utilities].map(box).filter(Boolean);
        const overlaps = [];
        for (let left = 0; left < regions.length; left += 1) {
          for (let right = left + 1; right < regions.length; right += 1) {
            const horizontal = Math.min(regions[left].right, regions[right].right) - Math.max(regions[left].left, regions[right].left);
            const vertical = Math.min(regions[left].bottom, regions[right].bottom) - Math.max(regions[left].top, regions[right].top);
            if (horizontal > 1 && vertical > 1) overlaps.push({ left, right, horizontal, vertical });
          }
        }
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          linksDisplay: links ? getComputedStyle(links).display : "missing",
          mobileMenuVisible: visible(mobileMenu),
          primaryItems,
          utilityItems,
          overlaps,
        };
      });

      const expectedPaths = ["/track-record", "/market", "/research", "/about"];
      assert.deepEqual(state.primaryItems.map((item) => item.path), expectedPaths,
        contextLabel + " has the agreed primary-link order at " + width + "px");
      assert.equal(state.linksDisplay, "flex", contextLabel + " desktop links must remain visible at " + width + "px");
      assert.equal(state.mobileMenuVisible, false, contextLabel + " mobile menu must stay hidden at " + width + "px");
      assert.ok(state.overflow <= 2, contextLabel + " overflows by " + state.overflow + "px at " + width + "px");
      assert.ok(state.primaryItems.every((item) => item.box && item.box.width > 0 && item.box.height >= 38 && item.fontSize >= 12),
        contextLabel + " has undersized primary navigation at " + width + "px");
      assert.ok(state.utilityItems.every((item) => item.box && item.box.width > 0 && item.box.height >= 38),
        contextLabel + " has undersized utility controls at " + width + "px");
      assert.equal(state.overlaps.length, 0,
        contextLabel + " navigation regions overlap at " + width + "px: " + JSON.stringify(state.overlaps));
    }
  } finally {
    await page.setViewportSize(initial);
  }
}

// Run in a separate page from the interaction tests so audit instrumentation
// cannot interfere with keyboard, navigation or form state assertions.
export async function auditPage(page, theme, path, report = "artifacts/workspace-a11y.jsonl") {
  if (!process.env.AXE_MODULE_PATH) return;
  assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
  if (!await page.evaluate(() => Boolean(window.axe?.run))) {
    await page.evaluate(await readFile(process.env.AXE_MODULE_PATH, "utf8"));
  }
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const findings = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      });
      return result.violations.map(({ id, impact, nodes }) => ({
        id, impact, count: nodes.length, targets: nodes.slice(0, 3).map((node) => node.target),
      }));
    });
    await appendFile(report, JSON.stringify({ path, theme, width, findings }) + "\n");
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
        timezoneId: "Asia/Tehran",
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
        await auditPage(page, theme, path);
        await checkDirectoryForms(page, path);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

// Match static paths before dynamic siblings such as /articles/[translationId].
export function verifyWorkspaceMatrix(samples, routes) {
  const seen = new Set();
  const failures = [];
  for (const { path, theme, width, findings } of samples) {
    assert.ok(["dark", "light"].includes(theme) && [320, 1440].includes(width), "Unexpected scan configuration");
    assert.ok(Array.isArray(findings), "Invalid findings");
    const segments = path.split("/");
    const route = routes.find((candidate) => candidate === path) ?? routes.find((candidate) => {
      const parts = candidate.split("/");
      return parts.length === segments.length && parts.every((part, index) =>
        part === segments[index] || (part.startsWith("[") && segments[index].length > 0));
    });
    assert.ok(route, "Unknown workspace path " + path);
    const key = `${route} ${theme} ${width}`;
    assert.ok(!seen.has(key), "Duplicate scan " + key);
    seen.add(key);
    for (const finding of findings) failures.push(`${key}: ${finding.id} (${finding.count})`);
  }
  for (const route of routes) {
    for (const theme of ["dark", "light"]) {
      for (const width of [320, 1440]) {
        const key = `${route} ${theme} ${width}`;
        assert.ok(seen.has(key), "Missing scan " + key);
      }
    }
  }
  assert.ok(routes.length > 0, "No workspace routes discovered");
  assert.equal(failures.length, 0, failures.join("\n"));
}

// Exercise only synthetic forms, after the unmodified page has been scanned.
async function checkDirectoryForms(page, path) {
  if (path === "/admin/team") {
    const added = page.locator("main time[datetime]").first();
    const expected = await added.evaluate((time) => {
      const options = { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" };
      return new Intl.DateTimeFormat("en-US", options).format(new Date(time.dateTime)) + " UTC";
    });
    assert.equal(await added.textContent(), expected, "Team timestamps must stay in UTC in a non-UTC browser");
    const role = page.locator('select[id^="admin-role-"]:enabled').first();
    const original = await role.inputValue();
    let cancelled = false;
    page.once("dialog", async (dialog) => {
      cancelled = dialog.type() === "confirm";
      await dialog.dismiss();
    });
    await role.selectOption(original === "EDITOR" ? "ANALYST" : "EDITOR");
    assert.ok(cancelled);
    assert.equal(await role.inputValue(), original, "Cancelled selection must show the saved role");
  }
  if (path !== "/admin/members") return;
  const invite = page.locator("form").filter({ has: page.getByRole("heading", { name: "Create a member account", exact: true }) });
  const grant = page.locator("form").filter({ has: page.getByRole("heading", { name: "Grant VIP access", exact: true }) });
  await invite.locator("input").first().fill("Example Member");
  for (const [form, other, url, field, value] of [
    [invite, grant, "**/api/admin/members/invite", "email", "example@memeland.test"],
    [invite, grant, "**/api/admin/members/invite", "telegramId", "9876543210"],
    [grant, invite, "**/api/admin/members", "email", "example@memeland.test"],
    [grant, invite, "**/api/admin/members", "telegramId", "9876543210"],
  ]) {
    const identity = form.getByRole("textbox", { name: /email or telegram id/i });
    await identity.fill(value);
    const otherButton = other.locator('button[type="submit"]');
    const label = await otherButton.innerText();
    const gate = Promise.withResolvers();
    await page.route(url, async (route) => {
      await gate.promise;
      await route.fulfill({ status: 422, json: { message: "Example validation error" } });
    }, { times: 1 });
    try {
      const [request] = await Promise.all([page.waitForRequest(url), form.locator('button[type="submit"]').click()]);
      const payload = request.postDataJSON();
      assert.equal(payload[field], value);
      assert.ok(!Object.hasOwn(payload, field === "email" ? "telegramId" : "email"));
      assert.equal(await form.getAttribute("aria-busy"), "true");
      assert.equal(await identity.isEditable(), false);
      assert.equal(await otherButton.innerText(), label);
      assert.ok(await otherButton.isDisabled());
    } finally {
      gate.resolve();
    }
    const alert = form.getByRole("alert");
    await alert.waitFor();
    assert.equal(await identity.inputValue(), value);
    await identity.fill("corrected@memeland.test");
    await alert.waitFor({ state: "detached" });
  }
}

// Run against the corrected opportunity fixture without persisting a draft.
export async function checkDraftRecovery(page) {
  const form = page.locator("form.content-editor");
  const name = form.locator("#project-name");
  const title = await name.inputValue();
  const submit = form.locator('button[type="submit"]');
  assert.ok((await submit.boundingBox()).height >= 44);
  assert.ok(await name.evaluate((input) => parseFloat(getComputedStyle(input).fontSize) >= 16));

  const endpoint = "**/api/admin/projects";
  const gate = Promise.withResolvers();
  await page.route(endpoint, async (route) => {
    await gate.promise;
    await route.fulfill({ status: 200, json: {} });
  }, { times: 1 });
  try {
    await Promise.all([page.waitForRequest(endpoint), submit.click()]);
    assert.equal(await form.getAttribute("aria-busy"), "true");
    assert.ok(await submit.isDisabled());
    assert.equal(await name.isEditable(), false);
    assert.equal(await form.locator("#project-thesis").isEditable(), false);
  } finally {
    gate.resolve();
  }
  await form.getByRole("alert").waitFor();
  assert.equal(await name.inputValue(), title);
  assert.ok(await name.isEditable());
  assert.ok(await submit.isEnabled());
  assert.ok(await form.getByText(/Unsaved changes/).isVisible());
  assert.equal(new URL(page.url()).pathname, "/admin/projects/new");
}

export async function checkSourcePicker(page) {
  const [full, picker] = await page.evaluate(async () => {
    const path = "/api/admin/sources?page=1&pageSize=50";
    return Promise.all([path, path + "&view=picker"].map(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Source list returned " + response.status);
      return response.text();
    }));
  });
  const library = JSON.parse(full);
  const options = JSON.parse(picker);
  assert.deepEqual(options.items, library.items.map(({ id, title, publisher }) => ({ id, title, publisher })));
  assert.equal(options.hasMore, library.hasMore);
  assert.equal(options.page, library.page);
  assert.ok(Buffer.byteLength(picker) < Buffer.byteLength(full));
  console.log("Source picker JSON bytes: full=" + Buffer.byteLength(full) + " picker=" + Buffer.byteLength(picker));

  const group = page.getByRole("group", { name: "Source references", exact: true });
  const search = group.locator('input[type="search"]');
  const pending = "**/api/admin/sources?*q=delayed-test";
  const gate = Promise.withResolvers();
  await page.route(pending, async (route) => {
    await gate.promise;
    await route.fulfill({ json: { page: 1, items: [], hasMore: false } });
  }, { times: 1 });
  try {
    await search.fill("delayed-test");
    await Promise.all([page.waitForRequest(pending), search.press("Enter")]);
    assert.ok(await search.isEditable());
    await search.fill("absent-fixture-8071");
    await search.press("Enter");
    await group.getByText(/No sources match/).waitFor({ timeout: 10000 });
  } finally {
    gate.resolve();
  }
  await group.getByText(/Results for .*absent-fixture-8071/).waitFor();
  assert.equal(await group.locator("input:checked").count(), 1);
  await group.getByRole("button", { name: "CLEAR", exact: true }).click();
}
