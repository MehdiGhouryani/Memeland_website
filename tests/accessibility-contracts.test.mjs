import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}


test("browser smoke exercises 320px reflow and WCAG text-spacing overrides across themes and authenticated Admin", async () => {
  const smoke = await source("scripts/smoke-admin-auth.mjs");
  const css = await source("src/app/globals.css");

  assert.match(smoke, /async function assertReflowAndTextSpacing\(page, contextLabel\)/);
  assert.match(smoke, /setViewportSize\(\{ width: 320, height: 800 \}\)/);
  assert.match(smoke, /line-height: 1\.5 !important/);
  assert.match(smoke, /letter-spacing: 0\.12em !important/);
  assert.match(smoke, /word-spacing: 0\.16em !important/);
  assert.match(smoke, /margin-block-end: 2em !important/);
  assert.match(smoke, /\.sr-only, \.visually-hidden/);
  assert.match(smoke, /Light public "\s*\+\s*target\.name/);
  assert.match(smoke, /"member-login-fa"/);
  assert.match(smoke, /Dark public "\s*\+\s*target\.name/);
  assert.match(smoke, /"calls-detail-fa"/);
  assert.match(smoke, /Dark OWNER admin Call detail/);
  assert.match(smoke, /Light OWNER admin Call detail/);
  assert.match(css, /@media \(max-width: 500px\)[\s\S]*?\.admin-header__nav\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.match(css, /\.admin-header__brand-row\s*\{[^}]*flex:\s*1 1 100%/);
  assert.match(css, /\.admin-header__account\s*\{[^}]*flex:\s*1 1 100%/);
});

test("keyboard focus remains visible and reduced-motion CSS removes continuous movement", async () => {
  const css = await source("src/app/globals.css");

  assert.match(css, /:focus-visible\s*\{\s*outline:\s*2px solid var\(--accent\);/);
  assert.match(css, /html\s*\{\s*scroll-behavior:\s*smooth;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after\s*\{\s*scroll-behavior: auto !important;\s*animation-duration: \.01ms !important;\s*animation-iteration-count: 1 !important;\s*transition-duration: \.01ms !important;/);
  assert.match(css, /\.runtime-loading__line\s*\{\s*animation:\s*none;/);
});

test("loading, authentication and validation feedback expose accessible status semantics", async () => {
  const loading = await source("src/components/route-loading-view.tsx");
  const runtimeError = await source("src/components/runtime-error-view.tsx");
  const memberLogin = await source("src/modules/identity/member-login-form.tsx");
  const projectEditor = await source("src/modules/content/project-editor.tsx");

  assert.match(loading, /aria-busy="true"/);
  assert.match(loading, /role="status" aria-live="polite"/);
  assert.match(runtimeError, /role="alert"/);
  assert.match(memberLogin, /role="alert"/);
  assert.match(memberLogin, /role="status"/);
  assert.match(projectEditor, /"aria-invalid": true as const/);
  assert.match(projectEditor, /"aria-describedby": fieldErrorId\(field\)/);
});

test("editorial workflow actions announce pending work through a polite live region", async () => {
  const components = [
    "src/modules/content/call-workflow-actions.tsx",
    "src/modules/content/project-workflow-actions.tsx",
    "src/app/admin/articles/[translationId]/workflow-actions.tsx",
  ];

  for (const path of components) {
    const component = await source(path);
    assert.match(component, /aria-busy=\{pending\}/, path);
    assert.match(component, /role="status" aria-live="polite"/, path);
    assert.match(component, /role="alert"/, path);
  }
});

test("public and admin mobile menus use native disclosure controls with named summaries", async () => {
  const publicHeader = await source("src/components/site-header.tsx");
  const menu = await source("src/components/mobile-menu.tsx");
  const adminHeader = await source("src/components/admin-header.tsx");
  const smoke = await source("scripts/smoke-admin-auth.mjs");

  assert.match(publicHeader, /<MobileMenu label=\{messages\.navigation\.menu\}>/);
  assert.match(menu, /<details ref=\{menu\} className="site-mobile-menu">/);
  assert.match(menu, /<summary ref=\{toggle\} className="site-mobile-menu__toggle">/);
  assert.match(menu, /<span className="sr-only">\{label\}<\/span>/);
  assert.match(adminHeader, /<details className="admin-header__mobile-menu">/);
  assert.match(adminHeader, /<summary>\{messages\.navigation\.adminMenu\}<\/summary>/);
  assert.match(adminHeader, /aria-current=\{active \? "page" : undefined\}/);
  assert.match(smoke, /page\.keyboard\.press\("Tab"\)/);
  assert.match(smoke, /page\.keyboard\.press\("Enter"\)/);
  assert.match(smoke, /menuToggleFocus\.outlineStyle, "solid"/);
});


test("workspace axe gate distinguishes static routes, missing scans, duplicates and violations", async () => {
  const { verifyWorkspaceMatrix } = await import("../scripts/lib/responsive-smoke.mjs");
  const routes = ["/admin/articles/[translationId]", "/admin/articles/new"];
  const samples = ["/admin/articles/123", "/admin/articles/new"].flatMap((path) =>
    ["light", "dark"].flatMap((theme) => [320, 1440].map((width) => ({ path, theme, width, findings: [] }))));
  assert.doesNotThrow(() => verifyWorkspaceMatrix(samples, routes));
  assert.throws(() => verifyWorkspaceMatrix(samples.slice(1), routes), /Missing scan/);
  assert.throws(() => verifyWorkspaceMatrix([...samples, samples[0]], routes), /Duplicate scan/);
  samples[0].findings.push({ id: "label-content-name-mismatch", count: 1 });
  assert.throws(() => verifyWorkspaceMatrix(samples, routes), /label-content-name-mismatch/);
});

test("public gate requires both languages for OTP recovery and signed-in accounts", async () => {
  const { publicScenarios } = await import("../scripts/lib/public-accessibility.mjs");
  const { verifyWorkspaceMatrix } = await import("../scripts/lib/responsive-smoke.mjs");
  assert.equal(new Set(publicScenarios).size, 32);
  const samples = publicScenarios.flatMap((path) =>
    ["light", "dark"].flatMap((theme) => [320, 1440].map((width) => ({ path, theme, width, findings: [] }))));
  verifyWorkspaceMatrix(samples, publicScenarios);
  for (const path of ["otp-error-fa", "otp-error-en", "member-account-fa", "member-account-en"]) {
    assert.throws(() => verifyWorkspaceMatrix(samples.filter((s) => s.path !== path), publicScenarios), /Missing scan/);
  }
  for (const change of [{ width: 360 }, { theme: "auto" }, { findings: "" }]) {
    assert.throws(() => verifyWorkspaceMatrix([...samples, { ...samples[0], ...change }], publicScenarios),
      /Unexpected scan configuration|Invalid findings/);
  }
});
