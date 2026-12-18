import { checkMobileNavigation } from "./lib/mobile-navigation-smoke.mjs";
import { auditPublic } from "./lib/public-accessibility.mjs";
import { checkDraftRecovery, checkPublicNavigation, checkSourcePicker, checkWidths, checkWorkspace } from "./lib/responsive-smoke.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rm } from "node:fs/promises";
import Database from "better-sqlite3";
import { resolve } from "node:path";
import { assertThemeRegressions } from "./lib/theme-regression-smoke.mjs";
import { assertControlStates, assertPublicControlThemes } from "./lib/control-theme-smoke.mjs";
import { assertMemberSignOut } from "./lib/member-signout-smoke.mjs";
import { assertArticleValidation } from "./lib/article-validation-smoke.mjs";
import { assertCallValidation } from "./lib/call-validation-smoke.mjs";
import { assertSourceValidation } from "./lib/source-validation-smoke.mjs";
import { captureBrowserPerformanceBaseline } from "./lib/browser-performance-baseline.mjs";
import { captureHomepageVisualReview } from "./lib/homepage-visual-smoke.mjs";

const appUrl = process.env.APP_URL ?? "https://memeland.test";
const host = new URL(appUrl).host;
const port = Number(process.env.ADMIN_AUTH_TEST_PORT ?? 31373);
const localHost = "127.0.0.1";
const localOrigin = `http://${localHost}:${port}`;
const adminEmail = "ci-owner@memeland.test";
const adminName = "CI Test Owner";
const adminPassword = `${randomBytes(32).toString("base64url")}A1!`;
const reviewerEmail = "ci-reviewer@memeland.test";
const reviewerName = "CI Independent Reviewer";
const reviewerPassword = `${randomBytes(32).toString("base64url")}B2!`;
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const nextCommand = resolve("node_modules/next/dist/bin/next");

function runAdminProvisioning(email, name, role, password) {
  const result = spawnSync(
    npmCommand,
    [
      "run",
      "auth:cli",
      "--",
      "create-admin",
      "--email",
      email,
      "--name",
      name,
      "--role",
      role,
      "--password",
      password,
      "--yes",
    ],
    {
      encoding: "utf8",
      env: process.env,
      maxBuffer: 8 * 1024 * 1024,
      windowsHide: true,
    },
  );

  if (result.error || result.status !== 0) {
    throw new Error(
      `Better Auth ${role} provisioning failed. ${result.stderr || result.stdout || result.error?.message || "Unknown error"}`,
    );
  }
}

function requestHeaders(extra = {}) {
  return {
    Host: host,
    Origin: appUrl,
    "X-Forwarded-Host": host,
    "X-Forwarded-Proto": "https",
    ...extra,
  };
}

function collectCspViolations(page) {
  const violations = [];
  const pattern = /content security policy|violates the following directive|refused to (execute|load|apply)|blocked by content security policy/i;
  page.on("console", (message) => {
    if (message.type() === "error" && pattern.test(message.text())) {
      violations.push(message.text());
    }
  });
  page.on("requestfailed", (request) => {
    const failure = request.failure()?.errorText ?? "";
    if (/BLOCKED_BY_CSP/i.test(failure)) violations.push(request.url() + " " + failure);
  });
  return violations;
}

function assertNoCspViolations(violations, contextLabel) {
  const observed = violations.splice(0);
  assert.deepEqual(observed, [], contextLabel + ": browser reported CSP violations " + JSON.stringify(observed));
}

async function assertNonceCsp(page, response, contextLabel, seenNonces) {
  const responseHeaders = response?.headers() ?? {};
  const policy = responseHeaders["content-security-policy"] ?? "";
  assert.ok(policy, contextLabel + ": HTML response must include Content-Security-Policy");

  const directive = (name) => {
    const entry = policy.split(";").map((part) => part.trim())
      .find((part) => part.startsWith(name + " "));
    return entry ? entry.split(/\s+/).slice(1) : [];
  };

  const scriptSources = directive("script-src");
  const styleSources = directive("style-src");
  const styleAttributeSources = directive("style-src-attr");
  const nonceToken = scriptSources.find((source) => /^'nonce-[A-Za-z0-9+/=]+'$/.test(source));
  assert.ok(
    nonceToken,
    contextLabel + ": script-src must contain a per-response nonce; status="
      + (response?.status() ?? "none")
      + "; responseUrl=" + (response?.url() ?? "none")
      + "; responseHeaderNames=" + Object.keys(responseHeaders).join(",")
      + "; policy=" + policy.replace(/'nonce-[^']+'/g, "'nonce-[redacted]'")
      + "; scriptSources=" + JSON.stringify(scriptSources.map((source) =>
        source.startsWith("'nonce-") ? "'nonce-[redacted]'" : source)),
  );
  const nonce = nonceToken.slice("'nonce-".length, -1);

  assert.ok(scriptSources.includes("'strict-dynamic'"), contextLabel + ": scripts must use strict-dynamic");
  assert.ok(!scriptSources.includes("'unsafe-inline'"), contextLabel + ": inline scripts must not be allowed");
  assert.ok(!scriptSources.includes("'unsafe-eval'"), contextLabel + ": eval must not be allowed in production");
  assert.ok(styleSources.includes("'self'"), contextLabel + ": styles must be same-origin");
  assert.ok(styleSources.includes("'nonce-" + nonce + "'"), contextLabel + ": style elements must use the same nonce");
  assert.ok(!styleSources.includes("'unsafe-inline'"), contextLabel + ": inline style blocks must not be allowed");
  assert.ok(styleAttributeSources.includes("'unsafe-inline'"),
    contextLabel + ": style attributes are an explicit Next/Image presentation-only exception");
  assert.ok(directive("script-src-attr").includes("'none'"), contextLabel + ": inline event handlers must be blocked");
  assert.ok(directive("object-src").includes("'none'"), contextLabel + ": plugin objects must be blocked");
  assert.ok(directive("frame-ancestors").includes("'none'"), contextLabel + ": framing must be blocked");
  assert.ok(directive("base-uri").includes("'self'"), contextLabel + ": base URL changes must be blocked");

  if (seenNonces) {
    assert.equal(seenNonces.has(nonce), false, contextLabel + ": CSP nonce must not be reused across document responses");
    seenNonces.add(nonce);
  }

  const rendered = await page.evaluate(() => ({
    scripts: Array.from(document.querySelectorAll("script")).map((script) => script.nonce),
    jsonLdScripts: Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((script) => script.nonce),
    styleElements: Array.from(document.querySelectorAll("style")).map((style) => style.nonce),
    inlineEventHandlers: Array.from(document.querySelectorAll("*")).reduce((count, element) =>
      count + Array.from(element.attributes).filter((attribute) => /^on/i.test(attribute.name)).length, 0),
  }));

  assert.ok(rendered.jsonLdScripts.length > 0, contextLabel + ": structured data script must be present");
  assert.ok(rendered.jsonLdScripts.every((value) => value === nonce),
    contextLabel + ": JSON-LD script must carry the response nonce");
  assert.ok(rendered.scripts.length > 0, contextLabel + ": Next.js inline bootstrap scripts must be present");
  assert.ok(rendered.scripts.every((value) => value === nonce),
    contextLabel + ": every script element must carry the response nonce");
  assert.ok(rendered.styleElements.every((value) => value === nonce),
    contextLabel + ": every style element must carry the response nonce");
  assert.equal(rendered.inlineEventHandlers, 0, contextLabel + ": HTML must not contain inline event handlers");
  return nonce;
}

async function waitForServer(child, output) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) {
      throw new Error(`Next.js server exited before readiness. ${output()}`);
    }

    try {
      const response = await fetch(`${localOrigin}/api/health/ready`, {
        headers: requestHeaders(),
        signal: AbortSignal.timeout(1500),
      });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }

    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }

  throw new Error(`Next.js server did not become ready. ${output()}`);
}

async function stopServer(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGTERM");
  await Promise.race([
    new Promise((resolveExit) => child.once("exit", resolveExit)),
    new Promise((resolveWait) => setTimeout(resolveWait, 5000)),
  ]);
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
}



async function assertAccessiblePage(page, contextLabel) {
  if (page.viewportSize()?.width === 1440) {
    await checkWidths(page, contextLabel);
    await checkPublicNavigation(page, contextLabel);
  }
  const findings = await page.evaluate(() => {
    const visible = (element) => {
      if (!(element instanceof HTMLElement) || element.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0"
        && rect.width > 0 && rect.height > 0;
    };
    const text = (element) => (element.textContent ?? "").replace(/\s+/g, " ").trim();
    const referenceText = (element, attribute) => (element.getAttribute(attribute) ?? "")
      .trim().split(/\s+/).filter(Boolean)
      .map((id) => document.getElementById(id)).filter(Boolean).map(text).join(" ").trim();
    const accessibleName = (element) => {
      const ariaLabel = element.getAttribute("aria-label")?.trim();
      if (ariaLabel) return ariaLabel;
      const labelledBy = referenceText(element, "aria-labelledby");
      if (labelledBy) return labelledBy;
      if (element instanceof HTMLInputElement) {
        if (["button", "submit", "reset"].includes(element.type) && element.value.trim()) return element.value.trim();
        return Array.from(element.labels ?? []).map(text).filter(Boolean).join(" ")
          || element.getAttribute("title")?.trim() || "";
      }
      if (element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
        return Array.from(element.labels ?? []).map(text).filter(Boolean).join(" ")
          || element.getAttribute("title")?.trim() || "";
      }
      return text(element)
        || Array.from(element.querySelectorAll("img")).map((image) => image.getAttribute("alt") ?? "").filter(Boolean).join(" ")
        || element.getAttribute("title")?.trim() || "";
    };

    const controls = Array.from(document.querySelectorAll(
      'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"]',
    )).filter(visible);
    const unnamedControls = controls.filter((element) => !accessibleName(element)).map((element) => ({
      tag: element.tagName.toLowerCase(),
      type: element.getAttribute("type"),
      className: typeof element.className === "string" ? element.className : "",
    })).slice(0, 12);
    const unlabeledFields = Array.from(document.querySelectorAll(
      'input:not([type="hidden"]), select, textarea',
    )).filter(visible).filter((element) => !accessibleName(element)).map((element) => ({
      tag: element.tagName.toLowerCase(),
      type: element.getAttribute("type"),
      name: element.getAttribute("name"),
      id: element.id,
    })).slice(0, 12);

    const brokenReferences = [];
    for (const element of document.querySelectorAll("[aria-labelledby], [aria-describedby], [aria-controls]")) {
      for (const attribute of ["aria-labelledby", "aria-describedby", "aria-controls"]) {
        const value = element.getAttribute(attribute);
        if (!value) continue;
        for (const id of value.trim().split(/\s+/).filter(Boolean)) {
          if (!document.getElementById(id)) brokenReferences.push({ attribute, id, tag: element.tagName.toLowerCase() });
        }
      }
    }
    const idCounts = new Map();
    for (const element of document.querySelectorAll("[id]")) idCounts.set(element.id, (idCounts.get(element.id) ?? 0) + 1);
    const duplicateIds = Array.from(idCounts.entries()).filter(([, count]) => count > 1).map(([id]) => id).slice(0, 12);
    const imagesWithoutAlt = Array.from(document.querySelectorAll("img")).filter(visible)
      .filter((image) => !image.hasAttribute("alt") && image.getAttribute("aria-hidden") !== "true")
      .map((image) => image.getAttribute("src") ?? "(no src)").slice(0, 12);

    const targetSelector = [
      "button", "summary", "select", "textarea",
      'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])',
      ".site-mobile-bottom__link", ".admin-nav-link", ".site-mobile-menu__link",
      ".theme-toggle", ".site-mobile-menu__toggle", ".button-primary", ".button-secondary",
    ].join(",");
    const undersizedTargets = Array.from(new Set(document.querySelectorAll(targetSelector)))
      .filter(visible).map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        };
      }).filter((target) => target.width < 24 || target.height < 24).slice(0, 12);

    const parseColor = (value) => {
      const match = value.match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      const parts = match[1].split(/[,/ ]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.slice(0, 3).some((part) => !Number.isFinite(part))) return null;
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 && Number.isFinite(parts[3]) ? parts[3] : 1 };
    };
    const composite = (foreground, background) => ({
      r: foreground.r * foreground.a + background.r * (1 - foreground.a),
      g: foreground.g * foreground.a + background.g * (1 - foreground.a),
      b: foreground.b * foreground.a + background.b * (1 - foreground.a),
      a: 1,
    });
    const luminance = (color) => {
      const channels = [color.r, color.g, color.b].map((channel) => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const ratio = (foreground, background) => {
      const first = luminance(foreground);
      const second = luminance(background);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const solidBackground = (element) => {
      for (let node = element; node instanceof HTMLElement; node = node.parentElement) {
        const style = getComputedStyle(node);
        const color = parseColor(style.backgroundColor);
        if (color && color.a >= 0.99 && style.backgroundImage === "none") return color;
        if (style.backgroundImage !== "none") return null;
      }
      return null;
    };
    const contrastFailures = [];
    const contrastCandidates = Array.from(document.querySelectorAll(
      'input:not([type="hidden"]), select, textarea, button, .button-primary, .button-secondary',
    )).filter(visible).filter((element) => !element.matches(":disabled"));
    for (const element of contrastCandidates) {
      const style = getComputedStyle(element);
      if (Number(style.opacity) < 0.99) continue;
      const background = solidBackground(element);
      const foreground = parseColor(style.color);
      if (!background || !foreground) continue;
      const renderedForeground = foreground.a < 1 ? composite(foreground, background) : foreground;
      const fontSize = Number.parseFloat(style.fontSize);
      const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
      const minimum = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700) ? 3 : 4.5;
      const foregroundRatio = ratio(renderedForeground, background);
      if (foregroundRatio + 0.01 < minimum) {
        contrastFailures.push({
          tag: element.tagName.toLowerCase(),
          type: element.getAttribute("type"),
          className: typeof element.className === "string" ? element.className : "",
          ratio: Math.round(foregroundRatio * 100) / 100,
          minimum,
        });
      }
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
        const placeholder = parseColor(getComputedStyle(element, "::placeholder").color);
        if (placeholder && placeholder.a > 0) {
          const renderedPlaceholder = placeholder.a < 1 ? composite(placeholder, background) : placeholder;
          const placeholderRatio = ratio(renderedPlaceholder, background);
          if (placeholderRatio + 0.01 < 4.5) {
            contrastFailures.push({
              tag: element.tagName.toLowerCase(),
              type: "placeholder",
              className: typeof element.className === "string" ? element.className : "",
              ratio: Math.round(placeholderRatio * 100) / 100,
              minimum: 4.5,
            });
          }
        }
      }
    }

    const normalizePublicPath = (anchor) => {
      const pathname = new URL(anchor.href, window.location.href).pathname;
      return pathname.replace(/^\/(?:en|fa)(?=\/|$)/, "") || "/";
    };
    const publicNavigation = document.querySelector(".site-nav")
      ? {
          desktopPrimary: Array.from(document.querySelectorAll(".site-nav__primary > a")).map(normalizePublicPath),
          desktopUtilities: Array.from(document.querySelectorAll(".site-nav__utilities > a.site-nav__link--member")).map(normalizePublicPath),
          mobilePrimary: Array.from(document.querySelectorAll(".site-mobile-menu__primary > a")).map(normalizePublicPath),
          mobileUtilities: Array.from(document.querySelectorAll(".site-mobile-menu__utility > a")).map(normalizePublicPath),
        }
      : null;

    return {
      publicNavigation,
      mainLandmarks: document.querySelectorAll("main, [role='main']").length,
      h1Count: document.querySelectorAll("h1").length,
      unnamedControls,
      unlabeledFields,
      brokenReferences: brokenReferences.slice(0, 12),
      duplicateIds,
      imagesWithoutAlt,
      undersizedTargets,
      contrastFailures: contrastFailures.slice(0, 12),
      contrastSamples: contrastCandidates.length,
    };
  });

  assert.equal(findings.mainLandmarks, 1, contextLabel + ": expected one main landmark, found " + findings.mainLandmarks);
  assert.equal(findings.h1Count, 1, contextLabel + ": expected one h1, found " + findings.h1Count);
  if (findings.publicNavigation) {
    const expectedPrimary = ["/track-record", "/market", "/research", "/about"];
    const expectedUtilities = ["/member/login"];
    assert.deepEqual(findings.publicNavigation.desktopPrimary, expectedPrimary,
      contextLabel + ": desktop primary navigation must follow the approved destination order");
    assert.deepEqual(findings.publicNavigation.desktopUtilities, expectedUtilities,
      contextLabel + ": Member sign-in must remain a secondary desktop utility");
    assert.deepEqual(findings.publicNavigation.mobilePrimary, [],
      contextLabel + ": mobile menu must not duplicate bottom navigation destinations");
    assert.deepEqual(findings.publicNavigation.mobileUtilities, ["/member/login"],
      contextLabel + ": Member sign-in must remain available in the mobile menu");
  }
  assert.deepEqual(findings.unnamedControls, [], contextLabel + ": unnamed controls " + JSON.stringify(findings.unnamedControls));
  assert.deepEqual(findings.unlabeledFields, [], contextLabel + ": unlabeled fields " + JSON.stringify(findings.unlabeledFields));
  assert.deepEqual(findings.brokenReferences, [], contextLabel + ": broken ARIA references " + JSON.stringify(findings.brokenReferences));
  assert.deepEqual(findings.duplicateIds, [], contextLabel + ": duplicate IDs " + JSON.stringify(findings.duplicateIds));
  assert.deepEqual(findings.imagesWithoutAlt, [], contextLabel + ": images without alt text " + JSON.stringify(findings.imagesWithoutAlt));
  assert.deepEqual(findings.undersizedTargets, [], contextLabel + ": targets below 24x24 CSS px " + JSON.stringify(findings.undersizedTargets));
  assert.deepEqual(findings.contrastFailures, [], contextLabel + ": control contrast failures " + JSON.stringify(findings.contrastFailures));

  // Home mobile has a dedicated, stricter tab-order and menu interaction smoke
  // immediately after this audit. Avoid advancing its keyboard sequence here.
  if (contextLabel === "Dark mobile /" || contextLabel === "Dark mobile /en") return;

  await page.keyboard.press("Tab");
  const focus = await page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || active === document.body) return null;
    const style = getComputedStyle(active);
    const rect = active.getBoundingClientRect();
    return {
      visible: style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0,
      focusVisible: active.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: Number.parseFloat(style.outlineWidth),
    };
  });
  assert.ok(focus?.visible, contextLabel + ": first Tab stop must be visible");
  assert.equal(focus.focusVisible, true, contextLabel + ": first Tab stop must match :focus-visible");
  assert.ok(focus.outlineStyle !== "none" && focus.outlineWidth >= 2,
    contextLabel + ": first Tab stop must have a visible focus indicator: " + JSON.stringify(focus));
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
}


async function assertReflowAndTextSpacing(page, contextLabel) {
  const previousViewport = page.viewportSize() ?? { width: 390, height: 844 };
  await page.setViewportSize({ width: 320, height: 800 });

  const initialLayout = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  assert.ok(initialLayout.viewportWidth <= 320,
    `${contextLabel}: reflow checkpoint must use a 320 CSS-pixel viewport`);
  assert.ok(initialLayout.documentWidth <= initialLayout.viewportWidth + 2,
    `${contextLabel}: 320px reflow has horizontal page overflow (${initialLayout.documentWidth}px / ${initialLayout.viewportWidth}px)`);

  const spacingOverride = await page.evaluateHandle((content) => {
    // Reuse the document nonce so the test stylesheet exercises the same CSP as application styles.
    const nonce = document.querySelector('script[type="application/ld+json"]')?.nonce;
    if (!nonce) throw new Error("Cannot apply text-spacing test CSS without the current document nonce.");
    const style = document.createElement("style");
    style.nonce = nonce;
    style.textContent = content;
    document.head.append(style);
    return style;
  }, [
    "html body *:not(#memeland-a11y-spacing-probe) { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }",
    "html body p:not(#memeland-a11y-spacing-probe) { margin-block-end: 2em !important; }",
  ].join("\n"));

  try {
    const findings = await page.evaluate(() => {
      const visible = (element) => {
        if (!(element instanceof HTMLElement)
          || element.closest('[hidden], [inert], [aria-hidden="true"], .sr-only, .visually-hidden')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0"
          && rect.width > 0 && rect.height > 0;
      };
      const hasScrollableAncestor = (element) => {
        for (let node = element; node && node !== document.body; node = node.parentElement) {
          const overflow = getComputedStyle(node).overflowX;
          if (overflow === "auto" || overflow === "scroll") return true;
        }
        return false;
      };
      const horizontalOverflowElements = Array.from(document.querySelectorAll("body *"))
        .filter(visible)
        .filter((element) => {
          if (["SVG", "PATH", "IMG", "CANVAS", "VIDEO", "IFRAME"].includes(element.tagName)) return false;
          const style = getComputedStyle(element);
          if (style.display === "inline" || style.display === "contents" || element.clientWidth === 0) return false;
          if (hasScrollableAncestor(element)) return false;
          return element.scrollWidth > element.clientWidth + 2;
        })
        .map((element) => ({
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          clientWidth: element.clientWidth,
          scrollWidth: element.scrollWidth,
        }))
        .slice(0, 12);

      const textSelector = "h1,h2,h3,h4,h5,h6,p,li,dd,dt,blockquote,figcaption,label,button,a,summary,span,strong,em,small,code";
      const textElements = Array.from(document.querySelectorAll(textSelector))
        .filter(visible)
        .filter((element) => (element.textContent ?? "").trim().length > 0);
      const spacingFailures = textElements.map((element) => {
        const style = getComputedStyle(element);
        const fontSize = Number.parseFloat(style.fontSize);
        const lineHeight = Number.parseFloat(style.lineHeight);
        const letterSpacing = Number.parseFloat(style.letterSpacing);
        const wordSpacing = Number.parseFloat(style.wordSpacing);
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          fontSize,
          lineHeight,
          letterSpacing,
          wordSpacing,
        };
      }).filter((style) => (
        !Number.isFinite(style.fontSize)
        || !Number.isFinite(style.lineHeight)
        || !Number.isFinite(style.letterSpacing)
        || !Number.isFinite(style.wordSpacing)
        || style.lineHeight + 0.5 < style.fontSize * 1.5
        || style.letterSpacing + 0.5 < style.fontSize * 0.12
        || style.wordSpacing + 0.5 < style.fontSize * 0.16
      )).slice(0, 12);

      const paragraphSpacingFailures = Array.from(document.querySelectorAll("p"))
        .filter(visible)
        .map((paragraph) => {
          const style = getComputedStyle(paragraph);
          const fontSize = Number.parseFloat(style.fontSize);
          return {
            className: paragraph.className,
            fontSize,
            marginBlockEnd: Number.parseFloat(style.marginBlockEnd),
          };
        })
        .filter((paragraph) => !Number.isFinite(paragraph.fontSize)
          || !Number.isFinite(paragraph.marginBlockEnd)
          || paragraph.marginBlockEnd + 0.5 < paragraph.fontSize * 2)
        .slice(0, 12);

      return {
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        textSamples: textElements.length,
        paragraphSamples: document.querySelectorAll("p").length,
        horizontalOverflowElements,
        spacingFailures,
        paragraphSpacingFailures,
      };
    });

    assert.ok(findings.viewportWidth <= 320,
      `${contextLabel}: text-spacing check must remain at 320 CSS pixels`);
    assert.ok(findings.documentWidth <= findings.viewportWidth + 2,
      `${contextLabel}: text-spacing override caused page overflow (${findings.documentWidth}px / ${findings.viewportWidth}px)`);
    assert.ok(findings.textSamples > 0, `${contextLabel}: expected visible text samples`);
    assert.deepEqual(findings.horizontalOverflowElements, [],
      `${contextLabel}: clipped or overflowing content under 320px/text-spacing override ${JSON.stringify(findings.horizontalOverflowElements)}`);
    assert.deepEqual(findings.spacingFailures, [],
      `${contextLabel}: text does not honor 1.5 line height, 0.12em letter spacing and 0.16em word spacing ${JSON.stringify(findings.spacingFailures)}`);
    assert.deepEqual(findings.paragraphSpacingFailures, [],
      `${contextLabel}: paragraphs must keep at least 2em after-spacing ${JSON.stringify(findings.paragraphSpacingFailures)}`);

    if (process.env.CAPTURE_UI_SCREENSHOTS === "1") {
      const safeName = contextLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: resolve("artifacts/screenshots", `reflow-spacing-${safeName}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
  } finally {
    await spacingOverride.evaluate((style) => style.remove());
    await page.setViewportSize(previousViewport);
  }
}

async function captureAdminMemberDirectoryScreenshots({
  cookieHeader,
  memberEmail,
  expectedAlphaPlus,
  screenshotState,
}) {
  if (process.env.CAPTURE_UI_SCREENSHOTS !== "1") return;

  const playwrightModule = process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright";
  const { chromium } = await import(playwrightModule);
  const outputDirectory = resolve("artifacts/screenshots");
  await mkdir(outputDirectory, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    timezoneId: "Europe/Berlin",
    extraHTTPHeaders: {
      Cookie: cookieHeader,
      "X-Forwarded-Host": host,
      "X-Forwarded-Proto": "https",
    },
  });
  const page = await context.newPage();
  const cspViolations = collectCspViolations(page);
  const seenCspNonces = new Set();
  const hydrationErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|text content did not match|server rendered html/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  const statusLabel = expectedAlphaPlus === "ACTIVE" ? "VIP active" : "VIP revoked";
  const filterPath = "/admin/members?q=" + encodeURIComponent(memberEmail)
    + "&status=ACTIVE&alphaPlus=" + expectedAlphaPlus + "&page=1";

  try {
    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const response = await page.goto(localOrigin + filterPath, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(response?.ok(),
        `OWNER Member Directory ${screenshotState} returned ${response?.status() ?? "no response"}`);
      await assertNonceCsp(page, response, "OWNER Member Directory " + viewport.name + "/" + screenshotState, seenCspNonces);
      assert.equal(await page.locator("h1").innerText(), "Members & Alpha Plus");
      assert.equal(await page.locator("html").getAttribute("lang"), "en");
      assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
      const filters = page.locator('form[aria-label="Member directory filters"]');
      assert.equal(await filters.locator('input[name="q"]').inputValue(), memberEmail);
      assert.equal(await filters.locator('select[name="status"]').inputValue(), "ACTIVE");
      assert.equal(await filters.locator('select[name="alphaPlus"]').inputValue(), expectedAlphaPlus);

      const matchingMember = page.locator("article").filter({ hasText: memberEmail });
      assert.equal(await matchingMember.count(), 1,
        "filtered Member Directory must isolate the CI member account");
      assert.ok((await matchingMember.innerText()).includes(statusLabel),
        "Member Directory must show the expected entitlement lifecycle state");
      assert.ok((await matchingMember.innerText()).includes(memberEmail),
        "Member Directory must show the invited member email");
      const expiryTime = matchingMember.locator("time[dateTime]");
      if (await expiryTime.count()) {
        assert.match(await expiryTime.innerText(), / UTC$/,
          "member expiry time must disclose its deterministic UTC timezone");
      }
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(hydrationErrors, [],
        "Member Directory must not produce hydration errors when browser timezone differs from server timezone");
      const revokeDetails = matchingMember.locator("details.member-revoke-confirmation");
      assert.equal(await revokeDetails.count(), expectedAlphaPlus === "ACTIVE" ? 1 : 0,
        "revoke confirmation must only be available while Alpha Plus is active");
      if (expectedAlphaPlus === "ACTIVE" && viewport.name === "desktop") {
        let revokeRequests = 0;
        const revokePath = new RegExp("/api/admin/members/[^/]+/revoke$");
        page.on("request", (request) => {
          if (request.method() === "POST" && revokePath.test(new URL(request.url()).pathname)) {
            revokeRequests += 1;
          }
        });
        await revokeDetails.locator("summary").press("Enter");
        assert.equal(await revokeDetails.evaluate((details) => details.open), true,
          "keyboard activation must open the revoke confirmation");
        assert.equal(await revokeDetails.getByRole("group").count(), 1);
        assert.equal(await revokeDetails.getByRole("button", { name: "CONFIRM REVOKE" }).count(), 1);
        assert.equal(await revokeDetails.getByRole("button", { name: "KEEP ACCESS" }).count(), 1);
        assert.equal(revokeRequests, 0,
          "opening the confirmation must not revoke access before explicit confirmation");
        await revokeDetails.getByRole("button", { name: "KEEP ACCESS" }).click();
        assert.equal(await revokeDetails.evaluate((details) => details.open), false,
          "Keep access must close the confirmation without revoking");
        assert.equal(revokeRequests, 0, "cancelling the confirmation must not send a revoke request");
      }

      const layout = await page.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.ok(layout.documentWidth <= layout.viewportWidth + 2,
        `filtered Member Directory overflows at ${viewport.name}/${screenshotState}`);

      await page.evaluate(() => document.fonts.ready);
      assertNoCspViolations(cspViolations, "OWNER Member Directory " + viewport.name + "/" + screenshotState);
      await page.screenshot({
        path: resolve(outputDirectory, `${viewport.name}-admin-members-${screenshotState}.png`),
        fullPage: true,
        animations: "disabled",
      });
    }
  } finally {
    await context.close();
    await browser.close();
  }
}



async function captureMemberOtpStepScreenshots({ memberEmail }) {
  if (process.env.PLAYWRIGHT_MODULE_PATH) {
    const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH);
    const browser = await chromium.launch({ headless: true });
    const outputDirectory = resolve("artifacts/screenshots");
    await mkdir(outputDirectory, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const cspViolations = collectCspViolations(page);
    const seenNonces = new Set();
    try {
      const response = await page.goto(localOrigin + "/member/login", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(response?.ok(), "Member login must open before the OTP UI test");
      await assertNonceCsp(page, response, "Member OTP sign-in", seenNonces);
      await page.waitForLoadState("networkidle", { timeout: 30000 });
      assert.equal(await page.locator("html").getAttribute("lang"), "fa");
      assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark",
        "the Member OTP UI test must begin with the default Dark theme");

      await page.locator('input[type="email"]').fill(memberEmail);
      const sendResponsePromise = page.waitForResponse((candidate) =>
        candidate.request().method() === "POST"
        && new URL(candidate.url()).pathname === "/api/member-auth/email-otp/send-verification-otp",
      );
      await page.getByRole("button", { name: "ارسال کد ورود" }).click();
      const sendResponse = await sendResponsePromise;
      assert.equal(sendResponse.status(), 200,
        "member OTP send from the real sign-in form must use the existing invitation-only API");

      const otpInput = page.locator('input[autocomplete="one-time-code"]');
      await otpInput.waitFor({ state: "visible", timeout: 10000 });
      await page.waitForFunction(() => document.activeElement?.getAttribute("autocomplete") === "one-time-code");
      for (const digits of ["۱۲۳۴۵۶", "١٢٣٤٥٦", "123456"]) {
        await otpInput.fill(digits);
        assert.equal(await otpInput.inputValue(), "123456", "OTP digits must normalize for Persian, Arabic and Latin input");
      }
      await otpInput.fill("");
      const displayedEmail = page.locator(".member-login__email-target");
      assert.equal(await displayedEmail.count(), 1,
        "Member OTP step must show one explicit email destination");
      assert.equal((await displayedEmail.innerText()).trim(), memberEmail,
        "member OTP step must keep the entered email visible");
      assert.equal(await displayedEmail.getAttribute("dir"), "ltr",
        "the email destination must remain isolated LTR inside the Persian RTL form");
      assert.equal(await page.locator(".panel [role='status']").count(), 1,
        "the generic non-enumerating send message must appear once, not be duplicated");
      const genericStatus = await page.locator(".panel [role='status']").innerText();
      assert.ok(genericStatus.includes("اگر با این ایمیل حساب فعالی دارید"),
        "OTP status must retain the generic response for unknown and provisioned emails");
      assert.equal(await page.locator(".panel [role='alert']").count(), 0,
        "a successful OTP request must not show an error");
      await page.evaluate(() => document.fonts.ready);
      assertNoCspViolations(cspViolations, "Member OTP Dark UI");
      await page.screenshot({
        path: resolve(outputDirectory, "desktop-member-otp-fa-dark.png"),
        fullPage: true,
        animations: "disabled",
      });

      await page.locator(".site-nav__links .theme-toggle").click();
      await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
      assert.equal((await displayedEmail.innerText()).trim(), memberEmail,
        "changing theme must not reset or hide the OTP email");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: resolve(outputDirectory, "desktop-member-otp-fa-light.png"),
        fullPage: true,
        animations: "disabled",
      });

      await page.setViewportSize({ width: 390, height: 844 });
      const mobileLayout = await page.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.ok(mobileLayout.documentWidth <= mobileLayout.viewportWidth + 2,
        "Light Member OTP screen must not overflow on a 390px mobile viewport");
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: resolve(outputDirectory, "mobile-member-otp-fa-light.png"),
        fullPage: true,
        animations: "disabled",
      });
      assertNoCspViolations(cspViolations, "Member OTP mobile Light UI");
      // Exercise recovery using an isolated failure response; the real OTP API
      // remains covered by the separate authentication checks below.
      const verifyUrl = "**/api/member-auth/sign-in/email-otp";
      await page.route(verifyUrl, (route) => route.fulfill({
        status: 400, contentType: "application/json", body: JSON.stringify({ code: "INVALID_OTP", message: "Invalid code" }),
      }));
      await otpInput.fill("۱۲۳۴۵۶");
      await page.locator('button[type="submit"]').click();
      await page.locator("#member-login-error").waitFor({ state: "visible" });
      assert.equal(await otpInput.getAttribute("aria-describedby"), "member-login-error", "OTP error must be associated with its field");
      assert.equal(await otpInput.inputValue(), "123456", "failed verification must preserve the entered code");
      await page.unroute(verifyUrl);
      await page.getByRole("button", { name: "تغییر ایمیل" }).click();
      const emailInput = page.locator('input[type="email"]');
      await emailInput.waitFor({ state: "visible" });
      await page.waitForFunction(() => document.activeElement?.getAttribute("type") === "email");
      assert.equal(await emailInput.inputValue(), memberEmail, "returning must preserve the email");
      assert.equal(await page.locator("#member-login-error").count(), 0, "returning must clear the prior error");
    } finally {
      await context.close();
      await browser.close();
    }
  }
}

async function capturePublicScreenshots({ projectSlug, articleSlug, callSlug, callId, projectId, projectTranslationId, performanceRecordId, cookieHeader, reviewerCookieHeader, teamAdminId }) {
  if (process.env.CAPTURE_UI_SCREENSHOTS !== "1") return;

  const playwrightModule = process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright";
  const { chromium } = await import(playwrightModule);
  const outputDirectory = resolve("artifacts/screenshots");
  await mkdir(outputDirectory, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const targets = [
    { name: "home-fa", path: "/", locale: "fa" },
    { name: "home-en", path: "/en", locale: "en" },
    { name: "about-fa", path: "/about", locale: "fa" },
    { name: "about-en", path: "/en/about", locale: "en" },
    { name: "contact-fa", path: "/contact", locale: "fa" },
    { name: "contact-en", path: "/en/contact", locale: "en" },
    { name: "track-record-fa", path: "/track-record", locale: "fa" },
    { name: "track-record-en", path: "/en/track-record", locale: "en" },
    { name: "research-fa", path: "/research", locale: "fa" },
    { name: "article-detail-fa", path: "/research/" + articleSlug, locale: "fa", articleDetail: true },
    { name: "opportunities-fa", path: "/projects", locale: "fa" },
    { name: "opportunity-detail-fa", path: "/projects/" + projectSlug, locale: "fa" },
    { name: "calls-detail-fa", path: "/calls/" + callSlug, locale: "fa", callDetail: true },
    { name: "updates-fa", path: "/updates", locale: "fa" },
    { name: "market-fa", path: "/market?channel=PUBLIC", locale: "fa", expectedChannel: "PUBLIC" },
    { name: "market-private-locked-fa", path: "/market?channel=ALPHA_PLUS", locale: "fa", expectedChannel: "ALPHA_PLUS", locked: true },
    { name: "member-login-fa", path: "/member/login", locale: "fa" },
    { name: "member-account-redirect-fa", path: "/member", locale: "fa", expectedRedirectPath: "/member/login" },
    { name: "member-account-redirect-en", path: "/en/member", locale: "en", expectedRedirectPath: "/en/member/login" },
    { name: "updates-search-fa", path: "/updates?q=" + encodeURIComponent("CI Project Workflow Coverage"), locale: "fa" },
    { name: "research-en", path: "/en/research", locale: "en" },
    { name: "article-detail-en", path: "/en/research/" + articleSlug, locale: "en", articleDetail: true },
    { name: "opportunities-en", path: "/en/projects", locale: "en" },
    { name: "opportunity-detail-en", path: "/en/projects/" + projectSlug, locale: "en" },
    { name: "calls-detail-en", path: "/en/calls/" + callSlug, locale: "en", callDetail: true },
    { name: "updates-en", path: "/en/updates", locale: "en" },
    { name: "market-en", path: "/en/market?channel=PUBLIC", locale: "en", expectedChannel: "PUBLIC" },
    { name: "member-login-en", path: "/en/member/login", locale: "en" },
    { name: "admin-login", path: "/admin/login", locale: "en" },
  ];

  try {
    await checkMobileNavigation(browser, localOrigin, outputDirectory);
    await auditPublic(browser, localOrigin, [
      ...targets,
      { name: "market-private-locked-en", path: "/en/market?channel=ALPHA_PLUS", locale: "en" },
    ]);
    await assertThemeRegressions(browser, localOrigin, outputDirectory);
    await captureHomepageVisualReview(browser, localOrigin, outputDirectory);
    await assertPublicControlThemes(browser, localOrigin, outputDirectory);
    const themeContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    try {
      const themePage = await themeContext.newPage();
      const englishThemeResponse = await themePage.goto(localOrigin + "/en", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(englishThemeResponse?.ok(), "English home must load for theme smoke");
      assert.equal(await themePage.locator("html").getAttribute("data-theme"), "dark",
        "new visitors must start in the documented Dark theme");

      const aboutDarkResponse = await themePage.goto(localOrigin + "/about", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(aboutDarkResponse?.ok(), "Persian About page must load in Dark theme");
      assert.equal(await themePage.locator("html").getAttribute("data-theme"), "dark");
      assert.equal(await themePage.locator("html").getAttribute("lang"), "fa");
      assert.equal(await themePage.locator("html").getAttribute("dir"), "rtl");
      const darkAboutVisual = await themePage.locator(".about-meme-culture").evaluate((panel) => {
        const scene = panel.querySelector('[data-testid="memeland-emblem-scene"]');
        const rect = scene?.getBoundingClientRect();
        return {
          sceneVisible: !!scene && rect.width > 0 && rect.height > 0,
          emblemColor: scene ? getComputedStyle(scene).getPropertyValue("--scene-emblem-mid").trim() : "",
          panelBackground: getComputedStyle(panel).backgroundImage,
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
        };
      });
      assert.ok(darkAboutVisual.sceneVisible, "the vector emblem must render in Dark theme");
      assert.ok(darkAboutVisual.emblemColor);
      assert.ok(darkAboutVisual.panelBackground.includes("gradient"));
      assert.ok(darkAboutVisual.documentWidth <= darkAboutVisual.viewportWidth + 2,
        "Dark About layout must not overflow horizontally");
      await themePage.evaluate(() => document.fonts.ready);
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-about-dark-fa.png"),
        fullPage: true,
        animations: "disabled",
      });

      await themePage.locator(".site-nav__links .theme-toggle").click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      const aboutLightResponse = await themePage.goto(localOrigin + "/en/about", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(aboutLightResponse?.ok(), "English About page must load in Light theme");
      const lightAboutVisual = await themePage.locator(".about-meme-culture").evaluate((panel) => {
        const scene = panel.querySelector('[data-testid="memeland-emblem-scene"]');
        const rect = scene?.getBoundingClientRect();
        return {
          sceneVisible: !!scene && rect.width > 0 && rect.height > 0,
          emblemColor: scene ? getComputedStyle(scene).getPropertyValue("--scene-emblem-mid").trim() : "",
          panelBackground: getComputedStyle(panel).backgroundImage,
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: document.documentElement.clientWidth,
        };
      });
      assert.ok(lightAboutVisual.sceneVisible, "the vector emblem must render in Light theme");
      assert.notEqual(lightAboutVisual.emblemColor, darkAboutVisual.emblemColor,
        "the emblem palette must change between Dark and Light themes");
      assert.ok(lightAboutVisual.panelBackground.includes("gradient"));
      assert.ok(lightAboutVisual.documentWidth <= lightAboutVisual.viewportWidth + 2,
        "Light About layout must not overflow horizontally");
      await themePage.evaluate(() => document.fonts.ready);
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-about-light-en.png"),
        fullPage: true,
        animations: "disabled",
      });

      await themePage.goto(localOrigin + "/about", { waitUntil: "domcontentloaded", timeout: 60000 });
      assert.equal(await themePage.locator("html").getAttribute("lang"), "fa");
      assert.equal(await themePage.locator("html").getAttribute("dir"), "rtl");
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-about-light-fa.png"),
        fullPage: true,
        animations: "disabled",
      });

      // Restore the original Dark baseline so the existing theme persistence checks
      // below continue to exercise the same initial state.
      await themePage.locator(".site-nav__links .theme-toggle").click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      await themePage.goto(localOrigin + "/en", { waitUntil: "domcontentloaded", timeout: 60000 });
      const desktopThemeToggle = themePage.locator(".site-nav__links .theme-toggle");
      assert.equal(await desktopThemeToggle.count(), 1);
      await desktopThemeToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      assert.match(await themePage.evaluate(() => document.cookie), /memeland_theme=light/);

      await themePage.setViewportSize({ width: 390, height: 844 });
      const synchronizedMobileMenu = themePage.locator("details.site-mobile-menu");
      await synchronizedMobileMenu.locator("summary").click();
      const synchronizedMobileToggle = synchronizedMobileMenu.locator(".theme-toggle");
      assert.equal(await synchronizedMobileToggle.getAttribute("aria-pressed"), "true",
        "the hidden mobile toggle must synchronize to the desktop Light selection");
      await synchronizedMobileToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      assert.equal(await synchronizedMobileToggle.getAttribute("aria-pressed"), "false",
        "the mobile toggle must update its own state");
      await synchronizedMobileToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      await themePage.setViewportSize({ width: 1440, height: 1000 });
      assert.equal(await desktopThemeToggle.getAttribute("aria-pressed"), "true",
        "the desktop toggle must synchronize after a mobile interaction");

      await themePage.evaluate(() => document.fonts.ready);
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-home-light-en.png"),
        fullPage: true,
        animations: "disabled",
      });

      const lightMarketResponse = await themePage.goto(localOrigin + "/en/market?channel=PUBLIC", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(lightMarketResponse?.ok(), "English Market must load in Light theme");
      const lightMarketFilter = themePage.locator("details.call-filter");
      await lightMarketFilter.locator("summary").click();
      await lightMarketFilter.locator(".call-filter__form").waitFor({ state: "visible" });
      const lightFilterColors = await lightMarketFilter.locator(".call-filter__form").evaluate((form) => {
        const backgroundProbe = document.createElement("span");
        backgroundProbe.style.backgroundColor = "var(--field-background)";
        const textProbe = document.createElement("span");
        textProbe.style.color = "var(--text)";
        document.body.append(backgroundProbe, textProbe);
        const expectedBackground = getComputedStyle(backgroundProbe).backgroundColor;
        const expectedText = getComputedStyle(textProbe).color;
        backgroundProbe.remove();
        textProbe.remove();

        const luminance = (color) => {
          const channels = (color.match(/[0-9.]+/g) ?? []).slice(0, 3).map(Number);
          const linear = channels.map((channel) => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
          return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
        };
        const contrast = (foreground, background) => {
          const first = luminance(foreground);
          const second = luminance(background);
          return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
        };
        return {
          expectedBackground,
          expectedText,
          fields: Array.from(form.querySelectorAll('input:not([type="hidden"]), select')).map((control) => ({
            background: getComputedStyle(control).backgroundColor,
            text: getComputedStyle(control).color,
            contrast: contrast(getComputedStyle(control).color, getComputedStyle(control).backgroundColor),
          })),
        };
      });
      assert.equal(lightFilterColors.fields.length, 3, "Market must expose its symbol, horizon and risk filters");
      assert.ok(lightFilterColors.fields.every((field) =>
        field.background === lightFilterColors.expectedBackground
        && field.text === lightFilterColors.expectedText
        && field.contrast >= 4.5
      ), `Light Market filter controls must use semantic tokens with readable contrast: ${JSON.stringify(lightFilterColors)}`);
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-market-light-en-filter-open.png"),
        fullPage: true,
        animations: "disabled",
      });

      await desktopThemeToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      const darkMarketResponse = await themePage.goto(localOrigin + "/en/market?channel=PUBLIC", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(darkMarketResponse?.ok(), "English Market must load in Dark theme");
      const darkMarketFilter = themePage.locator("details.call-filter");
      await darkMarketFilter.locator("summary").click();
      await darkMarketFilter.locator(".call-filter__form").waitFor({ state: "visible" });
      const darkFilterColors = await darkMarketFilter.locator(".call-filter__form").evaluate((form) => {
        const backgroundProbe = document.createElement("span");
        backgroundProbe.style.backgroundColor = "var(--field-background)";
        const textProbe = document.createElement("span");
        textProbe.style.color = "var(--text)";
        document.body.append(backgroundProbe, textProbe);
        const expectedBackground = getComputedStyle(backgroundProbe).backgroundColor;
        const expectedText = getComputedStyle(textProbe).color;
        backgroundProbe.remove();
        textProbe.remove();
        return Array.from(form.querySelectorAll('input:not([type="hidden"]), select')).map((control) => ({
          background: getComputedStyle(control).backgroundColor,
          text: getComputedStyle(control).color,
        })).every((field) => field.background === expectedBackground && field.text === expectedText);
      });
      assert.equal(darkFilterColors, true, "Dark Market controls must continue to follow the semantic theme tokens");
      await themePage.screenshot({
        path: resolve(outputDirectory, "desktop-market-dark-en-filter-open.png"),
        fullPage: true,
        animations: "disabled",
      });

      await desktopThemeToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      await themePage.goto(localOrigin + "/en", { waitUntil: "domcontentloaded", timeout: 60000 });

      const reloadedEnglishTheme = await themePage.reload({ waitUntil: "domcontentloaded" });
      assert.ok(reloadedEnglishTheme?.ok());
      assert.equal(await themePage.locator("html").getAttribute("data-theme"), "light",
        "the Light theme preference must survive a full page reload");

      await themePage.setViewportSize({ width: 390, height: 844 });
      const persianThemeResponse = await themePage.goto(localOrigin + "/", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(persianThemeResponse?.ok(), "Persian home must load for RTL theme smoke");
      const persianThemeState = await themePage.evaluate(() => ({
        theme: document.documentElement.dataset.theme,
        lang: document.documentElement.lang,
        direction: document.documentElement.dir,
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.equal(persianThemeState.theme, "light");
      assert.equal(persianThemeState.lang, "fa");
      assert.equal(persianThemeState.direction, "rtl");
      assert.ok(persianThemeState.documentWidth <= persianThemeState.viewportWidth + 2,
        "Persian Light theme must not introduce horizontal overflow");

      const mobileMenu = themePage.locator("details.site-mobile-menu");
      await mobileMenu.locator("summary").click();
      const mobileThemeToggle = mobileMenu.locator(".theme-toggle");
      assert.equal(await mobileThemeToggle.count(), 1);
      await mobileThemeToggle.click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      const reloadedPersianTheme = await themePage.reload({ waitUntil: "domcontentloaded" });
      assert.ok(reloadedPersianTheme?.ok());
      assert.equal(await themePage.locator("html").getAttribute("data-theme"), "dark",
        "switching back to Dark must also persist across reloads");

      await themePage.locator("details.site-mobile-menu > summary").click();
      await themePage.locator("details.site-mobile-menu .theme-toggle").click();
      await themePage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      await themePage.evaluate(() => document.fonts.ready);
      await themePage.screenshot({
        path: resolve(outputDirectory, "mobile-home-light-fa.png"),
        fullPage: true,
        animations: "disabled",
      });

      // Revisit every public, Member and Admin-login route in Light theme.
      // The Dark pass below covers all responsive sizes; this pass closes the
      // cross-route theme gap and captures a desktop Light screenshot per route.
      for (const viewport of [
        { name: "desktop", width: 1440, height: 1000, capture: true },
        { name: "mobile", width: 390, height: 844, capture: true },
      ]) {
        await themePage.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const target of targets) {
          const response = await themePage.goto(localOrigin + target.path, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
          });
          assert.ok(
            response?.ok(),
            `Light theme ${viewport.name} target ${target.path} returned ${response?.status() ?? "no response"}`,
          );
          const lightRouteState = await themePage.evaluate(() => ({
            theme: document.documentElement.dataset.theme,
            lang: document.documentElement.lang,
            direction: document.documentElement.dir,
            viewportWidth: document.documentElement.clientWidth,
            documentWidth: document.documentElement.scrollWidth,
            mainLandmarks: document.querySelectorAll("main").length,
            headings: document.querySelectorAll("h1").length,
          }));
          assert.equal(lightRouteState.theme, "light", `Light theme must persist on ${target.path}`);
          assert.equal(lightRouteState.lang, target.locale, `wrong language on ${target.path}`);
          assert.equal(
            lightRouteState.direction,
            target.locale === "fa" ? "rtl" : "ltr",
            `wrong text direction on ${target.path}`,
          );
          assert.ok(lightRouteState.mainLandmarks >= 1, `missing main landmark on ${target.path}`);
          assert.ok(lightRouteState.headings >= 1, `missing page heading on ${target.path}`);
          assert.ok(
            lightRouteState.documentWidth <= lightRouteState.viewportWidth + 2,
            `Light theme horizontal overflow at ${target.path} / ${viewport.name}: ${lightRouteState.documentWidth}px in ${lightRouteState.viewportWidth}px`,
          );
          if (["member-login-fa", "member-login-en", "admin-login"].includes(target.name)) {
            const title = await themePage.title();
            assert.equal((title.match(/MemeLand/g) ?? []).length, 1, `${target.path}: page title must name MemeLand once`);
          }
          await assertAccessiblePage(themePage, "Light " + viewport.name + " " + target.path);
          if (viewport.name === "mobile" && ["home-fa", "market-fa", "market-en", "calls-detail-fa", "member-login-fa"].includes(target.name)) {
            await assertReflowAndTextSpacing(themePage, "Light public " + target.name);
          }
          if (viewport.capture) {
            await themePage.evaluate(() => document.fonts.ready);
            await themePage.screenshot({
              path: resolve(outputDirectory, `light-${viewport.name}-${target.name}.png`),
              fullPage: viewport.name === "desktop",
              animations: "disabled",
            });
          }
        }
      }
    } finally {
      await themeContext.close();
    }

    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000, isMobile: false, targetGroup: "desktop" },
      { name: "laptop", width: 1024, height: 900, isMobile: false, targetGroup: "desktop" },
      { name: "tablet", width: 768, height: 1024, isMobile: false, targetGroup: "tablet" },
      { name: "mobile", width: 390, height: 844, isMobile: true, targetGroup: "mobile" },
      { name: "narrow-mobile", width: 360, height: 780, isMobile: true, targetGroup: "mobile" },
    ]) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        isMobile: viewport.isMobile,
      });
      const page = await context.newPage();
      const cspViolations = collectCspViolations(page);
      const seenCspNonces = new Set();

      for (const target of targets) {
        const mobileTargets = [
          "home-fa", "home-en", "about-fa", "about-en", "contact-fa", "contact-en", "track-record-fa", "track-record-en", "research-fa", "article-detail-fa", "opportunities-fa", "opportunity-detail-fa",
          "updates-fa", "market-fa", "market-private-locked-fa", "member-login-fa", "member-account-redirect-fa", "member-account-redirect-en", "research-en", "article-detail-en", "opportunities-en",
          "updates-en", "market-en", "calls-detail-fa", "calls-detail-en",
        ];
        const tabletTargets = [...mobileTargets, "opportunity-detail-en", "member-login-en"];
        if (viewport.targetGroup === "mobile" && !mobileTargets.includes(target.name)) continue;
        if (viewport.targetGroup === "tablet" && !tabletTargets.includes(target.name)) continue;

        const response = await page.goto(localOrigin + target.path, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        assert.ok(
          response?.ok(),
          `Screenshot target ${target.path} returned ${response?.status() ?? "no response"}`,
        );
        await assertNonceCsp(page, response, "Public route " + target.path + "/" + viewport.name, seenCspNonces);
        const documentState = await page.evaluate(() => ({
          lang: document.documentElement.lang,
          direction: document.documentElement.dir,
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
        }));
        assert.equal(documentState.lang, target.locale, `wrong document language at ${target.path}`);
        assert.equal(documentState.direction, target.locale === "fa" ? "rtl" : "ltr", `wrong text direction at ${target.path}`);
        if (target.name === "admin-login") {
          const standaloneToggle = page.locator("main .theme-toggle");
          assert.equal(await standaloneToggle.count(), 1, "standalone Admin login must expose one theme control");
          const toggleState = await standaloneToggle.evaluate((button) => ({
            theme: document.documentElement.dataset.theme,
            pressed: button.getAttribute("aria-pressed"),
            label: button.getAttribute("aria-label"),
          }));
          assert.equal(toggleState.pressed, toggleState.theme === "light" ? "true" : "false",
            "standalone Admin login control must match the server-rendered theme");
          assert.equal(toggleState.label, toggleState.theme === "light" ? "Dark theme" : "Light theme",
            "standalone Admin login control label must match the server-rendered theme");
        }
        const aboutScene = page.locator('[data-testid="memeland-emblem-scene"]');
        if (target.name === "about-fa" || target.name === "about-en") {
          assert.equal(await aboutScene.count(), 1, "the geometric MemeLand emblem must render only on About");
          const sceneState = await aboutScene.evaluate((scene) => ({
            accessibleName: scene.getAttribute("aria-label"),
            svgVisible: !!scene.querySelector("svg") && scene.querySelector("svg").getBoundingClientRect().width > 0,
          }));
          assert.ok(sceneState.accessibleName?.length, "the About emblem must have localized alternative text");
          assert.equal(sceneState.svgVisible, true, "the vector emblem must render at a visible size");
          assert.equal(await page.locator(".about-meme-culture__art img").count(), 0,
            "the retired frog image must not render on About");
        } else {
          assert.equal(await aboutScene.count(), 0, "the About emblem must not appear on unrelated routes");
        }
        const marketRadarImage = page.locator(".call-filter__summary-icon img");
        if (target.expectedChannel) {
          assert.equal(await marketRadarImage.count(), 1, "radar motif must appear in Market's filter control");
          try {
            await page.waitForFunction(
              (selector) => {
                const image = document.querySelector(selector);
                return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;
              },
              ".call-filter__summary-icon img",
              { timeout: 10000 },
            );
          } catch (error) {
            const imageState = await marketRadarImage.evaluate((image) => ({
              src: image.getAttribute("src"),
              currentSrc: image.currentSrc,
              srcSet: image.getAttribute("srcset"),
              loading: image.getAttribute("loading"),
              complete: image.complete,
              naturalWidth: image.naturalWidth,
              naturalHeight: image.naturalHeight,
            }));
            throw new Error(`Market radar did not decode: ${JSON.stringify(imageState)}. ${error instanceof Error ? error.message : String(error)}`);
          }
          const radarState = await marketRadarImage.evaluate((image) => ({
            loaded: image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0 && image.naturalWidth === image.naturalHeight,
            dimensions: image instanceof HTMLImageElement ? `${image.naturalWidth}×${image.naturalHeight}` : "not-an-image",
            alt: image.getAttribute("alt"),
          }));
          assert.equal(radarState.loaded, true, `transparent radar motif must decode as a square image; observed ${radarState.dimensions}`);
          assert.equal(radarState.alt, "", "radar motif is decorative and must be hidden from assistive technology");
        } else {
          assert.equal(await marketRadarImage.count(), 0, "radar motif must remain scoped to Market");
        }
        if (target.expectedChannel) {
          const activeChannelHref = await page.locator('.call-audience-switch a[aria-current="page"]').getAttribute("href");
          assert.ok(activeChannelHref?.includes("channel=" + target.expectedChannel), `wrong Market channel at ${target.path}`);
        }
        if (target.locked) {
          assert.equal(await page.locator(".call-locked-panel").count(), 1, "non-VIP Alpha Plus channel must show the locked state");
        }
        if (target.callDetail) {
          const detailHeadingSize = await page.locator(".page-intro__heading h1").evaluate((heading) => Number.parseFloat(getComputedStyle(heading).fontSize));
          assert.ok(detailHeadingSize <= (viewport.width <= 600 ? 40 : 60),
            "Issued Call detail heading must stay within the compact responsive type scale");
          const detail = page.locator(".call-detail");
          const detailMetaSize = await detail.locator(".call-detail__meta").evaluate((meta) => Number.parseFloat(getComputedStyle(meta).fontSize));
          assert.ok(detailMetaSize >= 12, "Issued Call record metadata must remain at least 12px");
          assert.equal(await detail.count(), 1, "published Call detail must render its semantic content container");
          assert.equal(await detail.locator(".call-detail__targets li").count(), 2, "both issued target levels must be visible");
          assert.equal(await detail.locator(".call-detail__timeline").count(), 1, "the appended event must appear in the Call timeline");
          assert.equal(await detail.locator(".call-detail__sources li").count(), 1, "the attached source must appear in Call evidence");
          const detailText = await detail.innerText();
          const pageTitle = await page.locator("h1").first().innerText();
          assert.ok(pageTitle.includes("CI Browser QA · Published Call Detail"), "the issued Call page title must be visible");
          assert.ok(detailText.includes("CI browser smoke commentary"), "the appended event body must be visible");
          assert.ok(detailText.includes("0.0012"), "the issued entry range must be visible without numeric coercion");
          assert.ok(detailText.includes("0.0015"), "the issued targets must be visible without numeric coercion");
        }
        if (target.articleDetail) {
          const articleDetail = page.locator(".research-article");
          assert.equal(await articleDetail.count(), 1, "published Research article must render its semantic detail container");
          assert.equal(await page.locator(".page-intro--compact").count(), 1,
            "Research article detail must use the compact responsive heading");
          const articleTitle = await page.locator(".page-intro__heading h1").innerText();
          assert.ok(articleTitle.includes("A carefully sourced and independently reviewed digital asset note"),
            "published fixture Article title must be visible");
          const articleText = await articleDetail.innerText();
          assert.ok(articleText.includes("Updated research context"), "updated rich-text article body must be visible");
          assert.ok(articleText.includes("The updated draft responds to reviewer feedback"),
            "published article body must retain its approved revision");
          assert.ok(articleText.includes("Corrected primary research source"),
            "the published article must display its source provenance");
          assert.ok(articleText.includes("CI Test Owner"), "the published article author must be visible");
          assert.equal(await articleDetail.locator(".research-article__meta-item").count(), 3,
            "publication date, author and source count metadata must all render");
          assert.equal(await articleDetail.locator(".research-article__sources li").count(), 1,
            "the attached article source must appear in the evidence list");
          assert.equal(await articleDetail.locator(".research-article__disclaimer").count(), 1,
            "Research article risk and scope disclaimer must be visible");
          const articleTypography = await page.evaluate(() => {
            const heading = document.querySelector(".page-intro__heading h1");
            const meta = document.querySelector(".research-article__meta");
            const label = document.querySelector(".research-article__meta-label");
            const value = document.querySelector(".research-article__meta-item time, .research-article__meta-item > span:last-child");
            if (!(heading instanceof HTMLElement) || !(meta instanceof HTMLElement)
              || !(label instanceof HTMLElement) || !(value instanceof HTMLElement)) return null;
            return {
              heading: Number.parseFloat(getComputedStyle(heading).fontSize),
              meta: Number.parseFloat(getComputedStyle(meta).fontSize),
              label: Number.parseFloat(getComputedStyle(label).fontSize),
              value: Number.parseFloat(getComputedStyle(value).fontSize),
            };
          });
          assert.ok(articleTypography, "Research article heading and metadata typography must be measurable");
          assert.ok(articleTypography.heading <= (viewport.width <= 600 ? 40 : 60),
            "Research article heading must stay within the compact responsive type scale");
          assert.ok(articleTypography.meta >= 12 && articleTypography.label >= 11 && articleTypography.value >= 12,
            "Research article publication metadata must remain readable at 12px/11px/12px minimums");
          const bodyLocale = await articleDetail.locator(".research-article__body")
            .evaluate((body) => body.closest("[lang]")?.getAttribute("lang"));
          assert.equal(bodyLocale, "en", "the fixture's original English article content must retain its language marker");
          const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute("href");
          assert.ok(canonicalHref, "published article must expose a canonical URL");
          assert.equal(new URL(canonicalHref, localOrigin).pathname, "/en/research/" + articleSlug,
            "both locale routes must canonicalize to the original published English article");
          const robotsMeta = page.locator('meta[name="robots"]');
          const robots = (await robotsMeta.count()) > 0
            ? await robotsMeta.getAttribute("content") ?? ""
            : "";
          if (target.locale === "fa") {
            assert.ok(articleText.includes("متن اصلی به زبان انگلیسی منتشر شده است."),
              "Persian fallback must disclose the original content language in Persian");
            assert.ok(robots.includes("noindex"), "a fallback article on the non-original locale must remain no-index");
          } else {
            assert.ok(!robots.includes("noindex"), "the original English article must remain indexable");
          }
        }

        assert.ok(
          documentState.documentWidth <= documentState.viewportWidth + 2,
          `horizontal overflow at ${target.path} / ${viewport.name}: ${documentState.documentWidth}px document in ${documentState.viewportWidth}px viewport`,
        );
        if (viewport.name === "desktop" || viewport.name === "mobile") {
          await assertAccessiblePage(page, "Dark " + viewport.name + " " + target.path);
        }
        if (viewport.name === "mobile" && ["home-fa", "market-fa", "market-en", "calls-detail-fa", "member-login-fa"].includes(target.name)) {
          await assertReflowAndTextSpacing(page, "Dark public " + target.name);
        }
        if (target.name === "market-fa" || target.name === "market-en") {
          const cardLayout = await page.evaluate(() => {
            const grid = document.querySelector(".call-card-grid");
            const card = grid?.querySelector(".call-card");
            if (!(grid instanceof HTMLElement) || !(card instanceof HTMLElement)) return null;
            const gridRect = grid.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            return {
              single: grid.classList.contains("call-card-grid--single"),
              cardCount: grid.querySelectorAll(".call-card").length,
              gridCenter: gridRect.left + gridRect.width / 2,
              cardCenter: cardRect.left + cardRect.width / 2,
              cardWidth: cardRect.width,
              setupFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".call-card__setup")).fontSize),
              metadataFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".call-card__metadata")).fontSize),
              entryLabelFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".call-card__entry-label")).fontSize),
            };
          });
          assert.ok(cardLayout, "Market must render its call card grid");
          if (cardLayout.cardCount === 1 && viewport.width > 850) {
            assert.equal(cardLayout.single, true, "a lone Call must use the single-card layout");
            assert.ok(Math.abs(cardLayout.cardCenter - cardLayout.gridCenter) <= 2,
              "a lone Call must be centered in the Market content measure");
            assert.ok(cardLayout.cardWidth <= 562, "a lone Call must keep a readable, bounded desktop width");
          }
          assert.ok(cardLayout.setupFontSize >= 12, "Call setup metadata must remain at least 12px");
          assert.ok(cardLayout.metadataFontSize >= 12, "Call risk and horizon metadata must remain at least 12px");
          assert.ok(cardLayout.entryLabelFontSize >= 11, "Call entry labels must remain at least 11px");

          const marketLayout = await page.evaluate(() => {
            const section = document.querySelector(".page-intro--market");
            const heading = section?.querySelector(".page-intro__heading");
            const content = section?.querySelector(".page-intro__content");
            if (!(section instanceof HTMLElement) || !(heading instanceof HTMLElement) || !(content instanceof HTMLElement)) {
              return null;
            }
            const sectionRect = section.getBoundingClientRect();
            const headingRect = heading.getBoundingClientRect();
            const contentRect = content.getBoundingClientRect();
            return {
              sectionCenter: sectionRect.left + sectionRect.width / 2,
              headingCenter: headingRect.left + headingRect.width / 2,
              contentCenter: contentRect.left + contentRect.width / 2,
              headingWidth: headingRect.width,
              contentWidth: contentRect.width,
            };
          });
          assert.ok(marketLayout, "Market must use its dedicated centered content layout");
          assert.ok(Math.abs(marketLayout.headingCenter - marketLayout.sectionCenter) <= 2,
            `Market heading must align to the centered content measure at ${viewport.width}px`);
          assert.ok(Math.abs(marketLayout.contentCenter - marketLayout.sectionCenter) <= 2,
            `Market controls and results must align to the centered content measure at ${viewport.width}px`);
          assert.ok(marketLayout.headingWidth <= 962 && marketLayout.contentWidth <= 962,
            "Market content must respect the 960px desktop measure");
        }

        if (target.name === "about-fa" || target.name === "about-en") {
          const expectedAboutTitle = target.locale === "fa"
            ? "بازار DEX و پروژه‌های تازه را بررسی می‌کنیم."
            : "We cover DEX markets and new projects.";
          assert.ok((await page.title()).includes(expectedAboutTitle),
            "About metadata title must match the active locale");
        }

        if (target.expectedRedirectPath) {
          assert.equal(new URL(page.url()).pathname, target.expectedRedirectPath,
            "an unauthenticated member account route must redirect to login without losing its locale");
          assert.equal(await page.locator('input[type="email"]').count(), 1,
            "the localized member login form must be visible after the private-route redirect");
          const expectedLoginTitle = target.locale === "fa" ? "ورود به MemeLand" : "Sign in to MemeLand";
          assert.ok((await page.title()).includes(expectedLoginTitle),
            "private-route redirect must retain localized login metadata");
        }

        if (target.name === "track-record-fa" || target.name === "track-record-en") {
          const expectedHeading = target.locale === "fa"
            ? "گزارش عملکرد MemeLand"
            : "Our performance reports";
          const expectedNotice = target.locale === "fa"
            ? "هنوز گزارش عملکرد تأییدشده‌ای منتشر نکرده‌ایم."
            : "No verified performance report is available yet.";
          assert.ok((await page.locator("h1").first().innerText()).includes(expectedHeading),
            "Track Record heading must match the active locale");
          assert.ok((await page.locator("#performance-notice-title").innerText()).includes(expectedNotice),
            "Track Record notice must match the active locale");
          const robots = await page.locator('meta[name="robots"]').getAttribute("content");
          assert.ok(robots?.includes("noindex"), "Track Record must remain non-indexable");
          assert.equal(await page.locator(".panel a").count(), 0,
            "Track Record must not expose unverified performance destinations");
        }

        if (target.name === "contact-fa" || target.name === "contact-en") {
          assert.equal(await page.locator(".page-intro--compact").count(), 1,
            "Contact page must use a compact editorial heading");
          assert.equal(await page.locator("#contact-notice-title").count(), 1,
            "Contact page must render its localized verified-channel notice");
          const contactCopy = target.locale === "fa"
            ? "راه‌های ارتباط با ما"
            : "Follow MemeLand";
          assert.ok((await page.locator("#contact-notice-title").innerText()).includes(contactCopy),
            "Contact notice must match the active locale");
          const contactLinks = await page.locator(".contact-placeholder a").evaluateAll((links) =>
            links.map((link) => link.href),
          );
          assert.deepEqual(contactLinks, [
            "https://t.me/memetrend_fa",
            "https://t.me/memeland_assist",
            "https://www.instagram.com/memeland_pro/",
          ], "Contact page must expose only the supplied official contact destinations");
        }

        if (target.name === "opportunity-detail-fa" || target.name === "opportunity-detail-en") {
          assert.equal(
            await page.locator(".page-intro--compact").count(),
            1,
            "Opportunity profile must use the compact detail header",
          );
          const setup = page.locator("article.panel").filter({ hasText: "CI Browser QA · Published Call Detail" });
          assert.equal(await setup.getAttribute("dir"), target.locale === "fa" ? "rtl" : "ltr");
          assert.ok((await setup.innerText()).includes(target.locale === "fa" ? "میان‌مدت · ریسک زیاد" : "Mid term · High risk"));
          assert.equal(await setup.locator(".font-numeric").getAttribute("dir"), "ltr");
          const profileTypography = await page.evaluate(() => {
            const heading = document.querySelector(".page-intro__heading h1");
            const metadata = document.querySelector(".project-detail__meta");
            const type = document.querySelector(".project-detail__type");
            if (!(heading instanceof HTMLElement) || !(metadata instanceof HTMLElement)) return null;
            return {
              headingFontSize: Number.parseFloat(getComputedStyle(heading).fontSize),
              metadataFontSize: Number.parseFloat(getComputedStyle(metadata).fontSize),
              typeFontSize: type instanceof HTMLElement ? Number.parseFloat(getComputedStyle(type).fontSize) : null,
            };
          });
          assert.ok(profileTypography, "Opportunity profile heading and metadata must be present");
          assert.ok(profileTypography.headingFontSize <= (viewport.width <= 600 ? 40 : 60),
            "Opportunity profile heading must stay within the compact responsive type scale");
          assert.ok(profileTypography.metadataFontSize >= 12, "Opportunity profile publication metadata must be at least 12px");
          if (profileTypography.typeFontSize !== null) {
            assert.ok(profileTypography.typeFontSize >= 11, "Opportunity taxonomy badge must be at least 11px");
          }
        }

        if (target.name === "research-fa" || target.name === "research-en") {
          assert.equal(
            await page.locator(".page-intro--compact").count(),
            1,
            "Research directory must use the compact editorial page header",
          );
          const researchGrid = await page.evaluate(() => {
            const grid = document.querySelector(".research-card-grid");
            if (!(grid instanceof HTMLElement)) return null;
            const card = grid.querySelector(".research-card");
            if (!(card instanceof HTMLElement)) {
              return { cardCount: 0, single: grid.classList.contains("research-card-grid--single") };
            }
            const gridRect = grid.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            return {
              cardCount: grid.querySelectorAll(".research-card").length,
              single: grid.classList.contains("research-card-grid--single"),
              gridCenter: gridRect.left + gridRect.width / 2,
              cardCenter: cardRect.left + cardRect.width / 2,
              cardWidth: cardRect.width,
              metaFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".research-card__meta")).fontSize),
              excerptFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".research-card__excerpt")).fontSize),
              footerFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".research-card__footer")).fontSize),
            };
          });
          if (researchGrid?.cardCount > 0) {
            if (researchGrid.cardCount === 1 && viewport.width > 850) {
              assert.equal(researchGrid.single, true, "one article must use the single-card layout");
              assert.ok(Math.abs(researchGrid.cardCenter - researchGrid.gridCenter) <= 2,
                "a single Research article must be centered");
              assert.ok(researchGrid.cardWidth <= 622, "a single article card must have a bounded width");
            }
            assert.ok(researchGrid.metaFontSize >= 12, "Research date/category metadata must be at least 12px");
            assert.ok(researchGrid.excerptFontSize >= 13, "Research excerpt text must be at least 13px");
            assert.ok(researchGrid.footerFontSize >= 12, "Research source/action metadata must be at least 12px");
          } else {
            assert.ok(await page.locator(".brand-empty-state").count() === 1,
              "an empty Research library must show its branded empty state");
          }
        }

        if (target.name === "updates-fa" || target.name === "updates-en") {
          assert.equal(
            await page.locator(".page-intro--compact").count(),
            1,
            "Updates directory must use the compact editorial page header",
          );
          const updateTypography = await page.evaluate(() => {
            const entry = document.querySelector(".updates-entry");
            if (!(entry instanceof HTMLElement)) return null;
            return {
              metaFontSize: Number.parseFloat(getComputedStyle(entry.querySelector(".updates-entry__meta")).fontSize),
              typeFontSize: Number.parseFloat(getComputedStyle(entry.querySelector(".updates-entry__project-type")).fontSize),
              projectFontSize: Number.parseFloat(getComputedStyle(entry.querySelector(".updates-entry__project")).fontSize),
              bodyFontSize: Number.parseFloat(getComputedStyle(entry.querySelector(".updates-entry__body")).fontSize),
              footerFontSize: Number.parseFloat(getComputedStyle(entry.querySelector(".updates-entry__footer a")).fontSize),
            };
          });
          assert.ok(updateTypography, "Updates archive must render a published entry");
          assert.ok(updateTypography.metaFontSize >= 12, "Update author and date metadata must be at least 12px");
          assert.ok(updateTypography.typeFontSize >= 11, "Update opportunity type must be at least 11px");
          assert.ok(updateTypography.projectFontSize >= 11, "Update project identity must be at least 11px");
          assert.ok(updateTypography.bodyFontSize >= 13, "Update content preview must be at least 13px");
          assert.ok(updateTypography.footerFontSize >= 12, "Update context action must be at least 12px");
        }

        if (target.name === "opportunities-fa" || target.name === "opportunities-en") {
          assert.equal(
            await page.locator(".page-intro--compact").count(),
            1,
            "Opportunity directory must use the compact editorial page header",
          );
          const opportunityLayout = await page.evaluate(() => {
            const grid = document.querySelector(".opportunity-card-grid");
            const card = grid?.querySelector(".opportunity-card");
            if (!(grid instanceof HTMLElement) || !(card instanceof HTMLElement)) return null;
            const gridRect = grid.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();
            return {
              single: grid.classList.contains("opportunity-card-grid--single"),
              cardCount: grid.querySelectorAll(".opportunity-card").length,
              gridCenter: gridRect.left + gridRect.width / 2,
              cardCenter: cardRect.left + cardRect.width / 2,
              cardWidth: cardRect.width,
              topLineFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".opportunity-card__topline")).fontSize),
              typeFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".opportunity-card__type")).fontSize),
              footerFontSize: Number.parseFloat(getComputedStyle(card.querySelector(".opportunity-card__footer")).fontSize),
            };
          });
          assert.ok(opportunityLayout, "Opportunity directory must render its card grid");
          if (opportunityLayout.cardCount === 1 && viewport.width > 850) {
            assert.equal(opportunityLayout.single, true, "a lone Opportunity must use the single-card layout");
            assert.ok(Math.abs(opportunityLayout.cardCenter - opportunityLayout.gridCenter) <= 2,
              "a lone Opportunity must be centered in the directory content measure");
            assert.ok(opportunityLayout.cardWidth <= 562, "a lone Opportunity must keep a bounded desktop width");
          }
          assert.ok(opportunityLayout.topLineFontSize >= 12, "Opportunity date and identity metadata must be at least 12px");
          assert.ok(opportunityLayout.typeFontSize >= 11, "Opportunity type label must be at least 11px");
          assert.ok(opportunityLayout.footerFontSize >= 12, "Opportunity source and action metadata must be at least 12px");
        }

        if (target.name === "home-fa" || target.name === "home-en") {
          if (viewport.width <= 850) {
            const homeHeroLayout = await page.locator(".home-hero--client").evaluate((hero) => {
              const copy = hero.querySelector(".home-hero__copy");
              const signature = hero.querySelector(".home-hero__signature");
              if (!(copy instanceof HTMLElement) || !(signature instanceof HTMLElement)) return null;
              const copyRect = copy.getBoundingClientRect();
              const signatureRect = signature.getBoundingClientRect();
              return {
                copyBottom: copyRect.bottom,
                signatureTop: signatureRect.top,
              };
            });
            assert.ok(homeHeroLayout, "Home Hero copy and artwork must both be present");
            assert.ok(
              homeHeroLayout.signatureTop >= homeHeroLayout.copyBottom - 1,
              `Home Hero must stack copy above artwork at ${viewport.width}px; copy bottom=${homeHeroLayout.copyBottom}px, artwork top=${homeHeroLayout.signatureTop}px`,
            );
          }

          const brandDirection = await page.locator(".brand-tagline").evaluate((element) => {
            const style = getComputedStyle(element);
            const mark = document.querySelector(".brand-mark");
            const markStyle = mark instanceof HTMLElement ? getComputedStyle(mark) : null;
            const heroImage = document.querySelector(".home-hero__signature-image");
            return {
              direction: style.direction,
              borderInlineStartWidth: style.borderInlineStartWidth,
              borderInlineEndWidth: style.borderInlineEndWidth,
              paddingInlineStart: style.paddingInlineStart,
              marginInlineStart: style.marginInlineStart,
              markWidth: markStyle?.width ?? null,
              markHeight: markStyle?.height ?? null,
              brandBackgroundImage: markStyle?.backgroundImage ?? "",
              heroImageLoaded: heroImage instanceof HTMLImageElement && heroImage.complete && heroImage.naturalWidth > 0 && heroImage.naturalHeight > 0,
            };
          });
          assert.equal(brandDirection.direction, target.locale === "fa" ? "rtl" : "ltr");
          assert.equal(brandDirection.borderInlineStartWidth, "1px", "brand divider must follow inline start in both locales");
          assert.equal(brandDirection.borderInlineEndWidth, "0px", "brand divider must not remain on the physical left");
          assert.equal(brandDirection.paddingInlineStart, "12px");
          assert.equal(brandDirection.marginInlineStart, "2px");
          const expectedBrandMarkSize = viewport.width <= 600 ? "34px" : "36px";
          assert.equal(brandDirection.markWidth, expectedBrandMarkSize, `shared brand emblem must retain its compact responsive size at ${viewport.width}px`);
          assert.equal(brandDirection.markHeight, expectedBrandMarkSize, `shared brand emblem must retain its compact responsive size at ${viewport.width}px`);
          assert.ok(brandDirection.brandBackgroundImage.includes("/brand/memeland-emblem.webp"),
            "shared brand mark must use the approved CSS WebP asset");
          assert.equal(brandDirection.heroImageLoaded, true, "homepage signature artwork must load in the browser");

          const wordmarkState = await page.locator(".site-header .brand-wordmark").evaluate((element) => {
            const style = getComputedStyle(element);
            return {
              text: element.textContent?.trim() ?? "",
              dir: element.getAttribute("dir"),
              lang: element.getAttribute("lang"),
              direction: style.direction,
              unicodeBidi: style.unicodeBidi,
            };
          });
          assert.equal(wordmarkState.text, "MemeLand", "visible wordmark must preserve the exact brand spelling");
          assert.equal(wordmarkState.dir, "ltr", "Latin brand wordmark must opt out of page RTL direction");
          assert.equal(wordmarkState.lang, "en", "Latin brand wordmark must declare its language");
          assert.equal(wordmarkState.direction, "ltr", "computed wordmark direction must remain LTR in both locales");
          assert.equal(wordmarkState.unicodeBidi, "isolate", "brand wordmark must be isolated from surrounding RTL text");
        }

        if (viewport.name === "mobile" && (target.name === "home-fa" || target.name === "home-en")) {
          await page.keyboard.press("Tab");
          assert.equal(
            await page.evaluate(() => document.activeElement?.classList.contains("brand-lockup") ?? false),
            true,
            "the first mobile keyboard stop should be the MemeLand home link",
          );
          await page.keyboard.press("Tab");
          const menuToggleFocus = await page.evaluate(() => {
            const active = document.activeElement;
            const style = active instanceof HTMLElement ? getComputedStyle(active) : null;
            return {
              isMenuToggle: active?.classList.contains("site-mobile-menu__toggle") ?? false,
              outlineStyle: style?.outlineStyle ?? "",
              outlineWidth: style?.outlineWidth ?? "",
            };
          });
          assert.equal(menuToggleFocus.isMenuToggle, true, "the mobile menu must be reachable by keyboard");
          assert.equal(menuToggleFocus.outlineStyle, "solid", "the mobile menu must show a visible keyboard focus outline");
          assert.equal(menuToggleFocus.outlineWidth, "2px", "the mobile menu focus outline must remain visible");
          await page.keyboard.press("Enter");
          const menuState = await page.locator(".site-mobile-menu").evaluate((details) => ({
            open: details.open,
            links: Array.from(details.querySelectorAll("a")).map((link) => ({
              href: link.getAttribute("href"),
              lang: link.getAttribute("lang"),
              accessibleName: link.getAttribute("aria-label") || link.textContent?.trim() || "",
              visible: link.getClientRects().length > 0 && getComputedStyle(link).visibility !== "hidden",
            })),
          }));
          assert.equal(menuState.open, true, "Enter must open the native mobile menu");
          const expectedLoginHref = target.locale === "en" ? "/en/member/login" : "/member/login";
          const loginLink = menuState.links.find((link) => link.href === expectedLoginHref);
          assert.ok(loginLink?.visible && loginLink.accessibleName, "member sign-in must be visible and named on mobile");
          const expectedLanguage = target.locale === "en" ? "fa" : "en";
          const expectedLanguageHref = target.locale === "en" ? "/" : "/en";
          const languageLink = menuState.links.find((link) => link.lang === expectedLanguage);
          assert.ok(languageLink?.visible && languageLink.accessibleName, "language switcher must be visible and named on mobile");
          assert.equal(languageLink.href, expectedLanguageHref, "mobile language switch must preserve the current route");
          await page.keyboard.press("Tab");
          await page.keyboard.press("Escape");
          assert.equal(await page.locator(".site-mobile-menu").evaluate((details) => details.open), false,
            "Escape must close the mobile menu from its contents");
          assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("site-mobile-menu__toggle")), true,
            "Escape must return focus to the mobile menu toggle");
          await page.keyboard.press("Enter");
          await page.keyboard.press("Enter");
          assert.equal(
            await page.locator(".site-mobile-menu").evaluate((details) => details.open),
            false,
            "Enter must close the mobile menu after opening it",
          );
          await page.emulateMedia({ reducedMotion: "reduce" });
          const reducedMotionState = await page.evaluate(() => {
            const navLink = document.querySelector(".site-nav__link");
            const researchCard = document.querySelector(".home-research-card");
            const loadingLine = document.createElement("div");
            loadingLine.className = "runtime-loading__line";
            document.body.append(loadingLine);
            const state = {
              scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
              navTransitionDuration: navLink instanceof HTMLElement
                ? getComputedStyle(navLink).transitionDuration
                : null,
              cardTransitionDuration: researchCard instanceof HTMLElement
                ? getComputedStyle(researchCard).transitionDuration
                : null,
              loadingAnimationName: getComputedStyle(loadingLine).animationName,
            };
            loadingLine.remove();
            return state;
          });
          assert.equal(reducedMotionState.scrollBehavior, "auto",
            "reduced motion must disable smooth scrolling");
          assert.equal(reducedMotionState.navTransitionDuration, "0s",
            "reduced motion must remove navigation transitions");
          assert.equal(reducedMotionState.cardTransitionDuration, "0s",
            "reduced motion must remove decorative card transitions");
          assert.equal(reducedMotionState.loadingAnimationName, "none",
            "reduced motion must disable the loading shimmer");
          await page.emulateMedia({ reducedMotion: "no-preference" });
        }

        await page.evaluate(() => document.fonts.ready);
        const typography = await page.evaluate(() => {
          const direction = document.documentElement.dir;
          const bodyFont = getComputedStyle(document.body).fontFamily;
          const isVisible = (element) => {
            const style = getComputedStyle(element);
            return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
          };
          const latinSample = Array.from(document.querySelectorAll('[dir="ltr"], [lang^="en"], code, pre, .call-card__asset, .font-numeric'))
            .find((element) =>
              element !== document.documentElement &&
              element !== document.body &&
              !element.matches(".brand-wordmark, .brand-tagline, .home-hero__signature-caption, .site-nav__link--language") &&
              isVisible(element),
            ) ?? null;
          const brandSample = document.querySelector(".brand-wordmark");
          const brandAccentSample = Array.from(document.querySelectorAll(".brand-tagline, .home-hero__signature-caption, .site-nav__link--language"))
            .find(isVisible) ?? null;
          const latinFont = latinSample ? getComputedStyle(latinSample).fontFamily : null;
          const brandFont = brandSample ? getComputedStyle(brandSample).fontFamily : null;
          const brandAccentFont = brandAccentSample ? getComputedStyle(brandAccentSample).fontFamily : null;
          const firstFamily = (family) => family.split(",")[0].trim();
          return {
            bodyFont,
            latinFont,
            brandFont,
            brandAccentFont,
            bodyFontLoaded: document.fonts.check("400 16px " + firstFamily(bodyFont)),
            latinFontLoaded: latinFont ? document.fonts.check("400 16px " + firstFamily(latinFont)) : null,
            brandFontLoaded: brandFont ? document.fonts.check("700 16px " + firstFamily(brandFont)) : null,
            brandAccentFontLoaded: brandAccentFont ? document.fonts.check("700 16px " + firstFamily(brandAccentFont)) : null,
            primaryFont: direction === "rtl" ? "estedad" : "inter",
          };
        });
        assert.ok(
          typography.bodyFont.toLowerCase().includes(typography.primaryFont),
          `wrong primary font on ${target.path}: ${typography.bodyFont}`,
        );
        assert.ok(
          typography.bodyFontLoaded,
          `primary font did not load on ${target.path}: ${typography.bodyFont}`,
        );
        const hasLatinSample = Boolean(typography.latinFont);
        if (typography.brandFont) {
          assert.ok(typography.brandFont.toLowerCase().replace(/[_-]/g, "").includes("spacegrotesk"), `brand wordmark must use Space Grotesk on ${target.path}: ${typography.brandFont}`);
          assert.ok(typography.brandFontLoaded, `Space Grotesk did not load for the brand wordmark on ${target.path}`);
        }
        if (target.locale === "fa" && hasLatinSample) {
          assert.ok(typography.latinFont.toLowerCase().includes("system-ui"),
            `RTL Latin data must use the system UI stack without downloading Inter on ${target.path}: ${typography.latinFont}`);
          assert.ok(!typography.latinFont.toLowerCase().includes("inter"),
            `RTL Latin data must not fall back to Inter on ${target.path}: ${typography.latinFont}`);
        }
        if (target.locale === "fa" && typography.brandAccentFont) {
          assert.ok(typography.brandAccentFont.toLowerCase().replace(/[_-]/g, "").includes("spacegrotesk"),
            `Persian brand accents must reuse Space Grotesk on ${target.path}: ${typography.brandAccentFont}`);
          assert.ok(typography.brandAccentFontLoaded,
            `Space Grotesk did not load for Persian brand accents on ${target.path}`);
        }
        assertNoCspViolations(cspViolations, "Public route " + target.path + "/" + viewport.name);
        // Keep the keyboard-focus assertions above, but do not bake the final
        // test's focused control into otherwise neutral UI reference screenshots.
        await page.evaluate(() => {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        });
        await page.screenshot({
          path: resolve(outputDirectory, `${viewport.name}-${target.name}.png`),
          // Phone and tablet layouts show a fixed bottom navigation; capture their actual viewport.
          fullPage: viewport.name === "desktop",
          animations: "disabled",
        });

        if (target.callDetail && viewport.targetGroup === "mobile") {
          const detailSections = [
            ["price-plan", ".call-detail__price-plan"],
            ["timeline", ".call-detail__timeline"],
            ["sources", ".call-detail__sources"],
          ];
          for (const [sectionName, selector] of detailSections) {
            const section = page.locator(selector);
            assert.equal(await section.count(), 1, `Call detail section must exist before its screenshot: ${selector}`);
            await section.scrollIntoViewIfNeeded();
            await page.screenshot({
              path: resolve(outputDirectory, `${viewport.name}-${target.name}-${sectionName}.png`),
              fullPage: false,
              animations: "disabled",
            });
          }
        }
      }

      await context.close();
    }

    // Save one authenticated editorial-workspace view while the owner session is still active.
    const adminForwardedHeaders = {
      "X-Forwarded-Host": host,
      "X-Forwarded-Proto": "https",
    };
    const adminContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: adminForwardedHeaders,
    });
    await adminContext.addCookies(cookieHeader.split(/;\s*/).map((pair) => {
      const separator = pair.indexOf("=");
      assert.ok(separator > 0, "Admin session cookie must be valid");
      return {
        name: pair.slice(0, separator),
        value: pair.slice(separator + 1),
        domain: localHost,
        path: "/",
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
      };
    }));
    const adminPage = await adminContext.newPage();
    const adminCspViolations = collectCspViolations(adminPage);
    const seenAdminCspNonces = new Set();
    const adminResponse = await adminPage.goto(localOrigin + "/admin", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    if (adminResponse?.ok()) {
      await assertNonceCsp(adminPage, adminResponse, "Admin dashboard initial load", seenAdminCspNonces);
      assert.equal(await adminPage.locator("html").getAttribute("lang"), "en");
      assert.equal(await adminPage.locator("html").getAttribute("dir"), "ltr");
      const persianToggle = adminPage.getByRole("button", { name: "Switch admin language to Persian" });
      assert.equal(await persianToggle.isVisible(), true, "authenticated Admin header must expose a language switcher");
      await persianToggle.click();
      await adminPage.waitForFunction(() =>
        document.documentElement.lang === "fa" && document.documentElement.dir === "rtl",
      );
      assert.ok(await adminPage.evaluate(() => document.cookie.includes("memeland_admin_locale=fa")),
        "Admin language choice must persist in its scoped preference cookie");
      const persianAdminResponse = await adminPage.goto(localOrigin + "/admin/members", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(persianAdminResponse?.ok(), "OWNER must retain access after switching the Admin UI to Persian");
      assert.equal(new URL(adminPage.url()).pathname, "/admin/members",
        "Persian Admin navigation must retain the authenticated owner session");
      await assertNonceCsp(adminPage, persianAdminResponse, "Persian Admin locale persistence", seenAdminCspNonces);
      assert.equal(await adminPage.locator("html").getAttribute("lang"), "fa");
      assert.equal(await adminPage.locator("html").getAttribute("dir"), "rtl");
      const persianDashboardLink = adminPage.locator(".admin-nav-link").filter({ hasText: "داشبورد" }).first();
      assert.equal(await persianDashboardLink.count(), 1);
      assert.equal((await persianDashboardLink.textContent())?.trim(), "داشبورد",
        "Admin navigation must use Persian dictionary labels");
      assert.equal(await adminPage.getByRole("heading", { name: "حساب‌های اعضا", exact: true }).count(), 1);
      assert.equal(await adminPage.getByRole("button", { name: "ایجاد عضو دعوت‌شده", exact: true }).count(), 1);
      assert.equal(await adminPage.getByRole("button", { name: "اعطای VIP به عضو دعوت‌شده", exact: true }).count(), 1);
      await adminPage.screenshot({ path: resolve(outputDirectory, "desktop-admin-members-fa.png"), fullPage: true, animations: "disabled" });
      const persianTeamResponse = await adminPage.goto(localOrigin + "/admin/team", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(persianTeamResponse?.ok(), "Persian team directory must retain OWNER access");
      await assertNonceCsp(adminPage, persianTeamResponse, "Persian team directory", seenAdminCspNonces);
      assert.equal(await adminPage.locator("html").getAttribute("dir"), "rtl");
      assert.equal(await adminPage.getByRole("heading", { name: "فهرست تیم", exact: true }).count(), 1);
      assert.equal(await adminPage.getByRole("button", { name: "ایجاد حساب مدیر", exact: true }).count(), 1);
      await adminPage.screenshot({ path: resolve(outputDirectory, "desktop-admin-team-fa.png"), fullPage: true, animations: "disabled" });
      const persianEditorialRoutes = [
        { path: "/admin", heading: "وضعیت محتوا", selector: ".admin-status-grid", screenshot: "dashboard" },
        { path: "/admin/articles?q=ci-locale-no-match-987654", heading: "هیچ مقاله‌ای با این فیلترها مطابقت ندارد.", screenshot: "articles-empty" },
        { path: "/admin/articles/new", heading: "مقاله پژوهشی جدید", screenshot: "article-new" },
        { path: "/admin/projects/new", heading: "پروژه جدید", selector: "#project-name", screenshot: "project-new" },
        { path: "/admin/calls/new", heading: "ایجاد کال / موقعیت", screenshot: "call-new" },
      ];
      for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
        await adminPage.setViewportSize(viewport);
        for (const route of persianEditorialRoutes) {
          const response = await adminPage.goto(localOrigin + route.path, { waitUntil: "domcontentloaded", timeout: 60000 });
          assert.ok(response?.ok(), "Persian editorial route must remain accessible: " + route.path);
          await assertNonceCsp(adminPage, response, "Persian editorial " + route.path, seenAdminCspNonces);
          assert.equal(await adminPage.locator("html").getAttribute("dir"), "rtl");
          assert.equal(await adminPage.getByRole("heading", { name: route.heading, exact: true }).count(), 1);
          if (route.selector) assert.equal(await adminPage.locator(route.selector).count(), 1);
          assert.ok(await adminPage.evaluate(() =>
            document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2
          ), "Persian Admin page must not overflow horizontally: " + route.path + " at " + viewport.width);
          if (route.path === "/admin/projects/new") {
            assert.equal(await adminPage.locator("#project-slug").getAttribute("dir"), "auto");
          }
          if (route.path === "/admin/calls/new" && await adminPage.locator("#call-entry-min").count()) {
            assert.equal(await adminPage.locator("#call-entry-min").evaluate(el => getComputedStyle(el).direction), "ltr");
            assert.equal(await adminPage.locator("#call-targets").evaluate(el => getComputedStyle(el).direction), "ltr");
          }
          if (route.path === "/admin/articles/new" && await adminPage.locator("#article-title").count()) {
            assert.equal(await adminPage.getByRole("group", { name: "محتوای مقاله", exact: true }).count(), 1);
            assert.equal(await adminPage.getByRole("button", { name: "+ پیوند", exact: true }).count(), 1);
            assert.equal(await adminPage.getByRole("combobox", { name: "نوع بلوک 1", exact: true }).count(), 1);
          }
          await adminPage.screenshot({ path: resolve(outputDirectory, "admin-fa-" + route.screenshot + "-" + viewport.width + ".png"), fullPage: true, animations: "disabled" });
        }
      }
      await adminPage.setViewportSize({ width: 1440, height: 1000 });
      const englishToggle = adminPage.getByRole("button", { name: "تغییر زبان پنل به انگلیسی" });
      assert.equal(await englishToggle.isVisible(), true, "Persian Admin header must expose an English switch");
      await englishToggle.click();
      await adminPage.waitForFunction(() =>
        document.documentElement.lang === "en" && document.documentElement.dir === "ltr",
      );
      assert.ok(await adminPage.evaluate(() => document.cookie.includes("memeland_admin_locale=en")),
        "Admin language choice must be reversible");
      const englishAdminResponse = await adminPage.goto(localOrigin + "/admin", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(englishAdminResponse?.ok(), "OWNER must retain access after switching back to English");
      assert.equal(new URL(adminPage.url()).pathname, "/admin",
        "English Admin navigation must retain the authenticated owner session");
      await assertNonceCsp(adminPage, englishAdminResponse, "English Admin locale restoration", seenAdminCspNonces);
      assert.equal(await adminPage.locator("html").getAttribute("lang"), "en");
      assert.equal(await adminPage.locator("html").getAttribute("dir"), "ltr");
      const englishDashboardLink = adminPage.locator(".admin-nav-link").filter({ hasText: "Dashboard" }).first();
      assert.equal((await englishDashboardLink.textContent())?.trim(), "Dashboard",
        "Admin navigation must restore English dictionary labels");
      await adminPage.evaluate(() => document.fonts.ready);
      assertNoCspViolations(adminCspViolations, "Admin dashboard initial load");
      await adminPage.screenshot({
        path: resolve(outputDirectory, "desktop-admin.png"),
        fullPage: true,
        animations: "disabled",
      });
    } else {
      console.warn("Admin screenshot skipped because the browser session was not accepted.");
    }


    // Inspect the authenticated Call workbench with the published CI fixture.
    // These are owner-only screens; the public screenshots above use an anonymous context.
    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await adminPage.setViewportSize({ width: viewport.width, height: viewport.height });
      const targets = [
        {
          name: "admin-calls",
          path: "/admin/calls",
          title: /Calls & Setups/,
        },
        {
          name: "admin-call-new",
          path: "/admin/calls/new?opportunityId=" + encodeURIComponent(projectId),
          title: /Create a call \/ setup/,
        },
        {
          name: "admin-opportunities",
          path: "/admin/projects",
          title: /Projects/,
        },
        {
          name: "admin-opportunity-new",
          path: "/admin/projects/new",
          title: /New project/,
        },
        {
          name: "admin-sources",
          path: "/admin/sources",
          title: /Sources/,
        },
        {
          name: "admin-performance",
          path: "/admin/performance",
          title: /Performance records/,
        },
        {
          name: "admin-performance-evidence",
          path: "/admin/performance/" + encodeURIComponent(performanceRecordId),
          title: /CI PRIVATE DETAIL OWNER/,
        },
        {
          name: "admin-audit",
          path: "/admin/audit",
          title: /Audit log/,
        },
        {
          name: "admin-sources-page-two",
          path: "/admin/sources?page=2",
          title: /Sources/,
        },
        {
          name: "admin-call-detail",
          path: "/admin/calls/" + callId,
          title: /CI Browser QA · Published Call Detail/,
        },
      ];

      for (const target of targets) {
        const response = await adminPage.goto(localOrigin + target.path, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        assert.ok(response?.ok(), `OWNER must be able to open ${target.name}`);
        await assertNonceCsp(adminPage, response, "OWNER Admin " + target.name + "/" + viewport.name, seenAdminCspNonces);
        const state = await adminPage.evaluate(() => ({
          lang: document.documentElement.lang,
          direction: document.documentElement.dir,
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
          title: document.querySelector("h1")?.textContent ?? "",
        }));
        assert.equal(state.lang, "en", `admin Call route must remain English: ${target.name}`);
        assert.equal(state.direction, "ltr", `admin Call route must remain LTR: ${target.name}`);
        assert.match(state.title, target.title, `wrong admin Call page title: ${target.name}`);
        const activeNavigation = viewport.width <= 850
          ? adminPage.locator('.admin-header__mobile-menu .admin-nav-link[aria-current="page"]')
          : adminPage.locator('.admin-header__desktop-links .admin-nav-link[aria-current="page"]');
        assert.equal(await activeNavigation.count(), 1, `exactly one admin navigation item must be active: ${target.name}`);
        const expectedActiveHref = target.path.startsWith("/admin/calls")
          ? "/admin/calls"
          : target.path.startsWith("/admin/performance")
            ? "/admin/performance"
            : target.path.startsWith("/admin/projects")
            ? "/admin/projects"
            : target.path.startsWith("/admin/sources")
              ? "/admin/sources"
              : target.path.startsWith("/admin/audit")
                ? "/admin/audit"
                : "/admin";
        assert.equal(await activeNavigation.getAttribute("href"), expectedActiveHref, `wrong active admin destination: ${target.name}`);
        assert.ok(
          state.documentWidth <= state.viewportWidth + 2,
          `admin Call route overflows at ${viewport.name}: ${target.name} / ${state.documentWidth}px in ${state.viewportWidth}px`,
        );

        if (viewport.name === "desktop" || viewport.name === "mobile") {
          await assertAccessiblePage(adminPage, "Dark OWNER " + viewport.name + " " + target.name);
          await assertControlStates(adminPage, "dark-" + viewport.name + "-" + target.name, outputDirectory);
        }
        if (viewport.name === "mobile" && target.name === "admin-call-detail") {
          await assertReflowAndTextSpacing(adminPage, "Dark OWNER admin Call detail");
        } else if (viewport.name === "mobile" && target.name === "admin-performance-evidence") {
          await assertReflowAndTextSpacing(adminPage, "Dark OWNER admin Performance evidence detail");
        }
        if (target.name === "admin-opportunities") {
          assert.equal(await adminPage.locator('a[href="/admin/projects/new"]').count(), 1);
        } else if (target.name === "admin-opportunity-new") {
          for (const field of [
            "#project-name",
            "#opportunity-type",
            "#opportunity-symbol",
            "#opportunity-chain",
            "#opportunity-contract",
            "#opportunity-website",
            "#opportunity-dex",
            "#opportunity-twitter",
            "#opportunity-telegram",
            "#project-slug",
            "#project-summary",
            "#project-thesis",
            "#project-risks",
            "#project-catalysts",
          ]) {
            assert.equal(await adminPage.locator(field).count(), 1, `missing Opportunity editor field ${field}`);
          }
          assert.equal(await adminPage.getByRole("button", { name: "CREATE DRAFT", exact: true }).count(), 1);
          const initialSourceOptionCount = await adminPage.locator('input[type="checkbox"]').count();
          assert.equal(initialSourceOptionCount, 8, "the compact evidence picker must initially show eight sources");
          assert.equal(await adminPage.locator('input[type="search"]').count(), 1,
            "the first source batch must expose full-library search");
          assert.equal(await adminPage.getByRole("button", { name: "SHOW ALL 50 SOURCES", exact: true }).count(), 1,
            "the first 50-source batch must be expandable");
          await adminPage.getByRole("button", { name: "SHOW ALL 50 SOURCES", exact: true }).click();
          await adminPage.waitForFunction(() => document.querySelectorAll('input[type="checkbox"]').length === 50,
            null, { timeout: 15000 });
          await adminPage.getByRole("button", { name: "SHOW FEWER", exact: true }).click();
          const secondPageSourceTitle = await adminPage.evaluate(async () => {
            const response = await fetch("/api/admin/sources?page=2&pageSize=50");
            if (!response.ok) throw new Error("The second source page could not be inspected.");
            const result = await response.json();
            return typeof result.items?.[0]?.title === "string" ? result.items[0].title : "";
          });
          assert.ok(secondPageSourceTitle, "the second evidence page must contain a source fixture");
          const sourceSearch = adminPage.locator('input[type="search"]');
          const searchResponse = adminPage.waitForResponse((response) =>
            response.url().includes("/api/admin/sources?") && response.url().includes("q="),
          );
          await sourceSearch.fill(secondPageSourceTitle);
          await adminPage.getByRole("button", { name: "SEARCH", exact: true }).click();
          assert.equal((await searchResponse).status(), 200, "full-library source search must return successfully");
          await adminPage.getByText(secondPageSourceTitle, { exact: true }).waitFor({ timeout: 15000 });
          assert.equal(await adminPage.locator('input[type="checkbox"]').count(), 1,
            "search must return the source outside the first evidence page");
          await adminPage.locator('input[type="checkbox"]').first().check();
          assert.equal(await adminPage.locator('input[type="checkbox"]:checked').count(), 1);
          await adminPage.getByRole("button", { name: "CLEAR", exact: true }).click();
          assert.equal(await adminPage.locator('input[type="checkbox"]').count(), 8,
            "clearing source search must restore the compact source list");
          assert.equal(await adminPage.locator('input[type="checkbox"]:checked').count(), 1,
            "a source selected from search must remain selected after clearing the query");
          const retainedSourceText = await adminPage.locator('input[type="checkbox"]:checked').first()
            .evaluate((element) => element.parentElement?.innerText ?? "");
          assert.ok(retainedSourceText.includes(secondPageSourceTitle),
            "the selected second-page source must remain visible in the evidence list");
          if (viewport.name === "mobile") await checkSourcePicker(adminPage);
          await adminPage.getByRole("button", { name: "SHOW ALL 51 SOURCES", exact: true }).click();
          await adminPage.waitForFunction(() => document.querySelectorAll('input[type="checkbox"]').length === 51,
            null, { timeout: 15000 });
          assert.equal(await adminPage.getByRole("button", { name: "LOAD MORE SOURCES", exact: true }).count(), 1,
            "the Opportunity evidence picker must offer another source page");
          await adminPage.getByRole("button", { name: "LOAD MORE SOURCES", exact: true }).click();
          await adminPage.waitForFunction(() => document.querySelectorAll('input[type="checkbox"]').length > 51,
            null, { timeout: 15000 });
          assert.ok(await adminPage.locator('input[type="checkbox"]').count() > 51,
            "Load More must append the remaining source references without duplicating the selected source");
        } else if (target.name === "admin-sources") {
          assert.equal(await adminPage.locator("#source-url").count(), 1);
          assert.equal(await adminPage.locator("#source-title").count(), 1);
          assert.equal(await adminPage.getByRole("heading", { name: "Registered references", exact: true }).count(), 1);
          assert.equal(await adminPage.locator('nav[aria-label="Source library pagination"] a[rel="next"]').count(), 1,
            "the first Source Library page must expose its next page");
        } else if (target.name === "admin-sources-page-two") {
          assert.equal(await adminPage.locator('nav[aria-label="Source library pagination"] a[rel="prev"]').count(), 1);
        } else if (target.name === "admin-performance") {
          assert.equal(await adminPage.locator('form[action="/admin/performance"]').count(), 1);
          assert.doesNotMatch(await adminPage.locator("body").innerText(), /gross return|net return|ROI|P&L/i,
            "the private inventory must not display unapproved financial results");
          const adminViewport = adminPage.viewportSize();
          if (adminViewport && adminViewport.width <= 500) {
            const headerRows = await adminPage.evaluate(() => {
              const brandRow = document.querySelector(".admin-header__brand-row")?.getBoundingClientRect();
              const account = document.querySelector(".admin-header__account")?.getBoundingClientRect();
              return brandRow && account ? { brandBottom: brandRow.bottom, accountTop: account.top } : null;
            });
            assert.ok(headerRows, "the narrow Admin header rows must be measurable");
            assert.ok(headerRows.accountTop >= headerRows.brandBottom - 1,
              "Admin account controls must wrap below the brand and menu row at narrow widths");
          }
        } else if (target.name === "admin-performance-evidence") {
          const detailText = await adminPage.locator("body").innerText();
          for (const expected of [
            "CI PRIVATE DETAIL OWNER",
            "CI Performance Evidence Source",
            "CI Evidence Publisher",
            "CI_OWNER_OBSERVATION_REFERENCE",
            "IMMUTABLE PAYLOAD SHA-256",
            "Revision 1",
            "CI Test Owner",
            performanceObservationHash,
          ]) {
            assert.ok(detailText.includes(expected), "Performance evidence detail must show " + expected);
          }
          const robotsContent = await adminPage.locator('meta[name="robots"]').getAttribute("content") ?? "";
          assert.match(robotsContent, /noindex/i, "Performance evidence detail must be noindex");
          assert.match(robotsContent, /nofollow/i, "Performance evidence detail must be nofollow");
          assert.match(robotsContent, /noarchive/i, "Performance evidence detail must be noarchive");
          const sourceLink = adminPage.locator('a[href^="https://evidence.example.org/ci-performance/"]');
          assert.equal(await sourceLink.count(), 1, "the registered evidence source must be linked exactly once");
          assert.equal(await sourceLink.getAttribute("target"), "_blank");
          assert.match(await sourceLink.getAttribute("rel") ?? "", /noopener/);
          assert.doesNotMatch(
            detailText,
            /CI_RAW_OBSERVATION_PAYLOAD_MUST_NOT_RENDER|CI_RAW_REVISION_SNAPSHOT_MUST_NOT_RENDER|921337\.123456|991337\.77|881337\.66|771337\.55|887766\.5544/,
            "raw observation, revision snapshot and financial result canaries must never enter rendered HTML",
          );
        } else if (target.name === "admin-audit") {
          assert.equal(await adminPage.locator('form[action="/admin/audit"]').count(), 1);
          assert.equal(await adminPage.locator('input[name="q"]').count(), 1);
          assert.equal(await adminPage.locator('select[name="action"]').count(), 1);
          assert.equal(await adminPage.locator('select[name="actorId"]').count(), 1);
          assert.equal(await adminPage.locator('select[name="targetType"]').count(), 1);
          assert.equal(await adminPage.getByRole("heading", { name: "Activity history", exact: true }).count(), 1);
          assert.ok(await adminPage.locator("article.panel").count() > 0, "the owner Audit Log must show recorded events");
          await adminPage.locator('input[name="q"]').fill(adminName);
          await adminPage.getByRole("button", { name: "Apply filters", exact: true }).click();
          await adminPage.waitForURL((url) => url.searchParams.get("q") === adminName, { timeout: 15000 });
          assert.ok(await adminPage.locator("article.panel").count() > 0, "search by administrator name must return matching audit events");
          const visibleAuditText = (await adminPage.locator("article.panel").allInnerTexts()).join("\\n");
          assert.doesNotMatch(visibleAuditText, new RegExp(adminEmail, "i"), "Audit Log must not expose administrator email addresses");
          assert.doesNotMatch(visibleAuditText, /ipHash/i, "Audit Log must not expose IP hashes");
        } else if (target.name === "admin-calls") {
          assert.equal(await adminPage.locator(`a[href="/admin/calls/new"]`).count(), 1);
          assert.equal(await adminPage.getByText("CI Browser QA · Published Call Detail", { exact: true }).count(), 1);
        } else if (target.name === "admin-call-new") {
          for (const field of [
            "#call-opportunity",
            "#call-setup-number",
            "#call-title",
            "#call-slug",
            "#call-thesis",
            "#call-quote-symbol",
            "#call-entry-min",
            "#call-entry-max",
            "#call-targets",
            "#call-invalidation-rule",
          ]) {
            assert.equal(await adminPage.locator(field).count(), 1, `missing Call editor field ${field}`);
          }
          assert.equal(await adminPage.locator("#call-opportunity").inputValue(), projectId);
          assert.equal(await adminPage.getByRole("button", { name: "CREATE CALL DRAFT" }).count(), 1);
        } else {
          assert.equal(await adminPage.getByText("ISSUED PRICE PLAN", { exact: true }).count(), 1);
          assert.equal(await adminPage.getByText("Append-only live activity", { exact: true }).count(), 1);
          assert.equal(await adminPage.getByText("APPEND LIVE UPDATE", { exact: true }).count(), 1);
          assert.equal(await adminPage.getByRole("button", { name: "ARCHIVE CALL" }).count(), 1);
          assert.equal(await adminPage.getByText("1 revision", { exact: true }).count(), 1);
          assert.equal(await adminPage.locator(".admin-call-detail time").count(), 4);
          const adminCallText = await adminPage.locator(".admin-call-detail").innerText();
          assert.ok(adminCallText.includes("UTC"), "admin lifecycle and activity timestamps must disclose UTC");
          assert.equal(await adminPage.getByText("CI browser smoke commentary verifies the append-only Call activity timeline.", { exact: true }).count(), 1);
        }

        if (target.name === "admin-opportunity-new") {
          // The interaction checks above intentionally expand and search the evidence list.
          // Reload before capture so the reference screenshot shows the normal compact form.
          const resetResponse = await adminPage.goto(localOrigin + target.path, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
          });
          assert.ok(resetResponse?.ok(), "Opportunity form must reload before its default-state screenshot");
          assert.equal(await adminPage.locator('input[type="checkbox"]').count(), 8,
            "Opportunity screenshot must show the compact default evidence list");
          const sourceSearch = adminPage.locator('input[type="search"]');
          assert.equal(await sourceSearch.getAttribute("placeholder"), "Title or publisher",
            "Opportunity screenshot must show the concise mobile-friendly source search label");
          if (viewport.width <= 500) {
            const searchBounds = await sourceSearch.boundingBox();
            assert.ok(searchBounds && searchBounds.width >= 190,
              "the mobile source search field must be wide enough to show its complete placeholder");
          }
        }
        await adminPage.evaluate(() => document.fonts.ready);
        assertNoCspViolations(adminCspViolations, "OWNER Admin " + target.name + "/" + viewport.name);
        await adminPage.screenshot({
          path: resolve(outputDirectory, `${viewport.name}-${target.name}.png`),
          fullPage: true,
          animations: "disabled",
        });
      }
    }

    await assertArticleValidation(adminContext, localOrigin, outputDirectory);
    await assertCallValidation(adminContext, localOrigin, projectId, outputDirectory);

    // Exercise field-level Zod feedback through the authenticated Opportunity author form.
    await adminPage.setViewportSize({ width: 1440, height: 1000 });
    const opportunityFormResponse = await adminPage.goto(localOrigin + "/admin/projects/new", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    assert.ok(opportunityFormResponse?.ok(), "OWNER must be able to open the Opportunity author form");
    const validationSlug = "browser-validation-" + randomBytes(4).toString("hex");
    await adminPage.locator("#project-name").fill("Browser validation Opportunity");
    await adminPage.locator("#opportunity-type").selectOption("TOKEN");
    await adminPage.locator("#opportunity-symbol").fill("MEME");
    await adminPage.locator("#opportunity-chain").fill("eip155:1");
    await adminPage.locator("#opportunity-contract").fill("0xAbCd1234");
    await adminPage.locator("#opportunity-website").fill("https://user:secret@example.com");
    await adminPage.locator("#project-slug").fill(validationSlug);
    await adminPage.locator("#project-name").fill("Revised browser validation Opportunity");
    assert.equal(await adminPage.locator("#project-slug").inputValue(), validationSlug);
    await adminPage.locator("#project-summary").fill("A browser-only validation fixture used to verify accessible field-level feedback in the Opportunity author form.");
    await adminPage.locator("#project-thesis").fill("This browser-only thesis is intentionally long enough to satisfy the existing Opportunity contract while keeping the request unpersisted when its official website URL fails validation.");
    await adminPage.locator("#project-risks").fill("The official website URL contains embedded credentials and must be rejected before the draft can be saved.");
    await adminPage.getByRole("button", { name: "CREATE DRAFT", exact: true }).click();
    const websiteError = adminPage.locator("#project-field-error-opportunity-website-url");
    await websiteError.waitFor({ state: "visible", timeout: 15000 });
    assert.match(await websiteError.innerText(), /without embedded credentials/i);
    assert.equal(await adminPage.locator("#opportunity-website").getAttribute("aria-invalid"), "true");
    await adminPage.locator("#opportunity-website:focus").waitFor({ timeout: 5000 });
    const websiteErrorId = await adminPage.locator("#opportunity-website").getAttribute("aria-describedby");
    assert.equal(websiteErrorId, "project-field-error-opportunity-website-url");
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: resolve(outputDirectory, "desktop-admin-opportunity-validation.png"),
      fullPage: true,
      animations: "disabled",
    });
    await adminPage.locator("#opportunity-website").fill("https://official.example");
    await adminPage.waitForFunction(() => {
      const field = document.querySelector("#opportunity-website");
      return field instanceof HTMLInputElement && field.getAttribute("aria-invalid") === null;
    });
    assert.equal(await adminPage.locator("#project-field-error-opportunity-website-url").count(), 0);
    assert.equal(await adminPage.locator("form [role='alert']").count(), 0,
      "correcting an Opportunity field must also clear the stale form-level validation alert");
    await adminPage.setViewportSize({ width: 390, height: 844 });
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: resolve(outputDirectory, "mobile-admin-opportunity-validation-recovered.png"),
      fullPage: true,
      animations: "disabled",
    });

    await checkDraftRecovery(adminPage);

    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await adminPage.setViewportSize({ width: viewport.width, height: viewport.height });
      const membersResponse = await adminPage.goto(localOrigin + "/admin/members", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(membersResponse?.ok(), "OWNER must be able to open member management");
      const adminState = await adminPage.evaluate(() => ({
        lang: document.documentElement.lang,
        direction: document.documentElement.dir,
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
        title: document.querySelector("h1")?.textContent ?? "",
      }));
      assert.equal(adminState.lang, "en", "admin screens must remain English");
      assert.equal(adminState.direction, "ltr", "admin screens must remain LTR");
      assert.match(adminState.title, /Members & Alpha Plus/);
      const memberDirectoryFilters = adminPage.locator('form[aria-label="Member directory filters"]');
      assert.equal(await memberDirectoryFilters.count(), 1, "OWNER member directory must expose one filter form");
      assert.equal(await memberDirectoryFilters.locator('input[name="q"]').count(), 1, "member search must be available");
      assert.equal(await memberDirectoryFilters.locator('select[name="status"]').count(), 1, "account status filter must be available");
      assert.equal(await memberDirectoryFilters.locator('select[name="alphaPlus"]').count(), 1, "Alpha Plus filter must be available");
      assert.ok(
        adminState.documentWidth <= adminState.viewportWidth + 2,
        `admin member page overflows at ${viewport.name}: ${adminState.documentWidth}px in ${adminState.viewportWidth}px`,
      );
      if (viewport.width <= 850) {
        const mobileMenu = adminPage.locator(".admin-header__mobile-menu");
        assert.equal(await adminPage.locator(".admin-header__desktop-links").isVisible(), false,
          "desktop admin links must be replaced with a compact mobile menu");
        assert.equal(await mobileMenu.isVisible(), true, "the responsive admin menu must be visible on tablet and mobile");
        await adminPage.keyboard.press("Tab");
        assert.equal(
          await adminPage.evaluate(() => document.activeElement?.textContent?.trim() === "MemeLand"),
          true,
          "the MEMELAND admin home link must be the first keyboard stop",
        );
        await adminPage.keyboard.press("Tab");
        const menuFocus = await adminPage.evaluate(() => {
          const active = document.activeElement;
          const style = active instanceof HTMLElement ? getComputedStyle(active) : null;
          return {
            isMenuSummary: active?.matches(".admin-header__mobile-menu > summary") ?? false,
            outlineStyle: style?.outlineStyle ?? "",
            outlineWidth: style?.outlineWidth ?? "",
          };
        });
        assert.equal(menuFocus.isMenuSummary, true, "the mobile admin menu must be keyboard reachable");
        assert.equal(menuFocus.outlineStyle, "solid", "the mobile admin menu must have a visible keyboard focus outline");
        assert.equal(menuFocus.outlineWidth, "2px", "the admin menu focus outline must remain visible");
        await adminPage.keyboard.press("Enter");
        assert.equal(await mobileMenu.evaluate((details) => details.open), true, "Enter must open the admin menu");
        const requiredAdminLinks = [
          { href: "/admin", label: "Dashboard" },
          { href: "/admin/articles", label: "Articles" },
          { href: "/admin/projects", label: "Projects" },
          { href: "/admin/calls", label: "Calls" },
          { href: "/admin/sources", label: "Sources" },
          { href: "/admin/performance", label: "Performance ledger" },
          { href: "/admin/audit", label: "Audit log" },
          { href: "/admin/articles/categories", label: "Categories" },
          { href: "/admin/members", label: "Members / VIP" },
          { href: "/admin/team", label: "Admin team" },
          { href: "/", label: "Public site ↗" },
        ];
        for (const requiredLink of requiredAdminLinks) {
          const matchingLink = mobileMenu.locator(`.admin-header__mobile-panel a[href="${requiredLink.href}"]`);
          assert.equal(await matchingLink.count(), 1, `missing admin menu route ${requiredLink.href}`);
          assert.equal((await matchingLink.innerText()).trim(), requiredLink.label);
          assert.equal(await matchingLink.isVisible(), true, `admin menu link ${requiredLink.label} must be visible`);
        }
        const openMenuLayout = await adminPage.evaluate(() => ({
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
        }));
        assert.ok(openMenuLayout.documentWidth <= openMenuLayout.viewportWidth + 2,
          `open admin menu overflows at ${viewport.name}: ${openMenuLayout.documentWidth}px in ${openMenuLayout.viewportWidth}px`);
        await adminPage.evaluate(() => document.fonts.ready);
        await adminPage.screenshot({
          path: resolve(outputDirectory, `${viewport.name}-admin-menu-open.png`),
          animations: "disabled",
        });
        await adminPage.keyboard.press("Enter");
        assert.equal(await mobileMenu.evaluate((details) => details.open), false, "Enter must close the admin menu");
        await adminPage.keyboard.press("Enter");
        await adminPage.keyboard.press("Tab");
        await adminPage.keyboard.press("Escape");
        assert.equal(await mobileMenu.evaluate((details) => details.open), false);
        assert.ok(await mobileMenu.locator("summary:focus").count());
        await adminPage.keyboard.press("Enter");
        await adminPage.mouse.click(2, 2);
        assert.equal(await mobileMenu.evaluate((details) => details.open), false);
      } else {
        assert.equal(await adminPage.locator(".admin-header__desktop-links").isVisible(), true,
          "desktop admin navigation must remain visible on large screens");
        assert.equal(await adminPage.locator(".admin-header__mobile-menu").isVisible(), false,
          "the mobile admin menu must stay hidden on desktop");
      }

      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, `${viewport.name}-admin-members.png`),
        fullPage: viewport.name === "desktop",
        animations: "disabled",
      });
    }

    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await adminPage.setViewportSize({ width: viewport.width, height: viewport.height });
      const teamPageResponse = await adminPage.goto(localOrigin + "/admin/team", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      assert.ok(teamPageResponse?.ok(), "OWNER must be able to open Admin team management");
      assert.match(await adminPage.locator("h1").innerText(), /Admin team/);
      assert.equal(await adminPage.locator('form[aria-label="Admin team filters"]').count(), 1);
      assert.equal(await adminPage.locator('input[autocomplete="new-password"]').count(), 1,
        "Admin creation form must expose a temporary password field");
      assert.equal(await adminPage.locator('select').count() >= 3, true,
        "Admin team filters and role selector must be available");
      const teamLayout = await adminPage.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.ok(teamLayout.documentWidth <= teamLayout.viewportWidth + 2,
        `Admin team directory overflows at ${viewport.name}: ${teamLayout.documentWidth}px in ${teamLayout.viewportWidth}px`);
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, `${viewport.name}-admin-team.png`),
        fullPage: viewport.name === "desktop",
        animations: "disabled",
      });
    }

    await adminPage.setViewportSize({ width: 1440, height: 1000 });
    const teamSessionsResponse = await adminPage.goto(
      localOrigin + "/admin/team/" + teamAdminId + "/sessions",
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    assert.ok(teamSessionsResponse?.ok(), "OWNER must be able to inspect an administrator's active sessions");
    assert.match(await adminPage.locator("h1").innerText(), /CI Independent Reviewer/);
    await adminPage.getByText("Session tokens are never displayed in this workspace.", { exact: true }).waitFor({ state: "visible" });
    assert.equal(await adminPage.getByRole("button", { name: "REVOKE SESSION", exact: true }).count(), 1,
      "the active target session must have a revoke control");
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: resolve(outputDirectory, "desktop-admin-team-sessions.png"),
      fullPage: true,
      animations: "disabled",
    });
    await adminPage.setViewportSize({ width: 390, height: 844 });
    const sessionLayout = await adminPage.evaluate(() => ({
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    assert.ok(sessionLayout.documentWidth <= sessionLayout.viewportWidth + 2,
      "Admin session management must not overflow on mobile");
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: resolve(outputDirectory, "mobile-admin-team-sessions.png"),
      fullPage: true,
      animations: "disabled",
    });

    // Exercise the complete Update evidence workflow through the real OWNER and independent OWNER browser sessions.
    let browserUpdateTitle = "Browser UI evidence workflow " + randomBytes(5).toString("hex");
    const browserUpdateBody = "This browser-created update verifies the complete evidence-first editorial workflow from the admin interface.\n\nThe update is published only after a separate OWNER review and retains its selected source reference.";
    const updateFormResponse = await adminPage.goto(
      localOrigin + "/admin/projects/" + projectTranslationId + "/updates/new",
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    assert.ok(updateFormResponse?.ok(), "OWNER must be able to open the New Opportunity Update form");
    assert.equal(await adminPage.locator("#project-update-title").count(), 1);
    await adminPage.locator("#project-update-title").fill(browserUpdateTitle);
    assert.equal(await adminPage.locator("#project-update-body").count(), 0, "the legacy paragraph-only textarea must be removed");
    await adminPage.getByLabel("Block 1 · text 1").fill(browserUpdateBody);
    await adminPage.locator("details > summary").filter({ hasText: "Preview project update" }).click();
    const updatePreviewParagraph = adminPage.locator("details[open] .article-copy p");
    assert.equal(await updatePreviewParagraph.count(), 1,
      "the Opportunity Update live preview must render exactly one content paragraph");
    assert.equal((await updatePreviewParagraph.first().innerText()).replace(/\s+/g, " ").trim(), browserUpdateBody.replace(/\s+/g, " ").trim(),
      "the Opportunity Update live preview must preserve the authored paragraph text");
    await adminPage.locator("details > summary").filter({ hasText: "Preview project update" }).click();
    const sourceOption = adminPage.locator("label").filter({ hasText: "CI Update Source Reference" }).locator('input[type="checkbox"]');
    assert.equal(await sourceOption.count(), 1, "the seeded evidence source must be selectable in the Update form");
    await sourceOption.check();
    await adminPage.getByText("1 source selected", { exact: true }).waitFor({ state: "visible" });

    const updateTitleField = adminPage.locator("#project-update-title");
    await updateTitleField.fill("short   ");
    const invalidUpdateResponse = adminPage.waitForResponse((response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname === "/api/admin/project-updates",
    );
    await adminPage.getByRole("button", { name: "CREATE UPDATE", exact: true }).click();
    assert.equal((await invalidUpdateResponse).status(), 400,
      "the Project Update API must reject titles shorter than eight characters after trimming");
    const updateTitleError = adminPage.locator("#project-field-error-title");
    await updateTitleError.waitFor();
    assert.equal(await updateTitleField.getAttribute("aria-invalid"), "true");
    assert.equal(await updateTitleField.getAttribute("aria-describedby"), "project-field-error-title");
    assert.equal(await adminPage.locator("form [role='alert']").count(), 1,
      "the rejected Project Update must show one form-level error");
    assert.equal(await adminPage.getByLabel("Block 1 · text 1").inputValue(), browserUpdateBody,
      "a rejected Project Update must preserve rich-text content");
    assert.equal(await sourceOption.isChecked(), true,
      "a rejected Project Update must preserve selected source evidence");

    await updateTitleField.fill(browserUpdateTitle);
    assert.equal(await updateTitleField.getAttribute("aria-invalid"), null,
      "correcting the Project Update title must clear its invalid state");
    assert.equal(await updateTitleError.count(), 0);
    assert.equal(await adminPage.locator("form [role='alert']").count(), 0,
      "correcting the Project Update title must also clear the stale form-level validation alert");

    const updateEditorUrl = adminPage.url();
    const opportunityLink = adminPage.getByRole("link", { name: "← PROJECT", exact: true });
    adminPage.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.dismiss();
    });
    await opportunityLink.click();
    assert.equal(adminPage.url(), updateEditorUrl,
      "cancelling Opportunity Update navigation must keep the editor open");
    assert.equal(await updateTitleField.inputValue(), browserUpdateTitle,
      "cancelling Opportunity Update navigation must preserve the corrected title");
    assert.equal(await adminPage.getByLabel("Block 1 · text 1").inputValue(), browserUpdateBody,
      "cancelling Opportunity Update navigation must preserve rich-text content");

    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await adminPage.setViewportSize({ width: viewport.width, height: viewport.height });
      const formLayout = await adminPage.evaluate(() => ({
        lang: document.documentElement.lang,
        direction: document.documentElement.dir,
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.equal(formLayout.lang, "en", "admin Update form must remain English");
      assert.equal(formLayout.direction, "ltr", "admin Update form must remain LTR");
      assert.ok(formLayout.documentWidth <= formLayout.viewportWidth + 2,
        `Update evidence form overflows at ${viewport.name}: ${formLayout.documentWidth}px in ${formLayout.viewportWidth}px`);
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, `${viewport.name}-admin-update-evidence-form.png`),
        fullPage: viewport.name === "desktop",
        animations: "disabled",
      });
    }

    await adminPage.setViewportSize({ width: 1440, height: 1000 });
    await adminPage.getByRole("button", { name: "CREATE UPDATE", exact: true }).click();
    await adminPage.waitForURL((url) => /^\/admin\/project-updates\/[^/]+$/.test(url.pathname), { timeout: 30000 });
    browserUpdateId = new URL(adminPage.url()).pathname.split("/").at(-1);
    assert.ok(browserUpdateId, "the Update form must navigate to its saved record");
    await adminPage.getByRole("heading", { name: "Evidence attached to this update" }).waitFor({ state: "visible" });
    const privateUpdatePreviewResponse = await adminPage.goto(
      localOrigin + `/admin/project-updates/${browserUpdateId}/preview`,
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    assert.ok(privateUpdatePreviewResponse?.ok(), "authorized Admin must open the private Opportunity Update preview");
    assert.match(await adminPage.locator('meta[name="robots"]').getAttribute("content") ?? "", /noindex/i);
    assert.equal(await adminPage.getByRole("heading", { name: "Project update preview", exact: true }).count(), 1);
    assert.equal(await adminPage.locator(".updates-entry__title").innerText(), browserUpdateTitle);
    const anonymousUpdatePreview = await fetch(localOrigin + `/admin/project-updates/${browserUpdateId}/preview`, {
      headers: requestHeaders(),
      redirect: "manual",
    });
    assert.equal(anonymousUpdatePreview.status, 307, "private Opportunity Update preview must require an Admin session");
    await adminPage.goto(
      localOrigin + `/admin/project-updates/${browserUpdateId}`,
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    await adminPage.getByRole("heading", { name: "Evidence attached to this update" }).waitFor({ state: "visible" });
    const detailEvidenceLink = adminPage.locator("a").filter({ hasText: "CI Update Source Reference" }).first();
    await detailEvidenceLink.waitFor({ state: "visible" });
    assert.match(
      await detailEvidenceLink.getAttribute("href") ?? "",
      /^https:\/\/example\.com\/ci-project-update-/,
      "the saved Update detail must link to the selected source reference",
    );
    await adminPage.getByText("DRAFT", { exact: true }).waitFor({ state: "visible" });

    // Exercise the same validation-recovery and unsaved-navigation behavior on the existing Draft edit route.
    await adminPage.getByRole("link", { name: "EDIT DRAFT", exact: true }).click();
    const editUpdateTitleField = adminPage.locator("#project-update-title");
    await editUpdateTitleField.fill("short   ");
    const invalidEditUpdateResponse = adminPage.waitForResponse((response) =>
      response.request().method() === "PATCH" &&
      new URL(response.url()).pathname === `/api/admin/project-updates/${browserUpdateId}`,
    );
    await adminPage.getByRole("button", { name: "SAVE DRAFT", exact: true }).click();
    assert.equal((await invalidEditUpdateResponse).status(), 400,
      "the Project Update edit API must reject titles shorter than eight characters after trimming");
    const editUpdateTitleError = adminPage.locator("#project-field-error-title");
    await editUpdateTitleError.waitFor();
    assert.equal(await editUpdateTitleField.getAttribute("aria-invalid"), "true");
    assert.equal(await editUpdateTitleField.getAttribute("aria-describedby"), "project-field-error-title");
    assert.equal(await adminPage.locator("form [role='alert']").count(), 1);
    assert.equal(await adminPage.getByLabel("Block 1 · text 1").inputValue(), browserUpdateBody,
      "a rejected Project Update edit must preserve rich-text content");
    assert.equal(await sourceOption.isChecked(), true,
      "a rejected Project Update edit must preserve selected source evidence");

    await editUpdateTitleField.fill(browserUpdateTitle);
    assert.equal(await editUpdateTitleField.getAttribute("aria-invalid"), null);
    assert.equal(await editUpdateTitleError.count(), 0);
    assert.equal(await adminPage.locator("form [role='alert']").count(), 0,
      "correcting an edited Project Update title must clear the stale form-level alert");

    const editUpdateUrl = adminPage.url();
    const updateDetailLink = adminPage.getByRole("link", { name: "← PROJECT UPDATE", exact: true });
    adminPage.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.dismiss();
    });
    await updateDetailLink.click();
    assert.equal(adminPage.url(), editUpdateUrl,
      "cancelling Project Update edit navigation must keep the editor open");
    assert.equal(await editUpdateTitleField.inputValue(), browserUpdateTitle,
      "cancelling Project Update edit navigation must preserve the corrected title");
    assert.equal(await adminPage.getByLabel("Block 1 · text 1").inputValue(), browserUpdateBody);

    adminPage.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.accept();
    });
    await updateDetailLink.click();
    await adminPage.waitForURL((url) => url.pathname === `/admin/project-updates/${browserUpdateId}`);

    const revisedUpdateTitle = browserUpdateTitle + " · revised snapshot";
    const updatePatchResponse = await fetch(`${localOrigin}/api/admin/project-updates/${browserUpdateId}`, {
      method: "PATCH",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ title: revisedUpdateTitle }),
    });
    assert.equal(updatePatchResponse.status, 200, "editing a draft Update must append a new revision");
    const updatedProjectUpdate = await updatePatchResponse.json();
    assert.equal(updatedProjectUpdate.revisions.length, 2);

    const updateRevisionCompareResponse = await adminPage.goto(
      localOrigin + `/admin/project-updates/${browserUpdateId}/revisions/1`,
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    assert.ok(updateRevisionCompareResponse?.ok(), "OWNER must be able to compare an earlier Opportunity Update revision");
    assert.equal(await adminPage.getByRole("heading", { name: "Revision comparison", exact: true }).count(), 1);
    assert.equal(await adminPage.getByRole("heading", { name: browserUpdateTitle, exact: true }).count(), 1);
    assert.equal(await adminPage.getByRole("heading", { name: revisedUpdateTitle, exact: true }).count(), 1);
    if (process.env.CAPTURE_UI_SCREENSHOTS === "1") {
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, "desktop-admin-update-revision-comparison.png"),
        fullPage: true,
        animations: "disabled",
      });
    }
    adminPage.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.accept();
    });
    await adminPage.getByRole("button", { name: "RESTORE REVISION 1", exact: true }).click();
    await adminPage.waitForURL((url) => url.pathname === `/admin/project-updates/${browserUpdateId}`, { timeout: 30000 });

    const restoredUpdateResponse = await fetch(`${localOrigin}/api/admin/project-updates/${browserUpdateId}`, {
      headers: requestHeaders({ Cookie: cookieHeader }),
    });
    assert.equal(restoredUpdateResponse.status, 200);
    const restoredProjectUpdate = await restoredUpdateResponse.json();
    assert.equal(restoredProjectUpdate.title, browserUpdateTitle, "restoring Update revision 1 must restore the original title");
    assert.equal(restoredProjectUpdate.revisions.length, 3, "Update restore must append rather than overwrite a revision");
    assert.equal(restoredProjectUpdate.revisions[0].revisionNumber, 3);
    assert.equal(restoredProjectUpdate.revisions[1].revisionNumber, 2);
    assert.equal(restoredProjectUpdate.revisions[2].revisionNumber, 1);
    assert.equal(restoredProjectUpdate.sources.length, 1, "restore must preserve the evidence attached to the historical snapshot");

    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000 },
      { name: "tablet", width: 820, height: 1180 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await adminPage.setViewportSize({ width: viewport.width, height: viewport.height });
      const detailLayout = await adminPage.evaluate(() => ({
        viewportWidth: document.documentElement.clientWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));
      assert.ok(detailLayout.documentWidth <= detailLayout.viewportWidth + 2,
        `Update detail overflows at ${viewport.name}: ${detailLayout.documentWidth}px in ${detailLayout.viewportWidth}px`);
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, `${viewport.name}-admin-update-evidence-detail.png`),
        fullPage: viewport.name === "desktop",
        animations: "disabled",
      });
    }

    await adminPage.setViewportSize({ width: 1440, height: 1000 });
    await adminPage.getByRole("button", { name: "SUBMIT FOR REVIEW", exact: true }).click();
    await adminPage.getByText("IN REVIEW", { exact: true }).waitFor({ state: "visible" });

    const reviewerContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: {
        Cookie: reviewerCookieHeader,
        "X-Forwarded-Host": host,
        "X-Forwarded-Proto": "https",
      },
    });
    try {
      const reviewerPage = await reviewerContext.newPage();
      const reviewerResponse = await reviewerPage.goto(localOrigin + "/admin/project-updates/" + browserUpdateId, {
        waitUntil: "domcontentloaded", timeout: 60000,
      });
      assert.ok(reviewerResponse?.ok(), "independent OWNER must be able to open the submitted Update");
      assert.equal(await reviewerPage.getByRole("button", { name: "APPROVE", exact: true }).count(), 1);
      assert.equal(await reviewerPage.locator("#project-review-reason").count(), 1);
      assert.equal(await reviewerPage.getByRole("link", { name: "EDIT DRAFT", exact: true }).count(), 0,
        "an Update in review must not expose draft editing");
      await reviewerPage.evaluate(() => document.fonts.ready);
      await reviewerPage.screenshot({
        path: resolve(outputDirectory, "desktop-admin-update-reviewer-in-review.png"),
        fullPage: true,
        animations: "disabled",
      });

      const reviewReason = "Add a clearer source methodology note and explain the evidence scope.";
      await reviewerPage.locator("#project-review-reason").fill(reviewReason);
      await reviewerPage.getByRole("button", { name: "RETURN TO AUTHOR", exact: true }).click();
      await reviewerPage.getByText("DRAFT", { exact: true }).waitFor({ state: "visible" });
      await reviewerPage.getByRole("heading", { name: "Changes requested", exact: true }).waitFor({ state: "visible" });
      assert.equal(await reviewerPage.getByText(reviewReason, { exact: true }).count(), 1,
        "the reviewer reason must remain visible after returning the Update to Draft");

      await adminPage.reload({ waitUntil: "domcontentloaded" });
      await adminPage.getByRole("heading", { name: "Changes requested", exact: true }).waitFor({ state: "visible" });
      assert.equal(await adminPage.getByText(reviewReason, { exact: true }).count(), 1,
        "the author must see the latest reviewer feedback on the Draft detail page");
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, "desktop-admin-update-author-feedback.png"),
        fullPage: true,
        animations: "disabled",
      });
      await adminPage.setViewportSize({ width: 390, height: 844 });
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, "mobile-admin-update-author-feedback.png"),
        fullPage: true,
        animations: "disabled",
      });
      await adminPage.setViewportSize({ width: 1440, height: 1000 });
      await adminPage.getByRole("link", { name: "EDIT DRAFT", exact: true }).click();
      browserUpdateTitle = browserUpdateTitle + " · Revised";
      await adminPage.locator("#project-update-title").fill(browserUpdateTitle);
      await adminPage.getByRole("button", { name: "SAVE DRAFT", exact: true }).click();
      await adminPage.getByText("DRAFT", { exact: true }).waitFor({ state: "visible" });
      await adminPage.getByText(reviewReason, { exact: true }).waitFor({ state: "visible" });
      await adminPage.getByRole("button", { name: "SUBMIT FOR REVIEW", exact: true }).click();
      await adminPage.getByText("IN REVIEW", { exact: true }).waitFor({ state: "visible" });
      await reviewerPage.reload({ waitUntil: "domcontentloaded" });
      await reviewerPage.getByText("IN REVIEW", { exact: true }).waitFor({ state: "visible" });
      await reviewerPage.getByRole("button", { name: "APPROVE", exact: true }).click();
      await reviewerPage.getByText("APPROVED", { exact: true }).waitFor({ state: "visible" });
    } finally {
      await reviewerContext.close();
    }

    await adminPage.reload({ waitUntil: "domcontentloaded" });
    await adminPage.getByText("APPROVED", { exact: true }).waitFor({ state: "visible" });
    await adminPage.getByRole("button", { name: "PUBLISH UPDATE", exact: true }).click();
    await adminPage.getByText("PUBLISHED", { exact: true }).waitFor({ state: "visible" });
    assert.equal(await adminPage.getByRole("heading", { name: "Changes requested", exact: true }).count(), 0,
      "review feedback must no longer appear after the Update is published");

    const publishedUpdateContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
    });
    try {
      const publicUpdatePage = await publishedUpdateContext.newPage();
      const publicUpdateResponse = await publicUpdatePage.goto(localOrigin + "/projects/" + projectSlug, {
        waitUntil: "domcontentloaded", timeout: 60000,
      });
      assert.ok(publicUpdateResponse?.ok(), "the published Opportunity page must remain public");
      await publicUpdatePage.getByText(browserUpdateTitle, { exact: true }).waitFor({ state: "visible" });
      const publicUpdateSection = publicUpdatePage.locator("section[id^='project-updates-']")
        .filter({ hasText: browserUpdateTitle });
      assert.equal(await publicUpdateSection.count(), 1, "the published Update must have one public history section");
      const publicUpdateBodyText = await publicUpdateSection.locator(".article-copy").innerText();
      assert.ok(
        publicUpdateBodyText.includes("This browser-created update verifies the complete evidence-first editorial workflow from the admin interface."),
        "the published Update must preserve the authored paragraph in its public rendering",
      );
      const publicSourceDetails = publicUpdateSection.locator("details.project-update__sources");
      assert.equal(await publicSourceDetails.count(), 1, "the Update must expose its collapsed evidence panel");
      await publicSourceDetails.locator("summary").click();
      assert.equal(await publicSourceDetails.evaluate((details) => details.open), true, "the evidence panel must open on user interaction");
      const publicEvidenceLink = publicSourceDetails.locator("a:visible").filter({ hasText: "CI Update Source Reference" }).first();
      await publicEvidenceLink.waitFor({ state: "visible" });
      assert.match(
        await publicEvidenceLink.getAttribute("href") ?? "",
        /^https:\/\/example\.com\/ci-project-update-/,
        "the public Opportunity must expose the same published source reference",
      );
      for (const viewport of [
        { name: "desktop", width: 1440, height: 1000 },
        { name: "tablet", width: 820, height: 1180 },
        { name: "mobile", width: 390, height: 844 },
      ]) {
        await publicUpdatePage.setViewportSize({ width: viewport.width, height: viewport.height });
        const publicLayout = await publicUpdatePage.evaluate(() => ({
          viewportWidth: document.documentElement.clientWidth,
          documentWidth: document.documentElement.scrollWidth,
        }));
        assert.ok(publicLayout.documentWidth <= publicLayout.viewportWidth + 2,
          `published Update overflows at ${viewport.name}: ${publicLayout.documentWidth}px in ${publicLayout.viewportWidth}px`);
        await publicUpdatePage.evaluate(() => document.fonts.ready);
        await publicUpdatePage.screenshot({
          path: resolve(outputDirectory, `${viewport.name}-opportunity-with-browser-update.png`),
          fullPage: viewport.name === "desktop",
          animations: "disabled",
        });
      }
    } finally {
      await publishedUpdateContext.close();
    }
    // Verify the OWNER workspace in Light theme without weakening the active session.
    const lightAdminContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: {
        Cookie: `${cookieHeader}; memeland_theme=light`,
        "X-Forwarded-Host": host,
        "X-Forwarded-Proto": "https",
      },
    });
    try {
      const lightAdminPage = await lightAdminContext.newPage();
      const lightAdminTargets = [
        { name: "dashboard", path: "/admin" },
        { name: "research", path: "/admin/articles" },
        { name: "article-editor", path: "/admin/articles/new" },
        { name: "categories", path: "/admin/articles/categories" },
        { name: "opportunities", path: "/admin/projects" },
        { name: "opportunity-editor", path: "/admin/projects/new" },
        { name: "calls", path: "/admin/calls" },
        { name: "call-editor", path: "/admin/calls/new?opportunityId=" + encodeURIComponent(projectId) },
        { name: "sources", path: "/admin/sources" },
        { name: "performance", path: "/admin/performance" },
        { name: "sources-page-two", path: "/admin/sources?page=2" },
        { name: "audit", path: "/admin/audit" },
        { name: "members", path: "/admin/members" },
        { name: "team", path: "/admin/team" },
        { name: "team-sessions", path: `/admin/team/${teamAdminId}/sessions` },
        { name: "call-detail", path: "/admin/calls/" + callId },
      ];
      for (const viewport of [
        { name: "desktop", width: 1440, height: 1000, capture: true },
        { name: "mobile", width: 390, height: 844, capture: true },
      ]) {
        await lightAdminPage.setViewportSize({ width: viewport.width, height: viewport.height });
        for (const target of lightAdminTargets) {
          const response = await lightAdminPage.goto(localOrigin + target.path, {
            waitUntil: "domcontentloaded",
            timeout: 60000,
          });
          assert.ok(response?.ok(), `OWNER Light theme must open ${target.path}`);
          const routeState = await lightAdminPage.evaluate(() => ({
            theme: document.documentElement.dataset.theme,
            lang: document.documentElement.lang,
            direction: document.documentElement.dir,
            viewportWidth: document.documentElement.clientWidth,
            documentWidth: document.documentElement.scrollWidth,
            mainLandmarks: document.querySelectorAll("main").length,
            headings: document.querySelectorAll("h1").length,
          }));
          assert.equal(routeState.theme, "light", `Admin Light theme must persist on ${target.path}`);
          assert.equal(routeState.lang, "en", `Admin locale must remain English on ${target.path}`);
          assert.equal(routeState.direction, "ltr", `Admin layout must remain LTR on ${target.path}`);
          assert.ok(routeState.mainLandmarks >= 1, `Admin page is missing its main landmark: ${target.path}`);
          assert.ok(routeState.headings >= 1, `Admin page is missing its page heading: ${target.path}`);
          assert.ok(
            routeState.documentWidth <= routeState.viewportWidth + 2,
            `Admin Light theme horizontal overflow at ${target.path} / ${viewport.name}: ${routeState.documentWidth}px in ${routeState.viewportWidth}px`,
          );
          await assertAccessiblePage(lightAdminPage, "Light OWNER " + viewport.name + " " + target.name);
          await assertControlStates(lightAdminPage, "light-" + viewport.name + "-" + target.name, outputDirectory);
          if (viewport.name === "mobile" && target.name === "call-detail") {
            await assertReflowAndTextSpacing(lightAdminPage, "Light OWNER admin Call detail");
          }
          if (viewport.capture) {
            await lightAdminPage.evaluate(() => document.fonts.ready);
            await lightAdminPage.screenshot({
              path: resolve(outputDirectory, `light-${viewport.name}-admin-${target.name}.png`),
              fullPage: viewport.name === "desktop",
              animations: "disabled",
            });
          }
        }
      }

      await lightAdminPage.setViewportSize({ width: 1440, height: 1000 });
      await lightAdminPage.goto(localOrigin + "/admin", {
        waitUntil: "domcontentloaded",
        timeout: 60000,
      });
      const adminThemeToggle = lightAdminPage.locator(".admin-header__account .theme-toggle");
      assert.equal(await adminThemeToggle.count(), 1, "OWNER navigation must expose one theme control");
      assert.equal(await adminThemeToggle.getAttribute("aria-label"), "Dark theme");
      assert.equal(await adminThemeToggle.getAttribute("aria-pressed"), "true");
      // Establish keyboard modality before checking the programmatically focused control.
      await lightAdminPage.keyboard.press("Tab");
      await adminThemeToggle.focus();
      const adminToggleFocus = await adminThemeToggle.evaluate((element) => {
        const style = getComputedStyle(element);
        return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
      });
      assert.equal(adminToggleFocus.outlineStyle, "solid", "Admin theme control must show keyboard focus");
      assert.equal(adminToggleFocus.outlineWidth, "2px", "Admin theme focus indicator must remain visible");
      await lightAdminPage.keyboard.press("Enter");
      await lightAdminPage.waitForFunction(() => document.documentElement.dataset.theme === "dark");
      assert.equal(await adminThemeToggle.getAttribute("aria-pressed"), "false");
      assert.equal(await adminThemeToggle.getAttribute("aria-label"), "Light theme");
      await lightAdminPage.keyboard.press("Enter");
      await lightAdminPage.waitForFunction(() => document.documentElement.dataset.theme === "light");
      assert.equal(await adminThemeToggle.getAttribute("aria-pressed"), "true");
      assert.equal(await adminThemeToggle.getAttribute("aria-label"), "Dark theme");
    } finally {
      await lightAdminContext.close();
    }

    await adminContext.close();

    const performanceRoutes = [
      { name: "home-fa", path: "/" },
      { name: "home-en", path: "/en" },
      { name: "research-fa", path: "/research" },
      { name: "research-en", path: "/en/research" },
      { name: "article-detail-en", path: "/en/research/" + articleSlug },
      { name: "opportunities-fa", path: "/projects" },
      { name: "opportunity-detail-fa", path: "/projects/" + projectSlug },
      { name: "opportunity-detail-en", path: "/en/projects/" + projectSlug },
      { name: "market-fa", path: "/market?channel=PUBLIC" },
      { name: "market-en", path: "/en/market?channel=PUBLIC" },
      { name: "call-detail-en", path: "/en/calls/" + callSlug },
      { name: "updates-fa", path: "/updates" },
    ];
    await captureBrowserPerformanceBaseline({
      browser,
      origin: localOrigin,
      outputPath: resolve("artifacts/performance/browser-lab.json"),
      profiles: [
        {
          name: "desktop-unthrottled",
          viewport: { width: 1440, height: 900 },
          postLoadQuietWindowMs: 2500,
          routes: performanceRoutes,
        },
        {
          name: "mobile-4g-cpu4",
          viewport: { width: 390, height: 844 },
          isMobile: true,
          throttling: {
            latencyMs: 150,
            downloadBytesPerSecond: 200_000,
            uploadBytesPerSecond: 93_750,
            cpuSlowdownRate: 4,
          },
          postLoadQuietWindowMs: 2500,
          routes: performanceRoutes.filter((route) =>
            ["home-fa", "home-en", "research-fa", "opportunity-detail-fa", "market-fa", "call-detail-en", "updates-fa"].includes(route.name),
          ),
        },
      ],
    });
  } finally {
    await browser.close();
  }
}


function openDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl?.startsWith("file:"), "CI test requires a SQLite file DATABASE_URL");
  const databasePath = resolve(databaseUrl.slice("file:".length));
  return new Database(databasePath, { timeout: 5000 });
}

runAdminProvisioning(adminEmail, adminName, "OWNER", adminPassword);

const memberOtpCaptureFile = resolve("artifacts/member-otp-capture.json");
await mkdir(resolve("artifacts"), { recursive: true });
await rm("artifacts/public-a11y.jsonl", { force: true });
await rm("artifacts/workspace-a11y.jsonl", { force: true });
await rm(memberOtpCaptureFile, { force: true });
const memberOtpMockModule = resolve("scripts/mock-resend-fetch.mjs");
const childNodeOptions = [
  process.env.NODE_OPTIONS,
  `--import=${memberOtpMockModule}`,
].filter(Boolean).join(" ");

const child = spawn(
  process.execPath,
  [nextCommand, "start", "--hostname", localHost, "--port", String(port)],
  {
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_OPTIONS: childNodeOptions,
      MEMBER_TEST_OTP_CAPTURE_FILE: memberOtpCaptureFile,
    },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);

let serverOutput = "";
child.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
child.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

let browserUpdateId;
let performanceRecordId = "";
let analystPerformanceRecordId = "";
let performanceObservationHash = "";

try {
  await waitForServer(child, () => serverOutput.slice(-6000));

  const loginPage = await fetch(`${localOrigin}/admin/login`, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(loginPage.status, 200);
  assert.match(await loginPage.text(), /RESTRICTED ACCESS/);

  const anonymousAdminPage = await fetch(`${localOrigin}/admin`, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousAdminPage.status, 307);
  assert.match(anonymousAdminPage.headers.get("location") ?? "", /\/admin\/login/);

  const signUpResponse = await fetch(`${localOrigin}/api/auth/sign-up/email`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      email: "public-signup@memeland.test",
      password: `${randomBytes(32).toString("base64url")}A1!`,
      name: "Unapproved Signup",
      role: "OWNER",
    }),
    redirect: "manual",
  });
  assert.notEqual(signUpResponse.status, 200, "public registration must remain disabled");

  const signInResponse = await fetch(`${localOrigin}/api/auth/sign-in/email`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      email: adminEmail,
      password: adminPassword,
      callbackURL: "/admin",
    }),
    redirect: "manual",
  });
  assert.equal(
    signInResponse.status,
    200,
    `valid OWNER login must succeed; response: ${(await signInResponse.text()).slice(0, 1000)}`,
  );

  const cookies = signInResponse.headers.getSetCookie();
  assert.ok(cookies.length > 0, "login must issue a session cookie");
  const cookieText = cookies.join("; ");
  assert.match(cookieText, /HttpOnly/i);
  assert.match(cookieText, /SameSite=Lax/i);
  assert.match(cookieText, /Secure/i);
  assert.match(cookieText, /Max-Age=28800/i);
  const cookieHeader = cookies.map((cookie) => cookie.split(";")[0]).join("; ");
  assert.ok(cookieHeader.length > 0);

  runAdminProvisioning(reviewerEmail, reviewerName, "OWNER", reviewerPassword);

  const reviewerDatabase = openDatabase();
  try {
    const reviewerRecord = reviewerDatabase.prepare(
      'SELECT u."id", u."email", u."isActive", a."id" AS "accountId", a."password" FROM "AdminUser" u LEFT JOIN "AdminAccount" a ON a."userId"=u."id" WHERE lower(u."email")=lower(?)',
    ).get(reviewerEmail);
    assert.ok(
      reviewerRecord,
      "reviewer provisioning must create the AdminUser row before sign-in",
    );
    assert.equal(reviewerRecord.isActive, 1, "reviewer account must remain active");
    assert.ok(reviewerRecord.accountId, "reviewer provisioning must create the Better Auth account row");
    assert.ok(reviewerRecord.password, "reviewer account must have a password credential");
  } finally {
    reviewerDatabase.close();
  }

  const reviewerSignInResponse = await fetch(`${localOrigin}/api/auth/sign-in/email`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      email: reviewerEmail,
      password: reviewerPassword,
      callbackURL: "/admin",
    }),
    redirect: "manual",
  });
  const reviewerSignInText = await reviewerSignInResponse.clone().text();
  assert.equal(
    reviewerSignInResponse.status,
    200,
    "independent OWNER account must sign in: " + reviewerSignInText.slice(0, 1000),
  );
  const reviewerCookies = reviewerSignInResponse.headers.getSetCookie();
  assert.ok(reviewerCookies.length > 0);
  const reviewerCookieHeader = reviewerCookies.map((cookie) => cookie.split(";")[0]).join("; ");

  const managedAdminEmail = "ci-managed-admin-" + randomBytes(4).toString("hex") + "@memeland.test";
  const managedAdminPassword = `${randomBytes(32).toString("base64url")}C3!`;
  const managedAdminName = "CI Independent Reviewer";
  const managedAdminCreateResponse = await fetch(`${localOrigin}/api/admin/team`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      email: managedAdminEmail,
      displayName: managedAdminName,
      password: managedAdminPassword,
      role: "ANALYST",
    }),
  });
  const managedAdminCreateText = await managedAdminCreateResponse.clone().text();
  assert.equal(managedAdminCreateResponse.status, 201,
    "OWNER must create an Analyst using the authenticated Admin API: " + managedAdminCreateText.slice(0, 1000));
  const managedAdmin = await managedAdminCreateResponse.json();
  assert.equal(managedAdmin.email, managedAdminEmail);
  assert.equal(managedAdmin.role, "ANALYST");
  assert.ok(managedAdmin.id);
  assert.equal(Object.hasOwn(managedAdmin, "password"), false, "the created Admin response must never contain a password");
  const managedAdminId = managedAdmin.id;

  const teamDirectoryResponse = await fetch(
    `${localOrigin}/api/admin/team?q=${encodeURIComponent(managedAdminEmail)}&role=ANALYST&status=ACTIVE&page=1&pageSize=5`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(teamDirectoryResponse.status, 200, "OWNER team directory filters must be available");
  const teamDirectory = await teamDirectoryResponse.json();
  assert.equal(teamDirectory.totalCount, 1);
  assert.equal(teamDirectory.items[0].id, managedAdminId);
  assert.equal(teamDirectory.items[0].activeSessionCount, 0);
  assert.equal(Object.hasOwn(teamDirectory.items[0], "password"), false);

  const ownerIdDatabase = openDatabase();
  let smokeOwnerId = "";
  try {
    const owner = ownerIdDatabase.prepare('SELECT "id" FROM "AdminUser" WHERE lower("email")=lower(?)').get(adminEmail);
    assert.ok(owner);
    smokeOwnerId = owner.id;
  } finally {
    ownerIdDatabase.close();
  }

  // Verify link/unlink against real owner permissions. Never bind a real Telegram identity.
  const fixtureId = "400000000001";
  const fixtureDb = openDatabase();
  try {
    fixtureDb.prepare("INSERT INTO MemberUser(id,telegramId,displayName,updatedAt) VALUES('staff-fixture',?,'Test',CURRENT_TIMESTAMP)").run(fixtureId);
    const bind = (admin, id, previous) => fetch(localOrigin + "/api/admin/team/" + admin, {
      method: "PATCH", headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ action: "telegram", id, previous }),
    });
    assert.equal((await bind(smokeOwnerId, fixtureId, null)).status, 409);
    assert.equal((await bind(managedAdminId, fixtureId, null)).status, 200);
    assert.equal((await bind(managedAdminId, null, null)).status, 409);
    assert.equal((await bind(managedAdminId, null, fixtureId)).status, 200);
    assert.equal(fixtureDb.prepare("SELECT telegramStaffId FROM AdminUser WHERE id=?").get(managedAdminId).telegramStaffId, null);
    fixtureDb.prepare("DELETE FROM MemberUser WHERE id='staff-fixture'").run();
  } finally { fixtureDb.close(); }

  // Seed disposable records with sensitive canaries so the private evidence page
  // is tested against real SQLite rows, not just source-code selection contracts.
  const performanceFixtureDatabase = openDatabase();
  try {
    const now = new Date().toISOString();
    const sourceReferenceId = "ci_performance_source_" + randomBytes(8).toString("hex");
    const sourceUrl = "https://evidence.example.org/ci-performance/" + randomBytes(8).toString("hex");
    performanceFixtureDatabase.prepare(`
      INSERT INTO "SourceReference"
        ("id","canonicalUrl","title","publisher","retrievedAt","createdAt","updatedAt","addedById")
      VALUES (?,?,?,?,?,?,?,?)
    `).run(
      sourceReferenceId,
      sourceUrl,
      "CI Performance Evidence Source",
      "CI Evidence Publisher",
      now,
      now,
      now,
      smokeOwnerId,
    );

    performanceRecordId = "ci_performance_owner_" + randomBytes(8).toString("hex");
    analystPerformanceRecordId = "ci_performance_analyst_" + randomBytes(8).toString("hex");
    const insertRecord = performanceFixtureDatabase.prepare(`
      INSERT INTO "PerformanceRecord"
        ("id","externalReference","instrument","direction","timeframe","entry","exit","outcome",
         "grossReturnPct","netReturnPct","feesPct","openedAt","closedAt","methodologyVersion",
         "status","createdById","createdAt","updatedAt")
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `);
    const insertRevision = performanceFixtureDatabase.prepare(`
      INSERT INTO "PerformanceRecordRevision"
        ("id","performanceRecordId","editorId","revisionNumber","schemaVersion","snapshot","createdAt")
      VALUES (?,?,?,?,?,?,?)
    `);
    const insertObservation = performanceFixtureDatabase.prepare(`
      INSERT INTO "PerformanceObservation"
        ("id","sourceSystem","externalReference","payload","payloadSchemaVersion",
         "payloadSha256","observedAt","performanceRecordId","createdAt")
      VALUES (?,?,?,?,?,?,?,?,?)
    `);
    const insertSourceLink = performanceFixtureDatabase.prepare(`
      INSERT INTO "PerformanceRecordSource" ("performanceRecordId","sourceReferenceId")
      VALUES (?,?)
    `);

    const addPerformanceFixture = (recordId, creatorId, instrument, suffix) => {
      insertRecord.run(
        recordId,
        "CI_PERFORMANCE_EXTERNAL_" + suffix,
        instrument,
        "LONG",
        "4H",
        "921337.123456",
        "887766.5544",
        "WIN",
        "991337.77",
        "881337.66",
        "771337.55",
        now,
        now,
        "ci-test-only-not-an-approved-methodology",
        "DRAFT",
        creatorId,
        now,
        now,
      );

      insertRevision.run(
        "ci_performance_revision_" + suffix,
        recordId,
        creatorId,
        1,
        1,
        JSON.stringify({ privateCanary: "CI_RAW_REVISION_SNAPSHOT_MUST_NOT_RENDER" }),
        now,
      );

      const payload = JSON.stringify({
        privateCanary: "CI_RAW_OBSERVATION_PAYLOAD_MUST_NOT_RENDER",
        sourceValue: "CI synthetic fixture only",
      });
      const payloadHash = createHash("sha256").update(payload).digest("hex");
      insertObservation.run(
        "ci_performance_observation_" + suffix,
        "CI_FIXTURE_SOURCE",
        "CI_OWNER_OBSERVATION_REFERENCE_" + suffix,
        payload,
        1,
        payloadHash,
        now,
        recordId,
        now,
      );
      insertSourceLink.run(recordId, sourceReferenceId);
      return payloadHash;
    };

    performanceObservationHash = addPerformanceFixture(
      performanceRecordId,
      smokeOwnerId,
      "CI PRIVATE DETAIL OWNER",
      "OWNER",
    );
    addPerformanceFixture(
      analystPerformanceRecordId,
      managedAdminId,
      "CI PRIVATE DETAIL ANALYST",
      "ANALYST",
    );
  } finally {
    performanceFixtureDatabase.close();
  }

  const selfRoleChangeResponse = await fetch(`${localOrigin}/api/admin/team/${smokeOwnerId}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "role", role: "EDITOR" }),
  });
  assert.equal(selfRoleChangeResponse.status, 409, "an OWNER must not be able to demote their own account");
  assert.equal((await selfRoleChangeResponse.json()).error, "CANNOT_CHANGE_OWN_ROLE");

  const selfDeactivateResponse = await fetch(`${localOrigin}/api/admin/team/${smokeOwnerId}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "deactivate", reason: "CI self-protection check" }),
  });
  assert.equal(selfDeactivateResponse.status, 409, "an OWNER must not be able to deactivate their own account");
  assert.equal((await selfDeactivateResponse.json()).error, "CANNOT_DEACTIVATE_SELF");

  async function signInManagedAdmin() {
    const response = await fetch(`${localOrigin}/api/auth/sign-in/email`, {
      method: "POST",
      headers: requestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({
        email: managedAdminEmail,
        password: managedAdminPassword,
        callbackURL: "/admin",
      }),
      redirect: "manual",
    });
    const responseText = await response.clone().text();
    assert.equal(response.status, 200, "managed Admin must be able to sign in: " + responseText.slice(0, 1000));
    const sessionCookies = response.headers.getSetCookie();
    assert.ok(sessionCookies.length > 0);
    return sessionCookies.map((cookie) => cookie.split(";")[0]).join("; ");
  }

  let managedAdminCookieHeader = await signInManagedAdmin();

  const anonymousPerformanceDetail = await fetch(
    localOrigin + "/admin/performance/" + encodeURIComponent(performanceRecordId),
    { headers: requestHeaders(), redirect: "manual" },
  );
  assert.equal(anonymousPerformanceDetail.status, 307,
    "anonymous visitors must be redirected away from private Performance evidence details");

  const analystPerformanceListResponse = await fetch(localOrigin + "/admin/performance", {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
    redirect: "manual",
  });
  assert.equal(analystPerformanceListResponse.status, 200,
    "ANALYST must be able to open the private Performance inventory");
  const analystPerformanceListHtml = await analystPerformanceListResponse.text();
  assert.match(analystPerformanceListHtml, /CI PRIVATE DETAIL ANALYST/,
    "ANALYST must see a Performance record they created");
  assert.doesNotMatch(analystPerformanceListHtml, /CI PRIVATE DETAIL OWNER/,
    "ANALYST must not see a different author's Performance record");

  const analystOwnPerformanceDetail = await fetch(
    localOrigin + "/admin/performance/" + encodeURIComponent(analystPerformanceRecordId),
    { headers: requestHeaders({ Cookie: managedAdminCookieHeader }), redirect: "manual" },
  );
  assert.equal(analystOwnPerformanceDetail.status, 200,
    "ANALYST must be able to open their own evidence detail");
  assert.match(await analystOwnPerformanceDetail.text(), /CI PRIVATE DETAIL ANALYST/);

  const analystOtherPerformanceDetail = await fetch(
    localOrigin + "/admin/performance/" + encodeURIComponent(performanceRecordId),
    { headers: requestHeaders({ Cookie: managedAdminCookieHeader }), redirect: "manual" },
  );
  assert.equal(analystOtherPerformanceDetail.status, 404,
    "ANALYST must not open another author's Performance evidence detail");

  const nonOwnerTeamDirectoryResponse = await fetch(`${localOrigin}/api/admin/team`, {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
  });
  assert.equal(nonOwnerTeamDirectoryResponse.status, 403,
    "non-OWNER administrators must not read the Admin team directory");
  const nonOwnerSessionDirectoryResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}/sessions`, {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
  });
  assert.equal(nonOwnerSessionDirectoryResponse.status, 403,
    "non-OWNER administrators must not inspect Admin sessions");

  const managedSessionsResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}/sessions`, {
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(managedSessionsResponse.status, 200);
  const managedSessions = await managedSessionsResponse.json();
  assert.equal(managedSessions.sessions.length, 1, "the Owner must see the target's active session");
  assert.ok(managedSessions.sessions[0].id);
  assert.equal(Object.hasOwn(managedSessions.sessions[0], "token"), false, "session tokens must never be exposed by the DTO");

  const selectedSessionId = managedSessions.sessions[0].id;
  const revokeSessionResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}/sessions`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "revoke", sessionId: selectedSessionId }),
  });
  assert.equal(revokeSessionResponse.status, 200, "OWNER must revoke one selected session");
  const staleSessionResponse = await fetch(`${localOrigin}/api/auth/get-session`, {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
  });
  assert.equal(staleSessionResponse.status, 200);
  const staleSession = await staleSessionResponse.json();
  assert.ok(staleSession === null || staleSession.session === null, "revoked session must no longer authenticate");

  const roleChangeResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "role", role: "EDITOR" }),
  });
  assert.equal(roleChangeResponse.status, 200, "OWNER must be able to change a different Admin's role");
  const roleChangeResult = await roleChangeResponse.json();
  assert.equal(roleChangeResult.role, "EDITOR");
  assert.equal(roleChangeResult.sessions.length, 0, "role changes must revoke all earlier sessions");
  const roleChangeStalePayload = await (await fetch(`${localOrigin}/api/auth/get-session`, {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
  })).json();
  assert.ok(roleChangeStalePayload === null || roleChangeStalePayload.session === null,
    "the revoked session must stay invalid after an OWNER role change");

  const deactivateResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "deactivate", reason: "CI administrator lifecycle smoke test" }),
  });
  assert.equal(deactivateResponse.status, 200, "OWNER must be able to deactivate a different Admin");
  const deactivatedAdmin = await deactivateResponse.json();
  assert.equal(deactivatedAdmin.isActive, false);
  assert.equal(deactivatedAdmin.sessions.length, 0, "deactivation must revoke every session");
  const reactivateResponse = await fetch(`${localOrigin}/api/admin/team/${managedAdminId}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ action: "reactivate" }),
  });
  assert.equal(reactivateResponse.status, 200, "OWNER must be able to reactivate a different Admin");
  assert.equal((await reactivateResponse.json()).isActive, true);

  // Role changes and deactivation revoke sessions. Sign in again after reactivation
  // so the later Editor authorization smoke uses a fresh, valid session cookie.
  managedAdminCookieHeader = await signInManagedAdmin();

  const editorPerformanceList = await fetch(localOrigin + "/admin/performance", {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
    redirect: "manual",
  });
  assert.equal(editorPerformanceList.status, 404,
    "EDITOR must not open the private Performance inventory");
  const editorPerformanceDetail = await fetch(
    localOrigin + "/admin/performance/" + encodeURIComponent(analystPerformanceRecordId),
    { headers: requestHeaders({ Cookie: managedAdminCookieHeader }), redirect: "manual" },
  );
  assert.equal(editorPerformanceDetail.status, 404,
    "EDITOR must not open a private Performance evidence detail");

  const authenticatedAdminPage = await fetch(`${localOrigin}/admin`, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(authenticatedAdminPage.status, 200);
  const adminHtml = await authenticatedAdminPage.text();
  assert.match(adminHtml, /EDITORIAL WORKSPACE/);
  assert.match(adminHtml, /CI Test Owner/);

  const database = openDatabase();
  let provisionedOwnerId = "";
  let articleCategoryId = "";
  let articleSourceId = "";
  let translationSourceId = "";
  try {
    const owner = database.prepare(
      'SELECT "id", "role", "isActive", "passwordHash" FROM "AdminUser" WHERE "email"=?',
    ).get(adminEmail);
    assert.ok(owner, "provisioned OWNER row was not found");
    provisionedOwnerId = owner.id;
    assert.equal(owner.role, "OWNER");
    assert.equal(owner.isActive, 1);
    assert.equal(owner.passwordHash, null, "Better Auth credential hashes must not be stored in the legacy passwordHash field");

    const credential = database.prepare(
      'SELECT "password" FROM "AdminAccount" WHERE "userId"=? AND "providerId"=?',
    ).get(owner.id, "credential");
    assert.ok(credential?.password, "credential password hash was not persisted in AdminAccount");
    assert.notEqual(credential.password, adminPassword);

    const session = database.prepare(
      'SELECT "token", "createdAt", "expiresAt" FROM "AdminSession" WHERE "adminUserId"=?',
    ).get(owner.id);
    assert.ok(session?.token, "Better Auth session token was not persisted");
    assert.ok(session.token.length >= 32, "persisted session token is shorter than 32 characters");
    const lifetime = new Date(session.expiresAt).getTime() - new Date(session.createdAt).getTime();
    assert.ok(Math.abs(lifetime - 8 * 60 * 60 * 1000) < 5000, `expected eight-hour session; actual lifetime was ${lifetime}ms`);

    articleCategoryId = `category_${randomBytes(12).toString("hex")}`;
    articleSourceId = `source_${randomBytes(12).toString("hex")}`;
    translationSourceId = `source_translation_${randomBytes(12).toString("hex")}`;
    const now = new Date().toISOString();
    database.prepare(`INSERT INTO "ArticleCategory" ("id","key","createdAt","updatedAt") VALUES (?,?,?,?)`)
      .run(articleCategoryId, `ci-category-${randomBytes(5).toString("hex")}`, now, now);
    database.prepare(`INSERT INTO "ArticleCategoryTranslation"
      ("id","categoryId","locale","label","slug","createdAt","updatedAt")
      VALUES (?,?,?,?,?,?,?)`).run(
        `category_translation_${randomBytes(8).toString("hex")}`,
        articleCategoryId,
        "en",
        "Research",
        "research",
        now,
        now,
      );
    database.prepare(`INSERT INTO "ArticleCategoryTranslation"
      ("id","categoryId","locale","label","slug","createdAt","updatedAt")
      VALUES (?,?,?,?,?,?,?)`).run(
        `category_translation_${randomBytes(8).toString("hex")}`,
        articleCategoryId,
        "fa",
        "پژوهش",
        `pazhuhesh-${randomBytes(6).toString("hex")}`,
        now,
        now,
      );
    const insertSourceReference = database.prepare(`INSERT INTO "SourceReference"
      ("id","canonicalUrl","title","publisher","retrievedAt","createdAt","updatedAt","addedById")
      VALUES (?,?,?,?,?,?,?,?)`);
    insertSourceReference.run(
      articleSourceId,
      `https://research.example.org/${randomBytes(6).toString("hex")}`,
      "Independent primary source",
      "Research Institute",
      now,
      now,
      now,
      owner.id,
    );
    // Keep translation fixtures independent of the source-usage pagination fixture.
    insertSourceReference.run(
      translationSourceId,
      `https://research.example.org/ci-translation/${randomBytes(6).toString("hex")}`,
      "CI Translation Evidence",
      "CI Evidence Fixtures",
      now,
      now,
      now,
      owner.id,
    );
    for (let index = 1; index <= 51; index += 1) {
      const fixtureId = `source_picker_${randomBytes(12).toString("hex")}`;
      const fixtureSuffix = `${String(index).padStart(2, "0")}-${randomBytes(6).toString("hex")}`;
      insertSourceReference.run(
        fixtureId,
        `https://research.example.org/ci-source-picker/${fixtureSuffix}`,
        `CI Paginated Source ${String(index).padStart(2, "0")}`,
        "CI Evidence Fixtures",
        now,
        now,
        now,
        owner.id,
      );
    }
    database.close();

  } catch (error) {
    if (database.open) database.close();
    throw error;
  }

  // Exercise the structured Article block editor with the authenticated OWNER session.
  const articlePlaywrightModule = process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright";
  const { chromium: articleChromium } = await import(articlePlaywrightModule);
  const articleEditorBrowser = await articleChromium.launch({ headless: true });
  try {
    const articleEditorContext = await articleEditorBrowser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: {
        Cookie: cookieHeader,
        "X-Forwarded-Host": host,
        "X-Forwarded-Proto": "https",
      },
    });
    const sourceOutputDirectory = process.env.CAPTURE_UI_SCREENSHOTS === "1" ? resolve("artifacts/screenshots") : null;
    await assertSourceValidation(articleEditorContext, localOrigin, articleSourceId, sourceOutputDirectory);
    const articleEditorPage = await articleEditorContext.newPage();
    const articleEditorResponse = await articleEditorPage.goto(localOrigin + "/admin/articles/new", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    assert.ok(articleEditorResponse?.ok(), "OWNER must be able to open the Article block editor");
    const contentLocale = articleEditorPage.locator("#article-content-language");
    assert.equal(await contentLocale.inputValue(), "en");
    await contentLocale.selectOption("fa");
    assert.equal(await articleEditorPage.locator("#article-category option:checked").textContent(), "پژوهش");
    assert.equal(await articleEditorPage.locator("html").getAttribute("lang"), "en", "content language must not switch Admin UI");
    await contentLocale.selectOption("en");
    assert.equal(await articleEditorPage.locator("#article-category option:checked").textContent(), "Research");
    assert.equal(await articleEditorPage.locator('[aria-label="Content block 1"]').count(), 1);
    await articleEditorPage.getByRole("button", { name: "+ Heading", exact: true }).click();
    assert.equal(await articleEditorPage.locator('[aria-label="Content block 2"]').count(), 1);
    assert.equal(await articleEditorPage.locator('[aria-label="Block type 2"]').inputValue(), "heading");
    await articleEditorPage.locator('[aria-label="Heading level 2"]').selectOption("3");
    await articleEditorPage.getByLabel("Block 2 · text 1").fill("Block composer preview heading");
    await articleEditorPage.locator("details > summary").filter({ hasText: "Preview article content" }).click();
    assert.equal(
      await articleEditorPage.locator(".article-copy h3").textContent(),
      "Block composer preview heading",
      "the live preview must render the selected heading level and block text",
    );
    assert.equal(await articleEditorPage.getByText("Unsaved changes.", { exact: false }).count(), 1);
    if (process.env.CAPTURE_UI_SCREENSHOTS === "1") {
      await mkdir(resolve("artifacts/screenshots"), { recursive: true });
      await articleEditorPage.evaluate(() => document.fonts.ready);
      await articleEditorPage.screenshot({
        path: resolve("artifacts/screenshots/desktop-admin-article-block-editor.png"),
        fullPage: true,
        animations: "disabled",
      });
    }
    await articleEditorContext.close();
  } finally {
    await articleEditorBrowser.close();
  }

  const anonymousArticleList = await fetch(`${localOrigin}/api/admin/articles`, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousArticleList.status, 401, "private article APIs must require a session");

  const draftPayload = {
    locale: "en",
    slug: "ci-evidence-led-research-note",
    categoryId: articleCategoryId,
    title: "A carefully sourced digital asset research note",
    excerpt: "An evidence-led summary that identifies its scope, sources, uncertainty and material limitations.",
    body: {
      schemaVersion: 1,
      blocks: [
        { type: "heading", level: 2, content: [{ type: "text", text: "Research context", marks: ["bold"] }] },
        { type: "paragraph", content: [{ type: "text", text: "Claims are limited to the evidence supplied with this draft." }] },
      ],
    },
    seoTitle: "Evidence-led digital asset research",
    seoDescription: "A source-backed research note with transparent scope and limitations.",
    sourceReferenceIds: [articleSourceId],
  };

  const createDraftResponse = await fetch(`${localOrigin}/api/admin/articles`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify(draftPayload),
    redirect: "manual",
  });
  const createDraftResponseText = await createDraftResponse.text();
  assert.equal(
    createDraftResponse.status,
    201,
    `OWNER should create article draft: ${createDraftResponseText.slice(0, 1000)}`,
  );
  const createdDraft = JSON.parse(createDraftResponseText);
  assert.equal(createdDraft.status, "DRAFT");
  const persianFirstResponse = await fetch(localOrigin + "/api/admin/articles", {
    method: "POST", headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ ...draftPayload, sourceReferenceIds: [translationSourceId], locale: "fa", slug: "ci-persian-first-draft", title: "پیش‌نویس پژوهشی فارسی برای آزمون", excerpt: "این پیش‌نویس برای آزمون انتخاب زبان مقاله و نسخه‌های مرتبط ایجاد شده است.", body: { schemaVersion: 1, blocks: [{ type: "paragraph", content: [{ type: "text", text: "متن پژوهشی نمونه برای آزمون." }] }] } }),
  });
  assert.equal(persianFirstResponse.status, 201, "Persian-first Article draft must be supported");
  const persianFirst = await persianFirstResponse.json();
  assert.equal(persianFirst.locale, "fa");
  const linkedEnglishResponse = await fetch(localOrigin + "/api/admin/articles/" + persianFirst.id + "/translations", {
    method: "POST", headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ locale: "en" }),
  });
  assert.equal(linkedEnglishResponse.status, 201, "A second language can be drafted before publication");
  const linkedEnglish = await linkedEnglishResponse.json();
  assert.equal(linkedEnglish.articleId, persianFirst.articleId);
  assert.equal(linkedEnglish.locale, "en");
  assert.equal(linkedEnglish.status, "DRAFT");
  assert.equal(persianFirst.sources.length, 1);
  assert.equal(linkedEnglish.sources.length, 1, "linked draft must retain its own evidence link");

  await checkWorkspace(localOrigin, host, cookieHeader, [
    `/admin/articles/${createdDraft.id}`,
    `/admin/articles/${createdDraft.id}/edit`,
    `/admin/articles/${createdDraft.id}/preview`,
    `/admin/articles/${createdDraft.id}/revisions/1`,
    `/admin/sources/${articleSourceId}`,
  ]);
  assert.equal(createdDraft.author.id, provisionedOwnerId);
  assert.equal(createdDraft.revisions.length, 1);
  assert.equal(createdDraft.sources.length, 1);

  const categorySuffix = randomBytes(8).toString("hex");
  const createLocalizedCategoryResponse = await fetch(localOrigin + "/api/admin/articles/categories", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      key: "ci-localized-category-" + categorySuffix,
      locale: "en",
      label: "CI Localized Research",
      slug: "ci-localized-research-" + categorySuffix,
    }),
  });
  const createLocalizedCategoryText = await createLocalizedCategoryResponse.text();
  assert.equal(createLocalizedCategoryResponse.status, 201, "OWNER should create the stable Article category: " + createLocalizedCategoryText.slice(0, 1000));
  const createdLocalizedCategory = JSON.parse(createLocalizedCategoryText);

  const createCategoryTranslationResponse = await fetch(
    localOrigin + "/api/admin/articles/categories/" + createdLocalizedCategory.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa", label: "پژوهش آزمایشی", slug: "ci-pazhuhesh-" + categorySuffix }),
    },
  );
  const createCategoryTranslationText = await createCategoryTranslationResponse.text();
  assert.equal(createCategoryTranslationResponse.status, 201, "OWNER should add the Persian category translation: " + createCategoryTranslationText.slice(0, 1000));
  const createdCategoryTranslation = JSON.parse(createCategoryTranslationText);
  assert.equal(createdCategoryTranslation.categoryId, createdLocalizedCategory.id);
  assert.equal(createdCategoryTranslation.key, createdLocalizedCategory.key);
  assert.equal(createdCategoryTranslation.locale, "fa");
  assert.equal(createdCategoryTranslation.label, "پژوهش آزمایشی");

  const categoryListFaResponse = await fetch(localOrigin + "/api/admin/articles/categories?locale=fa", {
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(categoryListFaResponse.status, 200);
  const categoryListFa = await categoryListFaResponse.json();
  assert.ok(categoryListFa.some((category) => category.id === createdLocalizedCategory.id && category.label === "پژوهش آزمایشی"));

  const duplicateCategoryTranslation = await fetch(
    localOrigin + "/api/admin/articles/categories/" + createdLocalizedCategory.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa", label: "پژوهش دوباره", slug: "ci-pazhuhesh-duplicate-" + categorySuffix }),
    },
  );
  assert.equal(duplicateCategoryTranslation.status, 409, "a category can have only one translation per locale");

  const anonymousCategoryTranslation = await fetch(
    localOrigin + "/api/admin/articles/categories/" + createdLocalizedCategory.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa", label: "ترجمه غیرمجاز", slug: "ci-pazhuhesh-anonymous-" + categorySuffix }),
    },
  );
  assert.equal(anonymousCategoryTranslation.status, 401, "category translations must require an Admin session");

  const categoryTranslationsAudit = openDatabase();
  try {
    const categoryTranslationEvent = categoryTranslationsAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("ArticleCategory", createdLocalizedCategory.id, "ARTICLE_CATEGORY_TRANSLATION_CREATED");
    assert.ok(categoryTranslationEvent, "category translation creation must be audited");
    const categoryTranslationMetadata = JSON.parse(categoryTranslationEvent.metadata);
    assert.equal(categoryTranslationMetadata.locale, "fa");
    assert.equal(categoryTranslationMetadata.label, "پژوهش آزمایشی");
    assert.equal(categoryTranslationMetadata.key, createdLocalizedCategory.key);
  } finally {
    categoryTranslationsAudit.close();
  }

  const sourceSearchUrl = localOrigin + "/admin/sources?q=" + encodeURIComponent("Independent primary source");
  const sourceSearchResponse = await fetch(sourceSearchUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(sourceSearchResponse.status, 200, "authorized Owner should search the Source Library");
  const sourceSearchHtml = await sourceSearchResponse.text();
  assert.match(sourceSearchHtml, /Independent primary source/);
  assert.match(sourceSearchHtml.replace(/<!--.*?-->/g, ""), /1 Articles/);
  assert.match(sourceSearchHtml, new RegExp("/admin/sources/" + articleSourceId));

  const sourceApiSearchResponse = await fetch(
    localOrigin + "/api/admin/sources?q=" + encodeURIComponent("Independent primary source") + "&pageSize=30",
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(sourceApiSearchResponse.status, 200, "Source Library search API should accept bounded search");
  const sourceApiSearch = await sourceApiSearchResponse.json();
  const searchedArticleSource = sourceApiSearch.items.find((source) => source.id === articleSourceId);
  assert.ok(searchedArticleSource, "Source search API should return the matching reference");
  assert.equal(searchedArticleSource.usage.articles, 1, "Source usage aggregation should count the attached Article");
  assert.equal(searchedArticleSource.usage.total, 1, "Source usage total should equal the visible content links");

  const sourceUsageFixtureIds = [];
  const sourceUsageFixtures = openDatabase();
  try {
    const fixedUpdatedAt = "2026-01-01T00:00:00.000Z";
    const fixtureBody = JSON.stringify({
      schemaVersion: 1,
      blocks: [{ type: "paragraph", content: [{ type: "text", text: "Cursor pagination duplicate timestamp fixture." }] }],
    });
    const insertArticle = sourceUsageFixtures.prepare(
      'INSERT INTO "Article" ("id","featured","createdAt","updatedAt") VALUES (?,?,?,?)',
    );
    const insertTranslation = sourceUsageFixtures.prepare(
      'INSERT INTO "ArticleTranslation" ("id","articleId","categoryId","locale","slug","title","excerpt","body","status","authorId","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
    );
    const insertUsage = sourceUsageFixtures.prepare(
      'INSERT INTO "ArticleTranslationSource" ("translationId","sourceReferenceId") VALUES (?,?)',
    );
    const insertFixtures = sourceUsageFixtures.transaction(() => {
      for (let index = 0; index < 26; index += 1) {
        const suffix = String(index).padStart(2, "0");
        const articleId = "cursor_fixture_article_" + suffix;
        const translationId = "cursor_fixture_translation_" + suffix;
        insertArticle.run(articleId, 0, fixedUpdatedAt, fixedUpdatedAt);
        insertTranslation.run(
          translationId,
          articleId,
          articleCategoryId,
          "en",
          "cursor-fixture-" + suffix,
          "Cursor pagination fixture " + suffix,
          "Fixture row for stable cursor tie-breaking.",
          fixtureBody,
          "DRAFT",
          provisionedOwnerId,
          fixedUpdatedAt,
          fixedUpdatedAt,
        );
        insertUsage.run(translationId, articleSourceId);
        sourceUsageFixtureIds.push(translationId);
      }
    });
    insertFixtures();
  } finally {
    sourceUsageFixtures.close();
  }

  const sourceUsageResponse = await fetch(localOrigin + "/admin/sources/" + articleSourceId, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(sourceUsageResponse.status, 200, "authorized Owner should inspect source usage");
  const sourceUsageHtml = await sourceUsageResponse.text();
  assert.match(sourceUsageHtml, new RegExp(createdDraft.id));
  assert.match(sourceUsageHtml, /A carefully sourced digital asset research note/);
  assert.match(sourceUsageHtml, new RegExp("/admin/articles/" + createdDraft.id));
  assert.match(sourceUsageHtml, /Correct shared Source metadata/);
  assert.match(sourceUsageHtml, /OWNER-ONLY/);

  const sourceUsageArticleSection = sourceUsageHtml.match(/<section id="usage-articles"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(sourceUsageArticleSection, /25(?:\s|<!--.*?-->)*shown/, "the first Article cursor window should be capped at 25 usage rows");
  assert.match(sourceUsageHtml, /27(?:\s|<!--.*?-->)*visible links/, "the exact visible usage count should accompany the cursor window");
  const sourceUsageFixtureIdsOnFirstPage = sourceUsageFixtureIds.filter((id) => sourceUsageHtml.includes(id));
  assert.equal(sourceUsageFixtureIdsOnFirstPage.length, 24, "the first window should contain 24 same-timestamp fixtures plus the newer API-created draft");
  const sourceUsageNextAnchor = sourceUsageHtml.match(/<a\b(?=[^>]*articlesCursor=)(?=[^>]*rel="next")[^>]*>/)?.[0];
  const sourceUsageNextEncoded = sourceUsageNextAnchor?.match(/articlesCursor=([^&#"]+)/)?.[1];
  assert.ok(sourceUsageNextEncoded, "the first usage window should expose an opaque next cursor");
  const sourceUsageNextCursor = decodeURIComponent(sourceUsageNextEncoded);

  const sourceUsagePageTwoUrl = new URL("/admin/sources/" + articleSourceId, localOrigin);
  sourceUsagePageTwoUrl.searchParams.set("articlesCursor", sourceUsageNextCursor);
  const sourceUsagePageTwoResponse = await fetch(sourceUsagePageTwoUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(sourceUsagePageTwoResponse.status, 200, "authorized Owner should navigate to the next cursor window");
  const sourceUsagePageTwoHtml = await sourceUsagePageTwoResponse.text();
  const sourceUsagePageTwoArticleSection = sourceUsagePageTwoHtml.match(/<section id="usage-articles"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  const sourceUsagePageTwoCount = sourceUsagePageTwoArticleSection.match(/(\d+)(?:\s|<!--.*?-->)*visible links/);
  assert.equal(
    sourceUsagePageTwoCount?.[1],
    "27",
    "the total count should stay constant across cursor windows; Article section HTML: " +
      sourceUsagePageTwoArticleSection.slice(0, 1800),
  );
  const sourceUsageFixtureIdsOnSecondPage = sourceUsageFixtureIds.filter((id) => sourceUsagePageTwoHtml.includes(id));
  assert.equal(sourceUsageFixtureIdsOnSecondPage.length, 2,
    "the final cursor window should contain exactly the two remaining duplicate-timestamp rows; Article section: " +
      sourceUsagePageTwoArticleSection.slice(sourceUsagePageTwoArticleSection.indexOf("<nav"), sourceUsagePageTwoArticleSection.indexOf("</nav>") + 6));
  assert.match(sourceUsagePageTwoArticleSection, /rel="prev"/,
    "later Article cursor windows should provide a previous-cursor link");
  assert.doesNotMatch(sourceUsagePageTwoArticleSection, /rel="next"/,
    "the final Article cursor window should not expose a next cursor");
  assert.deepEqual(
    sourceUsageFixtureIdsOnSecondPage,
    sourceUsageFixtureIds.slice(24),
    "the stable id tie-breaker should place the remaining duplicate-timestamp rows together",
  );
  assert.deepEqual(
    [...sourceUsageFixtureIdsOnFirstPage, ...sourceUsageFixtureIdsOnSecondPage],
    sourceUsageFixtureIds,
    "the cursor boundary must neither duplicate nor skip rows with equal updatedAt values",
  );

  const sourceUsagePreviousAnchor = sourceUsagePageTwoHtml.match(/<a\b(?=[^>]*articlesCursor=)(?=[^>]*rel="prev")[^>]*>/)?.[0];
  const sourceUsagePreviousEncoded = sourceUsagePreviousAnchor?.match(/articlesCursor=([^&#"]+)/)?.[1];
  assert.ok(sourceUsagePreviousEncoded, "the later usage window should encode its previous boundary");
  const sourceUsagePreviousCursor = decodeURIComponent(sourceUsagePreviousEncoded);
  const sourceUsagePreviousUrl = new URL("/admin/sources/" + articleSourceId, localOrigin);
  sourceUsagePreviousUrl.searchParams.set("articlesCursor", sourceUsagePreviousCursor);
  const sourceUsagePreviousResponse = await fetch(sourceUsagePreviousUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(sourceUsagePreviousResponse.status, 200, "the previous cursor should return to the first window");
  const sourceUsagePreviousHtml = await sourceUsagePreviousResponse.text();
  const sourceUsagePreviousArticleSection = sourceUsagePreviousHtml.match(/<section id="usage-articles"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(sourceUsagePreviousArticleSection, /25(?:\s|<!--.*?-->)*shown/);
  assert.doesNotMatch(sourceUsagePreviousArticleSection, /rel="prev"/,
    "the first window must not expose a previous cursor");
  const restrictedSourceUsageResponse = await fetch(localOrigin + "/admin/sources/" + articleSourceId, {
    headers: requestHeaders({ Cookie: managedAdminCookieHeader }),
    redirect: "manual",
  });
  assert.equal(restrictedSourceUsageResponse.status, 200, "an authenticated Editor should be able to inspect visible Source usage");
  const restrictedSourceUsageHtml = await restrictedSourceUsageResponse.text();
  assert.match(restrictedSourceUsageHtml, /0(?:\s|<!--.*?-->)*visible links/, "an Editor must not receive workspace-wide usage counts for another author's content");
  assert.doesNotMatch(restrictedSourceUsageHtml, new RegExp(createdDraft.id), "an Editor must not see an Owner's linked draft");
  assert.doesNotMatch(restrictedSourceUsageHtml, /Performance records/, "Editors must not see Performance usage sections");
  assert.doesNotMatch(restrictedSourceUsageHtml, /Correct shared Source metadata/, "non-Owners must not receive the Source correction form");

  const tamperedSourceUsageCursorUrl = new URL("/admin/sources/" + articleSourceId, localOrigin);
  tamperedSourceUsageCursorUrl.searchParams.set("articlesCursor", "not-a-valid-cursor!");
  const tamperedSourceUsageCursorResponse = await fetch(tamperedSourceUsageCursorUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(tamperedSourceUsageCursorResponse.status, 404, "a malformed cursor must fail closed");

  const [sourceUsageCursorPayload, sourceUsageCursorSignature] = sourceUsageNextCursor.split(".");
  assert.ok(sourceUsageCursorPayload && sourceUsageCursorSignature, "usage cursors must carry an integrity signature");
  const alteredCursorEnvelope = JSON.parse(Buffer.from(sourceUsageCursorPayload, "base64url").toString("utf8"));
  alteredCursorEnvelope.id = "forged-cursor-boundary";
  const forgedUsageCursor = Buffer.from(JSON.stringify(alteredCursorEnvelope)).toString("base64url") + "." + sourceUsageCursorSignature;
  const forgedSourceUsageCursorUrl = new URL("/admin/sources/" + articleSourceId, localOrigin);
  forgedSourceUsageCursorUrl.searchParams.set("articlesCursor", forgedUsageCursor);
  const forgedSourceUsageCursorResponse = await fetch(forgedSourceUsageCursorUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(forgedSourceUsageCursorResponse.status, 404, "a modified but otherwise valid cursor payload must fail its integrity check");

  const crossSectionCursorUrl = new URL("/admin/sources/" + articleSourceId, localOrigin);
  crossSectionCursorUrl.searchParams.set("callsCursor", sourceUsageNextCursor);
  const crossSectionCursorResponse = await fetch(crossSectionCursorUrl, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(crossSectionCursorResponse.status, 404, "an Article cursor must not be reusable in the Call section");


  const anonymousSourceUsage = await fetch(localOrigin + "/admin/sources/" + articleSourceId, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousSourceUsage.status, 307, "private source usage must redirect anonymous visitors");

  const beforeSourceCorrection = searchedArticleSource.retrievedAt;
  const sourceCorrectionResponse = await fetch(localOrigin + "/api/admin/sources/" + articleSourceId, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      title: "Corrected primary research source",
      publisher: "Corrected Research Institute",
      publishedAt: "2026-04-15T00:00:00.000Z",
    }),
  });
  const sourceCorrectionText = await sourceCorrectionResponse.text();
  assert.equal(sourceCorrectionResponse.status, 200, "Owner should correct shared Source metadata: " + sourceCorrectionText.slice(0, 1000));
  const correctedSource = JSON.parse(sourceCorrectionText);
  assert.equal(correctedSource.title, "Corrected primary research source");
  assert.equal(correctedSource.publisher, "Corrected Research Institute");
  assert.equal(correctedSource.publishedAt, "2026-04-15T00:00:00.000Z");
  assert.equal(correctedSource.retrievedAt, beforeSourceCorrection, "metadata correction must preserve the system retrieval timestamp");

  const anonymousSourceCorrection = await fetch(localOrigin + "/api/admin/sources/" + articleSourceId, {
    method: "PATCH",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ title: "Unauthorized metadata change" }),
  });
  assert.equal(anonymousSourceCorrection.status, 401, "Source metadata correction must require an Admin session");

  const privatePreviewPath = "/admin/articles/" + createdDraft.id + "/preview";
  const previewPlaywrightModule = process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright";
  const { chromium: previewChromium } = await import(previewPlaywrightModule);
  const previewBrowser = await previewChromium.launch({ headless: true });
  try {
    const previewContext = await previewBrowser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: {
        Cookie: cookieHeader,
        "X-Forwarded-Host": host,
        "X-Forwarded-Proto": "https",
      },
    });
    const previewPage = await previewContext.newPage();
    const privatePreviewResponse = await previewPage.goto(localOrigin + privatePreviewPath, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    assert.ok(privatePreviewResponse?.ok(), "OWNER must be able to open the private Article preview");
    const previewRobots = await previewPage.locator('meta[name="robots"]').getAttribute("content");
    assert.match(previewRobots ?? "", /noindex/i, "private Article preview must never be indexable");
    assert.equal(await previewPage.getByRole("heading", { name: "Article publication preview", exact: true }).count(), 1);
    assert.ok((await previewPage.locator("body").innerText()).includes("/research/ci-evidence-led-research-note"),
      "private preview must disclose the expected public canonical path");
    await previewPage.locator(".research-article__body").getByText("Research context", { exact: true }).waitFor({ state: "visible" });
    if (process.env.CAPTURE_UI_SCREENSHOTS === "1") {
      await previewPage.evaluate(() => document.fonts.ready);
      await previewPage.screenshot({
        path: resolve("artifacts/screenshots/desktop-admin-article-private-preview.png"),
        fullPage: true,
        animations: "disabled",
      });
    }

    const revisedArticleTitle = "An updated, evidence-led digital asset research note";
    const updateArticleResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}`, {
      method: "PATCH",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ title: revisedArticleTitle }),
    });
    assert.equal(updateArticleResponse.status, 200, "a draft edit must append a new Article revision");
    const updatedArticle = await updateArticleResponse.json();
    assert.equal(updatedArticle.revisions.length, 2);

    const comparisonResponse = await previewPage.goto(
      localOrigin + `/admin/articles/${createdDraft.id}/revisions/1`,
      { waitUntil: "domcontentloaded", timeout: 60000 },
    );
    assert.ok(comparisonResponse?.ok(), "OWNER must be able to compare an earlier Article revision");
    assert.equal(await previewPage.getByRole("heading", { name: "Revision comparison", exact: true }).count(), 1);
    assert.equal(await previewPage.getByRole("heading", { name: draftPayload.title, exact: true }).count(), 1);
    assert.equal(await previewPage.getByRole("heading", { name: revisedArticleTitle, exact: true }).count(), 1);
    if (process.env.CAPTURE_UI_SCREENSHOTS === "1") {
      await previewPage.evaluate(() => document.fonts.ready);
      await previewPage.screenshot({
        path: resolve("artifacts/screenshots/desktop-admin-article-revision-comparison.png"),
        fullPage: true,
        animations: "disabled",
      });
    }
    previewPage.once("dialog", async (dialog) => {
      assert.equal(dialog.type(), "confirm");
      await dialog.accept();
    });
    await previewPage.getByRole("button", { name: "RESTORE REVISION 1", exact: true }).click();
    await previewPage.waitForURL((url) => url.pathname === `/admin/articles/${createdDraft.id}`, { timeout: 30000 });

    const restoredArticleResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}`, {
      headers: requestHeaders({ Cookie: cookieHeader }),
    });
    assert.equal(restoredArticleResponse.status, 200);
    const restoredArticle = await restoredArticleResponse.json();
    assert.equal(restoredArticle.title, draftPayload.title, "restoring a revision must restore its original title");
    assert.equal(restoredArticle.revisions.length, 3, "restore must append rather than overwrite a revision");
    assert.equal(restoredArticle.revisions[0].revisionNumber, 3, "the restored content must be stored as the newest revision");
    assert.equal(restoredArticle.revisions[1].revisionNumber, 2, "the intervening revision must remain immutable");
    assert.equal(restoredArticle.revisions[2].revisionNumber, 1, "the restored source revision must remain immutable");

    await previewContext.close();
  } finally {
    await previewBrowser.close();
  }
  const anonymousPreview = await fetch(localOrigin + privatePreviewPath, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.ok([302, 307].includes(anonymousPreview.status),
    "unauthenticated requests to private Article preview must redirect to Admin login");

  const injectedStatusResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ status: "PUBLISHED" }),
  });
  assert.equal(injectedStatusResponse.status, 400, "clients must not set workflow status directly");

  const submitResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/submit`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(submitResponse.status, 200);
  assert.equal((await submitResponse.json()).status, "IN_REVIEW");

  const blockedSelfApproval = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/approve`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(blockedSelfApproval.status, 409, "authors must not approve their own articles");

  const blockedReviewEdit = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ title: "Attempt to edit content while review is pending" }),
  });
  assert.equal(blockedReviewEdit.status, 409, "in-review articles must be locked for editing");

  const changeRequestResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/request-changes`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ reason: "Please substantiate the main market claim with another primary source." }),
  });
  assert.equal(changeRequestResponse.status, 200);
  const returnedDraft = await changeRequestResponse.json();
  assert.equal(returnedDraft.status, "DRAFT");
  assert.equal(returnedDraft.reviewer, null);
  assert.equal(returnedDraft.submittedAt, null);

  const updateDraftResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}`, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      title: "A carefully sourced and independently reviewed digital asset note",
      body: {
        schemaVersion: 1,
        blocks: [
          { type: "heading", level: 2, content: [{ type: "text", text: "Updated research context", marks: ["bold"] }] },
          { type: "paragraph", content: [{ type: "text", text: "The updated draft responds to reviewer feedback and retains source provenance." }] },
        ],
      },
    }),
  });
  assert.equal(updateDraftResponse.status, 200);
  const updatedDraft = await updateDraftResponse.json();
  assert.equal(updatedDraft.status, "DRAFT");
  assert.equal(updatedDraft.revisions.length, 4, "initial, edited, restored and post-feedback drafts must all remain in history");
  assert.deepEqual(
    updatedDraft.revisions.map((revision) => revision.revisionNumber),
    [4, 3, 2, 1],
    "editing after restoration must append revision 4 without mutating revisions 1–3",
  );

  const resubmitResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/submit`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(resubmitResponse.status, 200);

  const approveResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/approve`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(approveResponse.status, 200);
  assert.equal((await approveResponse.json()).status, "APPROVED");

  const publishResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/publish`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ notify: true }),
  });
  assert.equal(publishResponse.status, 200);
  assert.equal((await publishResponse.json()).status, "PUBLISHED");

  const queueDb = openDatabase();
  try {
    const changes = queueDb.prepare("SELECT eventId FROM TelegramChange WHERE entity=? AND kind='article'").all(createdDraft.id);
    assert.equal(changes.length, 1);
    assert.ok(Date.parse(changes[0].eventId));
  } finally { queueDb.close(); }

  const createArticleTranslationResponse = await fetch(
    `${localOrigin}/api/admin/articles/${createdDraft.id}/translations`,
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  const createArticleTranslationText = await createArticleTranslationResponse.text();
  assert.equal(
    createArticleTranslationResponse.status,
    201,
    "OWNER should create a separate Farsi Article draft: " + createArticleTranslationText.slice(0, 1000),
  );
  const createdArticleTranslation = JSON.parse(createArticleTranslationText);
  assert.equal(createdArticleTranslation.articleId, createdDraft.articleId);
  assert.equal(createdArticleTranslation.locale, "fa");
  assert.equal(createdArticleTranslation.status, "DRAFT");
  assert.equal(createdArticleTranslation.author.id, provisionedOwnerId);
  assert.equal(createdArticleTranslation.revisions.length, 1);
  assert.equal(createdArticleTranslation.sources.length, createdDraft.sources.length);
  assert.equal(createdArticleTranslation.title, updatedDraft.title, "the copied source-language title must match the final published version and remain an editable draft template");
  assert.match(createdArticleTranslation.slug, /-fa$/);

  const articleTranslationDetailResponse = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(articleTranslationDetailResponse.status, 200);
  const articleTranslationDetail = await articleTranslationDetailResponse.json();
  assert.deepEqual(
    articleTranslationDetail.translations.map((translation) => translation.locale),
    ["en", "fa"],
    "the Article detail API should expose both visible language records",
  );
  assert.equal(articleTranslationDetail.translations.find((translation) => translation.id === createdArticleTranslation.id).status, "DRAFT");

  const articleTranslationDetailPage = await fetch(
    `${localOrigin}/admin/articles/${createdArticleTranslation.id}`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(articleTranslationDetailPage.status, 200);
  const articleTranslationDetailHtml = await articleTranslationDetailPage.text();
  assert.match(articleTranslationDetailHtml, /LANGUAGE VERSIONS/);
  assert.match(articleTranslationDetailHtml, /Translation draft template/);

  const duplicateArticleTranslation = await fetch(
    `${localOrigin}/api/admin/articles/${createdDraft.id}/translations`,
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  assert.equal(duplicateArticleTranslation.status, 409, "an Article can have only one translation per locale");

  const anonymousArticleTranslation = await fetch(
    `${localOrigin}/api/admin/articles/${createdDraft.id}/translations`,
    {
      method: "POST",
      headers: requestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  assert.equal(anonymousArticleTranslation.status, 401, "Article translation creation must require an Admin session");

  const forgedOriginSubmit = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}/submit`,
    {
      method: "POST",
      headers: { Cookie: cookieHeader, Origin: "https://attacker.example" },
    },
  );
  assert.equal(forgedOriginSubmit.status, 403, "bodyless Admin actions must reject an untrusted Origin");
  assert.equal((await forgedOriginSubmit.json()).error, "UNTRUSTED_ORIGIN");

  const draftAfterForgedOrigin = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal((await draftAfterForgedOrigin.json()).status, "DRAFT",
    "a forged-origin submit must not change the Article workflow state");

  const forgedOriginPatch = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}`,
    {
      method: "PATCH",
      headers: {
        Cookie: cookieHeader,
        Origin: "https://attacker.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: "Forged origin must not save" }),
    },
  );
  assert.equal(forgedOriginPatch.status, 403, "JSON Admin writes must reject an untrusted Origin");

  const articleAfterForgedPatch = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal((await articleAfterForgedPatch.json()).title, createdArticleTranslation.title,
    "a forged-origin update must not change the Article draft");

  const sameSiteSubmit = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}/submit`,
    {
      method: "POST",
      headers: {
        Cookie: cookieHeader,
        Origin: appUrl,
        "Sec-Fetch-Site": "same-site",
      },
    },
  );
  assert.equal(sameSiteSubmit.status, 403, "same-site cross-origin Admin requests must be rejected");

  const draftAfterSameSite = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal((await draftAfterSameSite.json()).status, "DRAFT",
    "a same-site cross-origin submit must not change the Article workflow state");

  const submitArticleTranslationResponse = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}/submit`,
    { method: "POST", headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(submitArticleTranslationResponse.status, 200);
  assert.equal((await submitArticleTranslationResponse.json()).status, "IN_REVIEW");
  const blockSelfApproveArticleTranslation = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}/approve`,
    { method: "POST", headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(blockSelfApproveArticleTranslation.status, 409, "a translation author cannot approve their own locale draft");
  const returnArticleTranslationForChanges = await fetch(
    `${localOrigin}/api/admin/articles/${createdArticleTranslation.id}/request-changes`,
    {
      method: "POST",
      headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ reason: "Translate the copied source-language text and verify all local terminology." }),
    },
  );
  assert.equal(returnArticleTranslationForChanges.status, 200);
  assert.equal((await returnArticleTranslationForChanges.json()).status, "DRAFT");

  const articleAudit = openDatabase();
  try {
    const translationEvent = articleAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("ArticleTranslation", createdArticleTranslation.id, "ARTICLE_TRANSLATION_DRAFT_CREATED");
    assert.ok(translationEvent, "Article translation creation must be audited");
    const translationMetadata = JSON.parse(translationEvent.metadata);
    assert.equal(translationMetadata.sourceTranslationId, createdDraft.id);
    assert.equal(translationMetadata.sourceLocale, "en");
    assert.equal(translationMetadata.targetLocale, "fa");

    const events = articleAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("ArticleTranslation", createdDraft.id).map((event) => event.action);
    for (const action of [
      "ARTICLE_DRAFT_CREATED",
      "ARTICLE_SUBMITTED_FOR_REVIEW",
      "ARTICLE_CHANGES_REQUESTED",
      "ARTICLE_DRAFT_UPDATED",
      "ARTICLE_DRAFT_RESTORED",
      "ARTICLE_APPROVED",
      "ARTICLE_PUBLISHED",
    ]) {
      assert.ok(events.includes(action), `missing audit event ${action}: ${JSON.stringify(events)}`);
    }
    const articleRevisionRows = articleAudit.prepare(
      'SELECT "revisionNumber" FROM "ArticleTranslationRevision" WHERE "translationId"=? ORDER BY "revisionNumber" ASC',
    ).all(createdDraft.id);
    assert.deepEqual(
      articleRevisionRows.map((revision) => revision.revisionNumber),
      [1, 2, 3, 4],
      "restore and subsequent post-review edits must append revisions without changing historical snapshots",
    );
  } finally {
    articleAudit.close();
  }

  const anonymousProjects = await fetch(localOrigin + "/api/admin/projects", {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousProjects.status, 401, "private project APIs must require a session");

  const projectPayload = {
    locale: "en",
    slug: "ci-project-workflow-coverage",
    name: "CI Project Workflow Coverage",
    summary: "A project profile created by CI to verify trusted review, public disclosure and archival behavior.",
    thesis: "This research thesis documents the project's stated purpose, evidence requirements, adoption assumptions, and the limitations that could invalidate the analysis.",
    risks: [
      "Adoption may remain limited compared with established alternatives.",
      "Delivery milestones may be delayed or fail to produce verifiable usage.",
    ],
    catalysts: ["A documented product release may provide evidence of increased utility."],
    seoTitle: "CI project workflow verification",
    seoDescription: "A test-only project used to verify editorial publication controls.",
    sourceReferenceIds: [],
    opportunity: {
      opportunityType: "TOKEN",
      symbol: "CITEST",
      chainId: "ci:testnet",
      contractAddress: "ci_mock_" + randomBytes(10).toString("hex"),
      dexUrl: null,
      websiteUrl: null,
      twitterUrl: null,
      telegramUrl: null,
    },
  };

  const createProjectResponse = await fetch(localOrigin + "/api/admin/projects", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify(projectPayload),
  });
  const createProjectText = await createProjectResponse.text();
  assert.equal(
    createProjectResponse.status,
    201,
    "OWNER should create project draft: " + createProjectText.slice(0, 1000),
  );
  const createdProject = JSON.parse(createProjectText);
  assert.equal(createdProject.status, "DRAFT");
  await checkWorkspace(localOrigin, host, cookieHeader, [
    `/admin/projects/${createdProject.id}`,
    `/admin/projects/${createdProject.id}/edit`,
    `/admin/projects/${createdProject.id}/preview`,
    `/admin/projects/${createdProject.id}/revisions/1`,
    `/admin/projects/${createdProject.id}/updates/new`,
  ]);
  assert.equal(createdProject.author.id, provisionedOwnerId);
  assert.equal(createdProject.revisions.length, 1);

  const privateProjectPreview = await fetch(localOrigin + `/admin/projects/${createdProject.id}/preview`, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(privateProjectPreview.status, 200, "an authorized admin must be able to preview an unpublished Opportunity");
  const privateProjectPreviewHtml = await privateProjectPreview.text();
  assert.ok(privateProjectPreviewHtml.includes("PRIVATE PREVIEW"), "private Opportunity preview must be visibly marked as unpublished");
  assert.ok(privateProjectPreviewHtml.includes(createdProject.name), "private Opportunity preview must render the draft title");
  assert.match(privateProjectPreviewHtml, /noindex|robots/i, "private Opportunity preview must carry non-indexing metadata");

  const anonymousProjectPreview = await fetch(localOrigin + `/admin/projects/${createdProject.id}/preview`, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousProjectPreview.status, 307, "private Opportunity preview must require an admin session");

  const draftProjectPublicResponse = await fetch(localOrigin + "/projects/" + createdProject.slug, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(draftProjectPublicResponse.status, 404, "draft projects must not be publicly accessible");

  const projectStatusInjection = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ status: "PUBLISHED" }),
  });
  assert.equal(projectStatusInjection.status, 400, "project lifecycle fields must not be client writable");

  const createProjectUpdateSourceResponse = await fetch(localOrigin + "/api/admin/sources", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      canonicalUrl: "https://example.com/ci-project-update-" + randomBytes(12).toString("hex"),
      title: "CI Update Source Reference",
      publisher: "MEMELAND CI",
    }),
  });
  const createProjectUpdateSourceText = await createProjectUpdateSourceResponse.text();
  assert.equal(
    createProjectUpdateSourceResponse.status,
    201,
    "OWNER should register an Update evidence source: " + createProjectUpdateSourceText.slice(0, 1000),
  );
  const projectUpdateSource = JSON.parse(createProjectUpdateSourceText);

  const projectUpdatePayload = {
    projectTranslationId: createdProject.id,
    title: "CI verified milestone update before project publication",
    body: {
      schemaVersion: 1,
      blocks: [
        { type: "paragraph", content: [{ type: "text", text: "This update exists to verify review gates and must remain private until its parent project is published." }] },
      ],
    },
  };
  const createProjectUpdateResponse = await fetch(localOrigin + "/api/admin/project-updates", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify(projectUpdatePayload),
  });
  const createProjectUpdateText = await createProjectUpdateResponse.text();
  assert.equal(
    createProjectUpdateResponse.status,
    201,
    "project author should create update draft: " + createProjectUpdateText.slice(0, 1000),
  );
  const createdProjectUpdate = JSON.parse(createProjectUpdateText);
  assert.equal(createdProjectUpdate.status, "DRAFT");
  await checkWorkspace(localOrigin, host, cookieHeader, [
    `/admin/project-updates/${createdProjectUpdate.id}`,
    `/admin/project-updates/${createdProjectUpdate.id}/edit`,
    `/admin/project-updates/${createdProjectUpdate.id}/preview`,
    `/admin/project-updates/${createdProjectUpdate.id}/revisions/1`,
    `/admin/project-updates`,
  ]);
  assert.equal(createdProjectUpdate.author.id, provisionedOwnerId);
  assert.equal(createdProjectUpdate.revisions.length, 1);

  const submitWithoutEvidence = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(submitWithoutEvidence.status, 409, "an Update without its own source must not enter review");

  const attachUpdateEvidence = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ sourceReferenceIds: [projectUpdateSource.id] }),
  });
  assert.equal(attachUpdateEvidence.status, 200);
  const evidenceAttachedUpdate = await attachUpdateEvidence.json();
  assert.equal(evidenceAttachedUpdate.sourceReferenceIds.length, 1);
  assert.equal(evidenceAttachedUpdate.sources[0].id, projectUpdateSource.id);

  const submitProjectUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(submitProjectUpdate.status, 200);
  assert.equal((await submitProjectUpdate.json()).status, "IN_REVIEW");

  const projectUpdateChanges = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/request-changes", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ reason: "Please add one verifiable milestone and clarify the evidence boundary." }),
  });
  assert.equal(projectUpdateChanges.status, 200);
  assert.equal((await projectUpdateChanges.json()).status, "DRAFT");

  const reviseProjectUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      title: "CI verified milestone update with evidence boundary",
      body: {
        schemaVersion: 1,
        blocks: [
          { type: "paragraph", content: [{ type: "text", text: "The revised update records a specific milestone and clearly states that the evidence is limited to this test environment." }] },
        ],
      },
    }),
  });
  assert.equal(reviseProjectUpdate.status, 200);
  const revisedProjectUpdate = await reviseProjectUpdate.json();
  assert.equal(revisedProjectUpdate.revisions.length, 3);

  const resubmitProjectUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(resubmitProjectUpdate.status, 200);

  const selfApproveProjectUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(selfApproveProjectUpdate.status, 409, "project update authors must not approve their own work");

  const approveProjectUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(approveProjectUpdate.status, 200);
  assert.equal((await approveProjectUpdate.json()).status, "APPROVED");

  const prematurePublishUpdate = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/publish", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(prematurePublishUpdate.status, 409, "updates must not publish before their parent project");

  const submitProject = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(submitProject.status, 200);
  assert.equal((await submitProject.json()).status, "IN_REVIEW");

  const projectChanges = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/request-changes", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ reason: "Clarify the main risk and narrow the thesis to the cited evidence." }),
  });
  assert.equal(projectChanges.status, 200);
  assert.equal((await projectChanges.json()).status, "DRAFT");

  const reviseProject = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id, {
    method: "PATCH",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      thesis: "The revised research thesis documents the project's purpose, evidence requirements, adoption assumptions, and explicit limitations that could invalidate the analysis.",
      risks: [
        "Adoption may remain limited compared with established alternatives.",
        "Delivery milestones may be delayed or fail to produce verifiable usage.",
        "A regulatory change may materially alter the project's operating environment.",
      ],
    }),
  });
  assert.equal(reviseProject.status, 200);
  const revisedProject = await reviseProject.json();
  assert.equal(revisedProject.revisions.length, 2);

  const anonymousProjectRevision = await fetch(
    localOrigin + "/admin/projects/" + createdProject.id + "/revisions/1",
    { headers: requestHeaders(), redirect: "manual" },
  );
  assert.equal(anonymousProjectRevision.status, 307, "private Opportunity revision comparison must redirect anonymous visitors");

  const anonymousProjectRestore = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/restore", {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ revisionNumber: 1 }),
  });
  assert.equal(anonymousProjectRestore.status, 401, "private Opportunity revision restore must require an Admin session");

  const compareProjectRevision = await fetch(
    localOrigin + "/admin/projects/" + createdProject.id + "/revisions/1",
    {
      headers: requestHeaders({ Cookie: cookieHeader }),
      redirect: "manual",
    },
  );
  assert.equal(compareProjectRevision.status, 200, "authorized Admin should compare a private Opportunity revision");
  const compareProjectRevisionHtml = await compareProjectRevision.text();
  assert.match(compareProjectRevisionHtml, /Project revision comparison/);
  assert.match(compareProjectRevisionHtml, /This research thesis documents the project's stated purpose/);
  assert.match(compareProjectRevisionHtml, /The revised research thesis documents the project's purpose/);
  assert.match(compareProjectRevisionHtml, /RESTORE REVISION 1/);
  assert.match(compareProjectRevisionHtml, /noindex/);

  const restoreProjectRevision = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/restore", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ revisionNumber: 1 }),
  });
  const restoredProjectRevisionText = await restoreProjectRevision.text();
  assert.equal(
    restoreProjectRevision.status,
    200,
    "OWNER should restore an Opportunity revision as a new immutable revision: " + restoredProjectRevisionText.slice(0, 1000),
  );
  const restoredProject = JSON.parse(restoredProjectRevisionText);
  assert.equal(restoredProject.thesis, projectPayload.thesis);
  assert.deepEqual(restoredProject.risks, projectPayload.risks);
  assert.equal(restoredProject.revisions.length, 3);

  const resubmitProject = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(resubmitProject.status, 200);

  const selfApproveProject = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(selfApproveProject.status, 409, "project authors must not approve their own work");

  const approveProjectResponse = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(approveProjectResponse.status, 200);
  assert.equal((await approveProjectResponse.json()).status, "APPROVED");

  const publishProjectResponse = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/publish", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(publishProjectResponse.status, 200);
  assert.equal((await publishProjectResponse.json()).status, "PUBLISHED");

  const createProjectTranslationResponse = await fetch(
    localOrigin + "/api/admin/projects/" + createdProject.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  const createProjectTranslationText = await createProjectTranslationResponse.text();
  assert.equal(
    createProjectTranslationResponse.status,
    201,
    "OWNER should create a separate Farsi Opportunity draft: " + createProjectTranslationText.slice(0, 1000),
  );
  const createdProjectTranslation = JSON.parse(createProjectTranslationText);
  assert.equal(createdProjectTranslation.projectId, createdProject.projectId);
  assert.equal(createdProjectTranslation.locale, "fa");
  assert.equal(createdProjectTranslation.status, "DRAFT");
  assert.equal(createdProjectTranslation.author.id, provisionedOwnerId);
  assert.equal(createdProjectTranslation.revisions.length, 1);
  assert.equal(createdProjectTranslation.sources.length, createdProject.sources.length);
  assert.equal(createdProjectTranslation.name, createdProject.name, "the copied source-language name must be visibly treated as an editable draft template");
  assert.deepEqual(createdProjectTranslation.opportunity, createdProject.opportunity);
  assert.match(createdProjectTranslation.slug, /-fa$/);

  const projectTranslationDetailResponse = await fetch(
    localOrigin + "/api/admin/projects/" + createdProjectTranslation.id,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(projectTranslationDetailResponse.status, 200);
  const projectTranslationDetail = await projectTranslationDetailResponse.json();
  assert.deepEqual(
    projectTranslationDetail.translations.map((translation) => translation.locale),
    ["en", "fa"],
    "the Opportunity detail API should expose both visible language records",
  );
  assert.equal(projectTranslationDetail.translations.find((translation) => translation.id === createdProjectTranslation.id).status, "DRAFT");

  const projectTranslationDetailPage = await fetch(
    localOrigin + "/admin/projects/" + createdProjectTranslation.id,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(projectTranslationDetailPage.status, 200);
  const projectTranslationDetailHtml = await projectTranslationDetailPage.text();
  assert.match(projectTranslationDetailHtml, /LANGUAGE VERSIONS/);
  assert.match(projectTranslationDetailHtml, /Translation draft template/);

  const duplicateProjectTranslation = await fetch(
    localOrigin + "/api/admin/projects/" + createdProject.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  assert.equal(duplicateProjectTranslation.status, 409, "an Opportunity can have only one translation per locale");

  const anonymousProjectTranslation = await fetch(
    localOrigin + "/api/admin/projects/" + createdProject.id + "/translations",
    {
      method: "POST",
      headers: requestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ locale: "fa" }),
    },
  );
  assert.equal(anonymousProjectTranslation.status, 401, "Opportunity translation creation must require an Admin session");

  const submitProjectTranslationResponse = await fetch(
    localOrigin + "/api/admin/projects/" + createdProjectTranslation.id + "/submit",
    { method: "POST", headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(submitProjectTranslationResponse.status, 200);
  assert.equal((await submitProjectTranslationResponse.json()).status, "IN_REVIEW");
  const blockSelfApproveProjectTranslation = await fetch(
    localOrigin + "/api/admin/projects/" + createdProjectTranslation.id + "/approve",
    { method: "POST", headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(blockSelfApproveProjectTranslation.status, 409, "a translation author cannot approve their own locale draft");
  const returnProjectTranslationForChanges = await fetch(
    localOrigin + "/api/admin/projects/" + createdProjectTranslation.id + "/request-changes",
    {
      method: "POST",
      headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
      body: JSON.stringify({ reason: "Translate the copied source-language content and verify local terminology and disclosure language." }),
    },
  );
  assert.equal(returnProjectTranslationForChanges.status, 200);
  assert.equal((await returnProjectTranslationForChanges.json()).status, "DRAFT");

  const restorePublishedProject = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/restore", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ revisionNumber: 1 }),
  });
  assert.equal(restorePublishedProject.status, 409, "published Opportunities must not bypass the editorial correction workflow through revision restore");

  const publicProjectResponse = await fetch(localOrigin + "/projects/" + createdProject.slug, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(publicProjectResponse.status, 200, "published project should become publicly available");
  const publicProjectHtml = await publicProjectResponse.text();
  assert.match(publicProjectHtml, /CI Project Workflow Coverage/);

  const publishProjectUpdateResponse = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/publish", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(publishProjectUpdateResponse.status, 200);
  assert.equal((await publishProjectUpdateResponse.json()).status, "PUBLISHED");

  const publicProjectWithUpdate = await fetch(localOrigin + "/projects/" + createdProject.slug, {
    headers: requestHeaders(),
  });
  assert.equal(publicProjectWithUpdate.status, 200);
  const publicProjectWithUpdateHtml = await publicProjectWithUpdate.text();
  assert.match(publicProjectWithUpdateHtml, /CI verified milestone update with evidence boundary/);
  assert.match(publicProjectWithUpdateHtml, /revised update records a specific milestone/);
  assert.match(publicProjectWithUpdateHtml, /CI Update Source Reference/);

  // Test-only Call fixture stored only in the isolated CI SQLite database.
  const callSlug = "ci-browser-setup-" + randomBytes(8).toString("hex");
  const createCallResponse = await fetch(localOrigin + "/api/admin/calls", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      projectId: createdProject.projectId,
      setupNumber: 1,
      slug: callSlug,
      deliveryType: "PERSONAL_ANALYSIS",
      horizon: "MID_TERM",
      visibility: "PUBLIC",
      title: "CI Browser QA · Published Call Detail",
      thesis: "This test-only Call record exists solely to exercise the published Call detail interface in Chromium. It does not represent a market recommendation, a live token setup or a performance claim.",
      entryMin: "0.001",
      entryMax: "0.0012",
      quoteSymbol: "USDC",
      targetLevels: [
        { label: "Target 1", price: "0.0015" },
        { label: "Target 2", price: "0.002" },
      ],
      invalidationPrice: "0.0008",
      invalidationRule: "This test-only setup is invalidated when the test fixture closes below 0.0008 USDC.",
      riskLevel: "HIGH",
      sourceReferenceIds: [projectUpdateSource.id],
    }),
  });
  const createCallText = await createCallResponse.text();
  assert.equal(createCallResponse.status, 201, "OWNER should create the test Call draft: " + createCallText.slice(0, 1000));
  const createdCall = JSON.parse(createCallText);
  assert.equal(createdCall.status, "DRAFT");
  await checkWorkspace(localOrigin, host, cookieHeader, [
    `/admin/calls/${createdCall.id}/edit`,
  ]);
  assert.equal(createdCall.visibility, "PUBLIC");
  assert.equal(createdCall.projectId, createdProject.projectId);
  assert.equal(createdCall.sources.length, 1);

  const submitCallResponse = await fetch(localOrigin + "/api/admin/calls/" + createdCall.id + "/submit", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(submitCallResponse.status, 200);
  assert.equal((await submitCallResponse.json()).status, "IN_REVIEW");

  const selfApproveCallResponse = await fetch(localOrigin + "/api/admin/calls/" + createdCall.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader }),
  });
  assert.equal(selfApproveCallResponse.status, 409, "Call authors must not approve their own setup");

  const approveCallResponse = await fetch(localOrigin + "/api/admin/calls/" + createdCall.id + "/approve", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(approveCallResponse.status, 200);
  assert.equal((await approveCallResponse.json()).status, "APPROVED");

  const publishCallResponse = await fetch(localOrigin + "/api/admin/calls/" + createdCall.id + "/publish", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(publishCallResponse.status, 200);
  const publishedCall = await publishCallResponse.json();
  assert.equal(publishedCall.status, "PUBLISHED");
  assert.notEqual(publishedCall.reviewer.id, publishedCall.author.id);

  const appendCallEventResponse = await fetch(localOrigin + "/api/admin/calls/" + createdCall.id + "/events", {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({
      eventType: "COMMENTARY",
      body: {
        schemaVersion: 1,
        blocks: [{
          type: "paragraph",
          content: [{
            type: "text",
            text: "CI browser smoke commentary verifies the append-only Call activity timeline.",
          }],
        }],
      },
    }),
  });
  assert.equal(appendCallEventResponse.status, 201, "published Calls must accept append-only events");
  const callWithEvent = await appendCallEventResponse.json();
  assert.equal(callWithEvent.events.length, 1);
  assert.equal(callWithEvent.events[0].eventType, "COMMENTARY");

  const publicCallResponse = await fetch(localOrigin + "/calls/" + callSlug, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(publicCallResponse.status, 200, "published public Call must be readable without member authentication");
  const publicCallHtml = await publicCallResponse.text();
  assert.match(publicCallHtml, /CI Browser QA/);
  assert.match(publicCallHtml, /CI browser smoke commentary/);
  assert.match(publicCallHtml, /Target 1/);
  assert.match(publicCallHtml, /CI Update Source Reference/);


  const screenshotSessionsDatabase = openDatabase();
  let screenshotTeamAdminId = "";
  try {
    const reviewerAdmin = screenshotSessionsDatabase.prepare(
      'SELECT "id" FROM "AdminUser" WHERE lower("email")=lower(?)',
    ).get(reviewerEmail);
    assert.ok(reviewerAdmin, "the CI Reviewer account must exist for session screenshots");
    screenshotTeamAdminId = reviewerAdmin.id;
  } finally {
    screenshotSessionsDatabase.close();
  }

  await checkWorkspace(localOrigin, host, cookieHeader, [
    "/admin", "/admin/articles", "/admin/articles/new", "/admin/articles/categories",
    "/admin/projects", "/admin/projects/new", "/admin/calls", "/admin/calls/new",
    `/admin/calls/${createdCall.id}`, "/admin/sources", "/admin/performance", "/admin/audit",
    "/admin/team", "/admin/members", `/admin/team/${screenshotTeamAdminId}/sessions`,
    `/admin/performance/${performanceRecordId}`,
  ]);
  await capturePublicScreenshots({
    projectSlug: createdProject.slug,
    articleSlug: createdDraft.slug,
    callSlug,
    callId: createdCall.id,
    projectId: createdProject.projectId,
    projectTranslationId: createdProject.id,
    performanceRecordId,
    cookieHeader,
    reviewerCookieHeader,
    teamAdminId: screenshotTeamAdminId,
  });

  const archiveResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/archive`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(archiveResponse.status, 200);
  assert.equal((await archiveResponse.json()).status, "ARCHIVED");
  const articleArchiveAudit = openDatabase();
  try {
    const archivedEvent = articleArchiveAudit.prepare(
      'SELECT COUNT(*) AS count FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=?',
    ).get("ArticleTranslation", createdDraft.id, "ARTICLE_ARCHIVED");
    assert.equal(archivedEvent.count, 1, "Article archival must still produce its append-only audit event");
  } finally {
    articleArchiveAudit.close();
  }

  const matchingUpdatesSearch = await fetch(
    localOrigin + "/updates?q=" + encodeURIComponent("CI Project Workflow Coverage"),
  );
  assert.equal(matchingUpdatesSearch.status, 200);
  const matchingUpdatesHtml = await matchingUpdatesSearch.text();
  assert.match(matchingUpdatesHtml, /CI verified milestone update with evidence boundary/);

  const emptyUpdatesSearch = await fetch(
    localOrigin + "/updates?q=" + encodeURIComponent("No Such CI Opportunity"),
  );
  assert.equal(emptyUpdatesSearch.status, 200);
  const emptyUpdatesSearchHtml = await emptyUpdatesSearch.text();
  assert.match(emptyUpdatesSearchHtml, /با این عبارت چیزی پیدا نشد/);
  assert.doesNotMatch(emptyUpdatesSearchHtml, /CI verified milestone update with evidence boundary/);

  const emptyEnglishUpdatesSearch = await fetch(
    localOrigin + "/en/updates?q=" + encodeURIComponent("No Such CI Opportunity"),
  );
  assert.equal(emptyEnglishUpdatesSearch.status, 200);
  const emptyEnglishUpdatesSearchHtml = await emptyEnglishUpdatesSearch.text();
  assert.match(emptyEnglishUpdatesSearchHtml, /No updates match this search/);
  assert.doesNotMatch(emptyEnglishUpdatesSearchHtml, /CI verified milestone update with evidence boundary/);

  const archiveProjectUpdateResponse = await fetch(localOrigin + "/api/admin/project-updates/" + createdProjectUpdate.id + "/archive", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(archiveProjectUpdateResponse.status, 200);
  assert.equal((await archiveProjectUpdateResponse.json()).status, "ARCHIVED");

  const publicProjectWithoutArchivedUpdate = await fetch(localOrigin + "/projects/" + createdProject.slug, {
    headers: requestHeaders(),
  });
  const publicProjectWithoutArchivedUpdateHtml = await publicProjectWithoutArchivedUpdate.text();
  assert.equal(publicProjectWithoutArchivedUpdate.status, 200);
  assert.doesNotMatch(publicProjectWithoutArchivedUpdateHtml, /CI verified milestone update with evidence boundary/);

  const archiveProjectResponse = await fetch(localOrigin + "/api/admin/projects/" + createdProject.id + "/archive", {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(archiveProjectResponse.status, 200);
  assert.equal((await archiveProjectResponse.json()).status, "ARCHIVED");

  const archivedProjectPublicResponse = await fetch(localOrigin + "/projects/" + createdProject.slug, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(archivedProjectPublicResponse.status, 404, "archived projects must disappear from public detail routes");

  const projectAudit = openDatabase();
  try {
    const projectTranslationEvent = projectAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("ProjectTranslation", createdProjectTranslation.id, "PROJECT_TRANSLATION_DRAFT_CREATED");
    assert.ok(projectTranslationEvent, "Opportunity translation creation must be audited");
    const projectTranslationMetadata = JSON.parse(projectTranslationEvent.metadata);
    assert.equal(projectTranslationMetadata.sourceTranslationId, createdProject.id);
    assert.equal(projectTranslationMetadata.sourceLocale, "en");
    assert.equal(projectTranslationMetadata.targetLocale, "fa");

    const sourceCorrectionEvent = projectAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("SourceReference", articleSourceId, "SOURCE_REFERENCE_UPDATED");
    assert.ok(sourceCorrectionEvent, "Source metadata correction must append an audit event");
    const sourceCorrectionAudit = JSON.parse(sourceCorrectionEvent.metadata);
    assert.deepEqual(sourceCorrectionAudit.changedFields, ["title", "publisher", "publishedAt"]);
    assert.equal(sourceCorrectionAudit.before.title, "Independent primary source");
    assert.equal(sourceCorrectionAudit.after.title, "Corrected primary research source");
    assert.equal(sourceCorrectionAudit.before.publisher, "Research Institute");
    assert.equal(sourceCorrectionAudit.after.publisher, "Corrected Research Institute");

    const projectEvents = projectAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("ProjectTranslation", createdProject.id).map((event) => event.action);
    for (const action of [
      "PROJECT_DRAFT_CREATED",
      "PROJECT_SUBMITTED_FOR_REVIEW",
      "PROJECT_CHANGES_REQUESTED",
      "PROJECT_DRAFT_UPDATED",
      "PROJECT_DRAFT_RESTORED",
      "PROJECT_APPROVED",
      "PROJECT_PUBLISHED",
      "PROJECT_ARCHIVED",
    ]) {
      assert.ok(projectEvents.includes(action), "missing project audit event " + action + ": " + JSON.stringify(projectEvents));
    }

    const updateEvents = projectAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("ProjectUpdateTranslation", createdProjectUpdate.id).map((event) => event.action);
    for (const action of [
      "PROJECT_UPDATE_DRAFT_CREATED",
      "PROJECT_UPDATE_SUBMITTED_FOR_REVIEW",
      "PROJECT_UPDATE_CHANGES_REQUESTED",
      "PROJECT_UPDATE_DRAFT_UPDATED",
      "PROJECT_UPDATE_APPROVED",
      "PROJECT_UPDATE_PUBLISHED",
      "PROJECT_UPDATE_ARCHIVED",
    ]) {
      assert.ok(updateEvents.includes(action), "missing project update audit event " + action + ": " + JSON.stringify(updateEvents));
    }

    const browserUpdateRestoreEvent = projectAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("ProjectUpdateTranslation", "PROJECT_UPDATE_DRAFT_RESTORED");
    assert.ok(browserUpdateRestoreEvent, "browser-created Opportunity Update restore must append an audit event");
    const browserUpdateRestoreMetadata = JSON.parse(browserUpdateRestoreEvent.metadata);
    assert.equal(browserUpdateRestoreMetadata.revisionNumber, 3, "the Update restore event must identify the newly appended revision");
    assert.equal(browserUpdateRestoreMetadata.restoredFromRevision, 1, "the Update restore event must identify its historical source revision");

    const projectRestoreEvent = projectAudit.prepare(
      'SELECT "metadata" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=? AND "action"=? ORDER BY "occurredAt" DESC LIMIT 1',
    ).get("ProjectTranslation", createdProject.id, "PROJECT_DRAFT_RESTORED");
    assert.ok(projectRestoreEvent, "Opportunity restore must append an audit event");
    const projectRestoreMetadata = JSON.parse(projectRestoreEvent.metadata);
    assert.equal(projectRestoreMetadata.revisionNumber, 3, "the Opportunity restore event must identify the newly appended revision");
    assert.equal(projectRestoreMetadata.restoredFromRevision, 1, "the Opportunity restore event must identify its historical source revision");

    const projectRevisionRows = projectAudit.prepare(
      'SELECT "revisionNumber", "snapshot" FROM "ProjectTranslationRevision" WHERE "translationId"=? ORDER BY "revisionNumber" ASC',
    ).all(createdProject.id);
    assert.deepEqual(projectRevisionRows.map((revision) => revision.revisionNumber), [1, 2, 3]);
    const projectSnapshots = projectRevisionRows.map((revision) => JSON.parse(revision.snapshot));
    assert.equal(projectSnapshots[0].thesis, projectPayload.thesis, "revision 1 must remain byte-for-byte historical content");
    assert.equal(projectSnapshots[1].thesis, "The revised research thesis documents the project's purpose, evidence requirements, adoption assumptions, and explicit limitations that could invalidate the analysis.", "revision 2 must remain unchanged after restoring revision 1");
    assert.equal(projectSnapshots[2].thesis, projectPayload.thesis, "restore must append a new snapshot copied from revision 1");

    assert.equal(
      projectAudit.prepare('SELECT COUNT(*) AS count FROM "ProjectTranslationRevision" WHERE "translationId"=?').get(createdProject.id).count,
      3,
    );
    assert.equal(
      projectAudit.prepare('SELECT COUNT(*) AS count FROM "ProjectUpdateTranslationRevision" WHERE "translationId"=?').get(createdProjectUpdate.id).count,
      3,
    );
    assert.equal(
      projectAudit.prepare('SELECT COUNT(*) AS count FROM "ProjectUpdateTranslationSource" WHERE "translationId"=?').get(createdProjectUpdate.id).count,
      1,
    );
  } finally {
    projectAudit.close();
  }

  // End-to-end member provisioning, email OTP delivery/verification and immediate entitlement revocation.
  const memberEmail = `ci-member-${randomBytes(8).toString("hex")}@memeland.test`;
  const memberDisplayName = "CI OTP Member";
  const memberExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const prematureGrantResponse = await fetch(`${localOrigin}/api/admin/members`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ email: memberEmail, expiresAt: memberExpiry }),
  });
  assert.equal(prematureGrantResponse.status, 404, "VIP must not create an uninvited member account");
  const preInviteDatabase = openDatabase();
  try {
    const count = preInviteDatabase.prepare('SELECT COUNT(*) AS count FROM "MemberUser" WHERE "email"=?').get(memberEmail).count;
    assert.equal(count, 0, "a rejected VIP grant must not implicitly create a member");
  } finally {
    preInviteDatabase.close();
  }

  const inviteMemberResponse = await fetch(`${localOrigin}/api/admin/members/invite`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ email: memberEmail, displayName: memberDisplayName }),
  });
  const inviteMemberText = await inviteMemberResponse.text();
  assert.equal(
    inviteMemberResponse.status,
    201,
    "OWNER must provision an invited member without VIP: " + inviteMemberText.slice(0, 1000),
  );
  const invitedMember = JSON.parse(inviteMemberText);
  assert.equal(invitedMember.email, memberEmail);
  assert.equal(invitedMember.alphaPlusStatus, "NONE", "invitation must not grant VIP automatically");

  const grantMemberResponse = await fetch(`${localOrigin}/api/admin/members`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: JSON.stringify({ email: memberEmail, expiresAt: memberExpiry }),
  });
  const grantMemberText = await grantMemberResponse.text();
  assert.equal(
    grantMemberResponse.status,
    201,
    "OWNER must grant Alpha Plus only after invitation: " + grantMemberText.slice(0, 1000),
  );
  const provisionedMember = JSON.parse(grantMemberText);
  assert.equal(provisionedMember.email, memberEmail);
  assert.equal(provisionedMember.alphaPlusStatus, "ACTIVE");
  assert.equal(provisionedMember.alphaPlusExpiresAt, memberExpiry);

  await captureAdminMemberDirectoryScreenshots({
    cookieHeader,
    memberEmail,
    expectedAlphaPlus: "ACTIVE",
    screenshotState: "alpha-plus-active",
  });

  const filteredMemberDirectoryResponse = await fetch(
    `${localOrigin}/api/admin/members?q=${encodeURIComponent(memberEmail)}&status=ACTIVE&alphaPlus=ACTIVE&page=1&pageSize=5`,
    { headers: requestHeaders({ Cookie: cookieHeader }) },
  );
  assert.equal(filteredMemberDirectoryResponse.status, 200, "OWNER member directory filters must be available through the authenticated API");
  const filteredMemberDirectory = await filteredMemberDirectoryResponse.json();
  assert.equal(filteredMemberDirectory.totalCount, 1, "search and status filters must isolate the invited member");
  assert.equal(filteredMemberDirectory.items.length, 1);
  assert.equal(filteredMemberDirectory.items[0].email, memberEmail);
  assert.equal(filteredMemberDirectory.items[0].alphaPlusStatus, "ACTIVE");
  assert.equal(filteredMemberDirectory.hasMore, false);


  const inviteAudit = openDatabase();
  try {
    const invitedEvent = inviteAudit.prepare(
      'SELECT COUNT(*) AS count FROM "AuditEvent" WHERE "targetId"=? AND "action"=?',
    ).get(invitedMember.id, "MEMBER_INVITED");
    assert.equal(invitedEvent.count, 1, "invitation must be recorded before VIP grant");
  } finally {
    inviteAudit.close();
  }

  const anonymousMemberAdminApi = await fetch(`${localOrigin}/api/admin/members`, {
    headers: requestHeaders(),
    redirect: "manual",
  });
  assert.equal(anonymousMemberAdminApi.status, 401, "member management API must reject anonymous requests");

  const unapprovedEmail = `not-approved-${randomBytes(6).toString("hex")}@memeland.test`;
  const unknownOtpResponse = await fetch(`${localOrigin}/api/member-auth/email-otp/send-verification-otp`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email: unapprovedEmail, type: "sign-in" }),
  });
  assert.equal(unknownOtpResponse.status, 200, "unknown member emails should receive a non-enumerating success response");
  await assert.rejects(readFile(memberOtpCaptureFile), { code: "ENOENT" }, "unknown addresses must not trigger an email");

  await captureMemberOtpStepScreenshots({ memberEmail });
  if (!process.env.PLAYWRIGHT_MODULE_PATH) {
    const sendOtpResponse = await fetch(`${localOrigin}/api/member-auth/email-otp/send-verification-otp`, {
      method: "POST",
      headers: requestHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ email: memberEmail, type: "sign-in" }),
    });
    const sendOtpText = await sendOtpResponse.text();
    assert.equal(sendOtpResponse.status, 200, "approved member must be able to request an email OTP: " + sendOtpText.slice(0, 500));
  }

  const capturedOtp = JSON.parse(await readFile(memberOtpCaptureFile, "utf8"));
  assert.equal(capturedOtp.recipient, memberEmail);
  assert.match(capturedOtp.otp, /^[0-9]{6}$/);

  const otpStorage = openDatabase();
  try {
    const verificationRows = otpStorage.prepare('SELECT "value" FROM "MemberVerification"').all();
    assert.ok(verificationRows.length > 0, "hashed member OTP verification must be persisted");
    assert.ok(
      verificationRows.every((row) => row.value !== capturedOtp.otp),
      "the member OTP must not be stored in plaintext",
    );
  } finally {
    otpStorage.close();
  }

  const invalidOtp = capturedOtp.otp === "999999" ? "000000" : "999999";
  const invalidOtpResponse = await fetch(`${localOrigin}/api/member-auth/sign-in/email-otp`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email: memberEmail, otp: invalidOtp }),
  });
  assert.notEqual(invalidOtpResponse.status, 200, "incorrect OTP must not create a member session");

  const memberSignInResponse = await fetch(`${localOrigin}/api/member-auth/sign-in/email-otp`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ email: memberEmail, otp: capturedOtp.otp }),
    redirect: "manual",
  });
  const memberSignInText = await memberSignInResponse.text();
  assert.equal(
    memberSignInResponse.status,
    200,
    "correct OTP must create a member session: " + memberSignInText.slice(0, 1000),
  );
  const memberCookies = memberSignInResponse.headers.getSetCookie();
  assert.ok(memberCookies.length > 0, "member OTP sign-in must issue a session cookie");
  const memberCookieText = memberCookies.join("; ");
  assert.match(memberCookieText, /HttpOnly/i);
  assert.match(memberCookieText, /SameSite=Lax/i);
  assert.match(memberCookieText, /Secure/i);
  const memberCookieHeader = memberCookies.map((cookie) => cookie.split(";")[0]).join("; ");
  assert.ok(memberCookieHeader.toLowerCase().includes("memeland-member"), "member cookie must use its isolated namespace");

  const memberProfileResponse = await fetch(`${localOrigin}/member`, {
    headers: requestHeaders({ Cookie: memberCookieHeader }),
    redirect: "manual",
  });
  assert.equal(memberProfileResponse.status, 200, "a verified member session must open the private member profile");
  const memberProfileHtml = await memberProfileResponse.text();
  assert.ok(memberProfileHtml.includes(memberEmail), "member profile must show the authenticated member email");
  assert.match(memberProfileHtml, /دسترسی آلفا پلاس فعال است|ALPHA PLUS ACCESS ACTIVE/);
  const authenticatedFaLoginResponse = await fetch(localOrigin + "/member/login", {
    headers: requestHeaders({ Cookie: memberCookieHeader }),
    redirect: "manual",
  });
  assert.equal(authenticatedFaLoginResponse.status, 307,
    "an authenticated Persian Member must be redirected away from the sign-in form");
  assert.equal(new URL(authenticatedFaLoginResponse.headers.get("location") ?? "/", localOrigin).pathname, "/member");

  const memberEnglishRequestHeaders = requestHeaders({
    Cookie: memberCookieHeader,
    Host: new URL(localOrigin).host,
    "X-Forwarded-Proto": "http",
  });
  const memberEnglishProfileResponse = await fetch(localOrigin + "/en/member", {
    headers: memberEnglishRequestHeaders,
    redirect: "manual",
  });
  assert.equal(memberEnglishProfileResponse.status, 200,
    "an authenticated Member must open the English account page");
  const memberEnglishHtml = await memberEnglishProfileResponse.text();
  assert.ok(memberEnglishHtml.includes(memberEmail), "English Member account must show the authenticated email");
  assert.match(memberEnglishHtml, /Your MemeLand access/);
  assert.match(memberEnglishHtml, /ALPHA PLUS ACCESS ACTIVE/);
  assert.match(memberEnglishHtml, /Your account details and current access/);
  assert.match(memberEnglishHtml, /name="robots" content="[^"]*noindex[^"]*nofollow/);


  const revokeMemberResponse = await fetch(
    `${localOrigin}/api/admin/members/${provisionedMember.id}/revoke`,
    {
      method: "POST",
      headers: requestHeaders({ Cookie: cookieHeader }),
    },
  );
  assert.equal(revokeMemberResponse.status, 200, "OWNER must revoke Alpha Plus access");
  const revokedMember = JSON.parse(await revokeMemberResponse.text());
  assert.equal(revokedMember.memberId, provisionedMember.id);

  await captureAdminMemberDirectoryScreenshots({
    cookieHeader,
    memberEmail,
    expectedAlphaPlus: "INACTIVE",
    screenshotState: "alpha-plus-revoked",
  });

  const profileAfterRevoke = await fetch(`${localOrigin}/member`, {
    headers: requestHeaders({ Cookie: memberCookieHeader }),
  });
  assert.equal(profileAfterRevoke.status, 200);
  const revokedProfileHtml = await profileAfterRevoke.text();
  assert.match(revokedProfileHtml, /دسترسی آلفا پلاس برای شما فعال نیست|NO ACTIVE ALPHA PLUS ACCESS/);
  const revokedEnglishProfileResponse = await fetch(localOrigin + "/en/member", {
    headers: memberEnglishRequestHeaders,
    redirect: "manual",
  });
  assert.equal(revokedEnglishProfileResponse.status, 200);
  const revokedEnglishProfileHtml = await revokedEnglishProfileResponse.text();
  assert.ok(revokedEnglishProfileHtml.includes(memberEmail));
  assert.match(revokedEnglishProfileHtml, /NO ACTIVE ALPHA PLUS ACCESS/);
  assert.doesNotMatch(revokedEnglishProfileHtml, /Access expires/);


  const memberAudit = openDatabase();
  try {
    const entitlement = memberAudit.prepare(
      'SELECT "expiresAt", "revokedAt", "grantedByAdminId" FROM "MemberEntitlement" WHERE "memberUserId"=? AND "key"=?',
    ).get(provisionedMember.id, "ALPHA_PLUS");
    assert.ok(entitlement?.expiresAt, "Alpha Plus expiry must be persisted");
    assert.ok(entitlement?.revokedAt, "revocation must immediately persist");
    assert.equal(entitlement.grantedByAdminId, provisionedOwnerId);
    assert.ok(
      memberAudit.prepare('SELECT COUNT(*) AS count FROM "MemberSession" WHERE "memberUserId"=?')
        .get(provisionedMember.id).count > 0,
      "member session must be stored separately from AdminSession",
    );
    const memberEvents = memberAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("MemberUser", provisionedMember.id).map((event) => event.action);
    assert.ok(memberEvents.includes("MEMBER_ALPHA_PLUS_GRANTED"));
    assert.ok(memberEvents.includes("MEMBER_ALPHA_PLUS_REVOKED"));
  } finally {
    memberAudit.close();
  }



  if (process.env.PLAYWRIGHT_MODULE_PATH) {
    const { chromium } = await import(process.env.PLAYWRIGHT_MODULE_PATH);
    const browser = await chromium.launch({ headless: true });
    try {
      await assertMemberSignOut(browser, localOrigin, memberCookieHeader, host, resolve("artifacts/screenshots"));
    } finally {
      await browser.close();
    }
    const signedOutMember = await fetch(`${localOrigin}/member`, {
      headers: requestHeaders({ Cookie: memberCookieHeader }), redirect: "manual",
    });
    assert.equal(signedOutMember.status, 307, "real Member sign-out must revoke the server session");
  }

  const reviewerSignOutResponse = await fetch(`${localOrigin}/api/auth/sign-out`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader, "Content-Type": "application/json" }),
    body: "{}",
  });
  assert.equal(reviewerSignOutResponse.status, 200);

  const signOutResponse = await fetch(`${localOrigin}/api/auth/sign-out`, {
    method: "POST",
    headers: requestHeaders({ Cookie: cookieHeader, "Content-Type": "application/json" }),
    body: "{}",
    redirect: "manual",
  });
  assert.equal(signOutResponse.status, 200);

  const staleAdminPage = await fetch(`${localOrigin}/admin`, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(staleAdminPage.status, 307);

  const afterLogout = openDatabase();
  try {
    assert.equal(
      afterLogout.prepare('SELECT COUNT(*) AS count FROM "AdminSession" WHERE "adminUserId"=?').get(provisionedOwnerId).count,
      0,
    );
    const auditEvents = afterLogout.prepare(
      'SELECT "action", "targetType", "targetId" FROM "AuditEvent" WHERE "actorAdminId"=? ORDER BY "occurredAt" ASC',
    ).all(provisionedOwnerId);
    const createdEvents = auditEvents.filter((event) => event.action === "ADMIN_SESSION_CREATED");
    const revokedEvents = auditEvents.filter((event) => event.action === "ADMIN_SESSION_REVOKED");
    assert.ok(
      createdEvents.length >= 1,
      `expected ADMIN_SESSION_CREATED audit event; observed: ${JSON.stringify(auditEvents)}`,
    );
    assert.ok(
      revokedEvents.length >= 1,
      `expected ADMIN_SESSION_REVOKED audit event; observed: ${JSON.stringify(auditEvents)}`,
    );
    afterLogout.prepare('UPDATE "AdminUser" SET "isActive"=0 WHERE "id"=?').run(provisionedOwnerId);
  } finally {
    afterLogout.close();
  }

  const inactiveLogin = await fetch(`${localOrigin}/api/auth/sign-in/email`, {
    method: "POST",
    headers: requestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      email: adminEmail,
      password: adminPassword,
    }),
    redirect: "manual",
  });
  assert.notEqual(inactiveLogin.status, 200, "inactive admins must not be able to start a new session");

  await rm(memberOtpCaptureFile, { force: true });

  console.log("Admin/Auth + Member OTP E2E smoke tests passed: OWNER provisioning, non-enumerating unknown-email behavior, mocked Resend delivery, hashed OTP storage, invalid-code rejection, valid OTP sign-in, isolated secure member sessions, expiry-aware VIP grant, immediate revocation, audit trail and public/private role boundaries.");
} catch (error) {
  const failureDetails = error instanceof Error ? error.stack ?? error.message : String(error);
  throw new Error(
    `Admin auth smoke test failed: ${failureDetails}. Next.js output: ${serverOutput.slice(-6000)}`,
  );
} finally {
  await stopServer(child);
}
