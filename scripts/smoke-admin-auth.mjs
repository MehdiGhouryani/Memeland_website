import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import Database from "better-sqlite3";
import { resolve } from "node:path";

const appUrl = process.env.APP_URL ?? "https://memeland.test";
const host = new URL(appUrl).host;
const port = Number(process.env.ADMIN_AUTH_TEST_PORT ?? 31373);
const localOrigin = `http://127.0.0.1:${port}`;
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

async function capturePublicScreenshots({ projectSlug, cookieHeader }) {
  if (process.env.CAPTURE_UI_SCREENSHOTS !== "1") return;

  const playwrightModule = process.env.PLAYWRIGHT_MODULE_PATH ?? "playwright";
  const { chromium } = await import(playwrightModule);
  const outputDirectory = resolve("artifacts/screenshots");
  await mkdir(outputDirectory, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const targets = [
    { name: "home", path: "/" },
    { name: "research", path: "/research" },
    { name: "opportunities", path: "/projects" },
    { name: "opportunity-detail", path: "/projects/" + projectSlug },
    { name: "updates", path: "/updates" },
    { name: "calls", path: "/calls" },
    { name: "member-login", path: "/member/login" },
    { name: "updates-search", path: "/updates?q=" + encodeURIComponent("CI Project Workflow Coverage") },
    { name: "updates-empty-search", path: "/updates?q=" + encodeURIComponent("No Such CI Opportunity") },
    { name: "admin-login", path: "/admin/login" },
  ];

  try {
    for (const viewport of [
      { name: "desktop", width: 1440, height: 1000, isMobile: false },
      { name: "tablet", width: 820, height: 1180, isMobile: false },
      { name: "mobile", width: 390, height: 844, isMobile: true },
    ]) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        isMobile: viewport.isMobile,
      });
      const page = await context.newPage();

      for (const target of targets) {
        if (viewport.name === "mobile" && !["home", "opportunities", "opportunity-detail", "updates", "calls", "member-login"].includes(target.name)) {
          continue;
        }
        if (viewport.name === "tablet" && !["home", "research", "opportunities", "opportunity-detail", "updates", "updates-search", "calls", "member-login"].includes(target.name)) {
          continue;
        }

        const response = await page.goto(localOrigin + target.path, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        assert.ok(
          response?.ok(),
          `Screenshot target ${target.path} returned ${response?.status() ?? "no response"}`,
        );
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: resolve(outputDirectory, `${viewport.name}-${target.name}.png`),
          // Phone and tablet layouts show a fixed bottom navigation; capture their actual viewport.
          fullPage: viewport.name === "desktop",
          animations: "disabled",
        });
      }

      await context.close();
    }

    // Save one authenticated editorial-workspace view while the owner session is still active.
    const adminContext = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      extraHTTPHeaders: {
        Cookie: cookieHeader,
        "X-Forwarded-Host": host,
        "X-Forwarded-Proto": "https",
      },
    });
    const adminPage = await adminContext.newPage();
    const adminResponse = await adminPage.goto(localOrigin + "/admin", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    if (adminResponse?.ok()) {
      await adminPage.evaluate(() => document.fonts.ready);
      await adminPage.screenshot({
        path: resolve(outputDirectory, "desktop-admin.png"),
        fullPage: true,
        animations: "disabled",
      });
    } else {
      console.warn("Admin screenshot skipped because the browser session was not accepted.");
    }

    const membersResponse = await adminPage.goto(localOrigin + "/admin/members", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    assert.ok(membersResponse?.ok(), "OWNER must be able to open member management");
    await adminPage.evaluate(() => document.fonts.ready);
    await adminPage.screenshot({
      path: resolve(outputDirectory, "desktop-admin-members.png"),
      fullPage: true,
      animations: "disabled",
    });
    await adminContext.close();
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

const child = spawn(
  process.execPath,
  [nextCommand, "start", "--hostname", "127.0.0.1", "--port", String(port)],
  {
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  },
);

let serverOutput = "";
child.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
child.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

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
    database.prepare(`INSERT INTO "SourceReference"
      ("id","canonicalUrl","title","publisher","retrievedAt","createdAt","updatedAt","addedById")
      VALUES (?,?,?,?,?,?,?,?)`).run(
        articleSourceId,
        `https://research.example.org/${randomBytes(6).toString("hex")}`,
        "Independent primary source",
        "Research Institute",
        now,
        now,
        now,
        owner.id,
      );
    database.close();

  } catch (error) {
    if (database.open) database.close();
    throw error;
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
  assert.equal(createdDraft.author.id, provisionedOwnerId);
  assert.equal(createdDraft.revisions.length, 1);
  assert.equal(createdDraft.sources.length, 1);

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
  assert.equal(updatedDraft.revisions.length, 2);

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
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(publishResponse.status, 200);
  assert.equal((await publishResponse.json()).status, "PUBLISHED");

  const archiveResponse = await fetch(`${localOrigin}/api/admin/articles/${createdDraft.id}/archive`, {
    method: "POST",
    headers: requestHeaders({ Cookie: reviewerCookieHeader }),
  });
  assert.equal(archiveResponse.status, 200);
  assert.equal((await archiveResponse.json()).status, "ARCHIVED");

  const articleAudit = openDatabase();
  try {
    const events = articleAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("ArticleTranslation", createdDraft.id).map((event) => event.action);
    for (const action of [
      "ARTICLE_DRAFT_CREATED",
      "ARTICLE_SUBMITTED_FOR_REVIEW",
      "ARTICLE_CHANGES_REQUESTED",
      "ARTICLE_DRAFT_UPDATED",
      "ARTICLE_APPROVED",
      "ARTICLE_PUBLISHED",
      "ARTICLE_ARCHIVED",
    ]) {
      assert.ok(events.includes(action), `missing audit event ${action}: ${JSON.stringify(events)}`);
    }
    assert.equal(
      articleAudit.prepare('SELECT COUNT(*) AS count FROM "ArticleTranslationRevision" WHERE "translationId"=?')
        .get(createdDraft.id).count,
      2,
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
  assert.equal(createdProject.author.id, provisionedOwnerId);
  assert.equal(createdProject.revisions.length, 1);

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
  assert.equal((await reviseProject.json()).revisions.length, 2);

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

  await capturePublicScreenshots({
    projectSlug: createdProject.slug,
    cookieHeader,
  });

  const matchingUpdatesSearch = await fetch(
    localOrigin + "/updates?q=" + encodeURIComponent("CI Project Workflow Coverage"),
    { headers: requestHeaders() },
  );
  assert.equal(matchingUpdatesSearch.status, 200);
  const matchingUpdatesHtml = await matchingUpdatesSearch.text();
  assert.match(matchingUpdatesHtml, /CI verified milestone update with evidence boundary/);

  const emptyUpdatesSearch = await fetch(
    localOrigin + "/updates?q=" + encodeURIComponent("No Such CI Opportunity"),
    { headers: requestHeaders() },
  );
  assert.equal(emptyUpdatesSearch.status, 200);
  const emptyUpdatesSearchHtml = await emptyUpdatesSearch.text();
  assert.match(emptyUpdatesSearchHtml, /No updates match this search/);
  assert.doesNotMatch(emptyUpdatesSearchHtml, /CI verified milestone update with evidence boundary/);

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
    const projectEvents = projectAudit.prepare(
      'SELECT "action" FROM "AuditEvent" WHERE "targetType"=? AND "targetId"=?',
    ).all("ProjectTranslation", createdProject.id).map((event) => event.action);
    for (const action of [
      "PROJECT_DRAFT_CREATED",
      "PROJECT_SUBMITTED_FOR_REVIEW",
      "PROJECT_CHANGES_REQUESTED",
      "PROJECT_DRAFT_UPDATED",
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

    assert.equal(
      projectAudit.prepare('SELECT COUNT(*) AS count FROM "ProjectTranslationRevision" WHERE "translationId"=?').get(createdProject.id).count,
      2,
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

  console.log("Admin/Auth + Article + Project workflow smoke tests passed: secure OWNER login, no public signup, role/ownership guards, independent review, reviewer change requests, immutable revisions, publication gating, published-only public pages, archive visibility, append-only audit trails, session revocation and inactive-account denial.");
} catch (error) {
  throw new Error(
    `Admin auth smoke test failed: ${error instanceof Error ? error.message : String(error)}. Next.js output: ${serverOutput.slice(-6000)}`,
  );
} finally {
  await stopServer(child);
}
