import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
async function source(path) {
  return readFile(join(root, path), "utf8");
}

test("Admin team management remains behind OWNER permission checks", async () => {
  const service = await source("src/modules/identity/admin-team-service.ts");
  const page = await source("src/app/admin/team/page.tsx");
  const sessionsPage = await source("src/app/admin/team/[adminId]/sessions/page.tsx");
  const permissions = await source("src/modules/identity/permissions.ts");
  const header = await source("src/components/admin-header.tsx");

  for (const permission of [
    'requireAdminPermission("admins", "read")',
    'requireAdminPermission("admins", "create")',
    'requireAdminPermission("admins", "updateRole")',
    'requireAdminPermission("admins", "deactivate")',
    'requireAdminPermission("admins", "revokeSessions")',
  ]) {
    assert.ok(service.includes(permission), permission);
  }
  assert.match(page, /actor\.role !== "OWNER"/);
  assert.match(sessionsPage, /actor\.role !== "OWNER"/);
  assert.match(permissions, /admins: Object\.freeze\(\[[\s\S]*"create"[\s\S]*"read"[\s\S]*"updateRole"[\s\S]*"deactivate"[\s\S]*"listSessions"[\s\S]*"revokeSessions"/);
  assert.match(header, /href: "\/admin\/team", label: messages\.navigation\.adminTeam/);
});

test("Admin creation uses Better Auth with request session headers and never audits passwords", async () => {
  const service = await source("src/modules/identity/admin-team-service.ts");
  assert.match(service, /auth\.api\.createUser\([\s\S]*headers: await headers\(\)/);
  assert.match(service, /password: parsed\.password/);
  assert.match(service, /password: z\.string\(\)\.min\(12\)\.max\(128\)/);
  assert.match(service, /action: "ADMIN_USER_CREATED"/);
  assert.match(service, /metadata: \{\s*role: parsed\.role,\s*email: parsed\.email/);
  assert.doesNotMatch(service, /metadata:[\s\S]{0,240}password:/);
  assert.match(service, /ADMIN_EMAIL_EXISTS/);
});

test("Demotion and deactivation guard the last active OWNER, reject self changes, revoke sessions and audit atomically", async () => {
  const service = await source("src/modules/identity/admin-team-service.ts");
  assert.match(service, /async function assertAnotherActiveOwner/);
  assert.match(service, /role: "OWNER",\s*isActive: true,[\s\S]*NOT: activeBanWhere\(now\)/);
  assert.match(service, /LAST_ACTIVE_OWNER/);
  assert.match(service, /CANNOT_CHANGE_OWN_ROLE/);
  assert.match(service, /CANNOT_DEACTIVATE_SELF/);
  assert.match(service, /await tx\.adminUser\.update\([\s\S]*role: parsed\.role/);
  assert.match(service, /await tx\.adminSession\.deleteMany\(\{ where: \{ adminUserId: adminId \} \}\)/);
  assert.match(service, /ADMIN_ROLE_CHANGED/);
  assert.match(service, /ADMIN_USER_DEACTIVATED/);
  assert.match(service, /ADMIN_USER_REACTIVATED/);
  assert.match(service, /await prisma\.\$transaction/);
});

test("Admin session DTOs do not expose session tokens and revocation is scoped to the selected owner-managed user", async () => {
  const service = await source("src/modules/identity/admin-team-service.ts");
  const component = await source("src/modules/identity/admin-team-sessions-manager.tsx");
  const route = await source("src/app/api/admin/team/[adminId]/sessions/route.ts");
  const selectBlock = service.slice(service.indexOf("sessions: {"), service.indexOf("sessions: {") + 700);

  assert.match(selectBlock, /select: \{\s*id: true,[\s\S]*expiresAt: true,[\s\S]*userAgent: true/);
  assert.doesNotMatch(selectBlock, /token: true/);
  assert.match(service, /where: \{ id: sessionId, adminUserId: adminId \}/);
  assert.match(service, /ADMIN_SESSION_REVOKED_BY_OWNER/);
  assert.match(service, /ADMIN_SESSIONS_REVOKED_BY_OWNER/);
  assert.match(component, /isSelf/);
  assert.match(component, /disabled=\{pending \|\| isSelf\}/);
  assert.match(route, /revokeAdminSession/);
  assert.match(route, /revokeAllAdminSessions/);
});

test("Team browser controls require confirmation, display self-protection and do not persist temporary passwords", async () => {
  const manager = await source("src/modules/identity/admin-team-manager.tsx");
  const sessionManager = await source("src/modules/identity/admin-team-sessions-manager.tsx");
  assert.match(manager, /window\.confirm/);
  assert.match(manager, /window\.prompt/);
  assert.match(manager, /setPassword\(""(?:\);)/);
  assert.match(manager, /isSelf/);
  assert.match(manager, /autoComplete="new-password"/);
  assert.match(sessionManager, /window\.confirm/);
  assert.match(sessionManager, /Session tokens are never displayed/);
});
