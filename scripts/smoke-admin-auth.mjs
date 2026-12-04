import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import Database from "better-sqlite3";
import { resolve } from "node:path";

const appUrl = process.env.APP_URL ?? "https://memeland.test";
const host = new URL(appUrl).host;
const port = Number(process.env.ADMIN_AUTH_TEST_PORT ?? 31373);
const localOrigin = `http://127.0.0.1:${port}`;
const adminEmail = "ci-owner@memeland.test";
const adminName = "CI Test Owner";
const adminPassword = `${randomBytes(32).toString("base64url")}A1!`;
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const nextCommand = resolve("node_modules/next/dist/bin/next");

function runOwnerProvisioning() {
  const result = spawnSync(
    npmCommand,
    [
      "run",
      "auth:cli",
      "--",
      "create-admin",
      "--email",
      adminEmail,
      "--name",
      adminName,
      "--role",
      "OWNER",
      "--password",
      adminPassword,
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
      `Better Auth OWNER provisioning failed. ${result.stderr || result.stdout || result.error?.message || "Unknown error"}`,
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

function openDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  assert.ok(databaseUrl?.startsWith("file:"), "CI test requires a SQLite file DATABASE_URL");
  const databasePath = resolve(databaseUrl.slice("file:".length));
  return new Database(databasePath, { timeout: 5000 });
}

runOwnerProvisioning();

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

  const authenticatedAdminPage = await fetch(`${localOrigin}/admin`, {
    headers: requestHeaders({ Cookie: cookieHeader }),
    redirect: "manual",
  });
  assert.equal(authenticatedAdminPage.status, 200);
  const adminHtml = await authenticatedAdminPage.text();
  assert.match(adminHtml, /EDITORIAL WORKSPACE/);
  assert.match(adminHtml, /CI Test Owner/);

  const database = openDatabase();
  try {
    const owner = database.prepare(
      'SELECT "id", "role", "isActive", "passwordHash" FROM "AdminUser" WHERE "email"=?',
    ).get(adminEmail);
    assert.ok(owner, "provisioned OWNER row was not found");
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
    database.close();

    const signOutResponse = await fetch(`${localOrigin}/api/auth/sign-out`, {
      method: "POST",
      headers: requestHeaders({
        Cookie: cookieHeader,
        "Content-Type": "application/json",
      }),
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
        afterLogout.prepare('SELECT COUNT(*) AS count FROM "AdminSession" WHERE "adminUserId"=?').get(owner.id).count,
        0,
      );
      const auditEvents = afterLogout.prepare(
        'SELECT "action", "targetType", "targetId" FROM "AuditEvent" WHERE "actorAdminId"=? ORDER BY "occurredAt" ASC',
      ).all(owner.id);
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
      afterLogout.prepare('UPDATE "AdminUser" SET "isActive"=0 WHERE "id"=?').run(owner.id);
    } finally {
      afterLogout.close();
    }
  } catch (error) {
    if (database.open) database.close();
    throw error;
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

  console.log("Admin auth smoke tests passed: anonymous redirect, no public signup, OWNER login, secure 8-hour cookie, protected workspace, sign-out/revocation, audit events and inactive-account denial.");
} catch (error) {
  throw new Error(
    `Admin auth smoke test failed: ${error instanceof Error ? error.message : String(error)}. Next.js output: ${serverOutput.slice(-6000)}`,
  );
} finally {
  await stopServer(child);
}
