import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("member authentication is separate, invitation-only, OTP-only and rate limited", async () => {
  const auth = await read("src/lib/member-auth.ts");
  const route = await read("src/app/api/member-auth/[...all]/route.ts");
  assert.match(auth, /basePath: "\/api\/member-auth"/);
  assert.match(auth, /modelName: "MemberUser"/);
  assert.match(auth, /modelName: "MemberSession"/);
  assert.match(auth, /disableSignUp: true/);
  assert.match(auth, /storeOTP: "hashed"/);
  assert.match(auth, /expiresIn: 300/);
  assert.match(auth, /allowedAttempts: 5/);
  assert.match(auth, /email-otp\/send-verification-otp/);
  assert.match(route, /prepareDatabase/);
});

test("member auth accepts loopback origins only in the explicitly enabled CI browser-smoke step", async () => {
  const auth = await read("src/lib/member-auth.ts");
  const env = await read("src/lib/env.ts");
  const workflow = await read(".github/workflows/ci.yml");

  assert.match(auth, /trustedOrigins: async \(request\) =>/);
  assert.match(auth, /const origins = \[env\.APP_URL\]/);
  assert.match(env, /MEMELAND_CI_TRUST_LOOPBACK_ORIGIN: z\.enum\(\["1"\]\)\.optional\(\)/);
  assert.match(auth, /env\.MEMELAND_CI_TRUST_LOOPBACK_ORIGIN !== "1" \|\| !request/);
  assert.match(auth, /parsedOrigin\.protocol === "http:"/);
  assert.match(auth, /\["localhost", "127\.0\.0\.1", "\[::1\]"\]/);
  assert.match(auth, /parsedOrigin\.port\.length > 0/);
  assert.match(auth, /parsedOrigin\.origin === origin/);
  assert.match(workflow, /MEMELAND_CI_TRUST_LOOPBACK_ORIGIN: "1"/);
  assert.match(workflow, /Run Admin\/Auth smoke test and capture UI screenshots[\s\S]*?MEMELAND_CI_TRUST_LOOPBACK_ORIGIN: "1"/);
});

test("invitation-only member provisioning creates an account without granting VIP", async () => {
  const service = await read("src/modules/identity/member-service.ts");
  const route = await read("src/app/api/admin/members/invite/route.ts");
  assert.match(service, /export async function provisionMemberAccount/);
  assert.match(service, /requireAdminPermission\("members", "create"\)/);
  assert.match(service, /action: "MEMBER_INVITED"/);
  assert.match(service, /vipGranted: false/);
  assert.match(service, /entitlements: \[\]/);
  assert.match(service, /MEMBER_ALREADY_EXISTS/);
  const grantStart = service.indexOf("export async function grantAlphaPlusAccess");
  const grantEnd = service.indexOf("export async function revokeAlphaPlusAccess", grantStart);
  const grant = service.slice(grantStart, grantEnd);
  assert.match(grant, /if \(!member\)/);
  assert.match(grant, /MEMBER_NOT_FOUND/);
  assert.doesNotMatch(grant, /memberUser\.upsert|memberUser\.create/);
  assert.match(route, /provisionMemberAccount/);
  assert.doesNotMatch(route, /grantAlphaPlusAccess/);
});

test("member authentication remains invitation-only and provisioned members may sign in with OTP", async () => {
  const auth = await read("src/lib/member-auth.ts");
  const service = await read("src/modules/identity/member-service.ts");
  assert.match(auth, /disableSignUp: true/);
  assert.match(auth, /if \(!user \|\| !user\.isActive \|\| activeBan\) return/);
  assert.match(service, /export async function provisionMemberAccount/);
  assert.match(service, /emailVerified: false/);
});

test("only OWNER can manage member accounts and Alpha Plus entitlements", async () => {
  const permissions = await read("src/modules/identity/permissions.ts");
  const service = await read("src/modules/identity/member-service.ts");
  assert.ok(permissions.includes('members: Object.freeze(["create", "read", "revoke"])'));
  assert.match(service, /requireAdminPermission\("members", "create"\)/);
  assert.match(service, /requireAdminPermission\("members", "read"\)/);
  assert.match(service, /requireAdminPermission\("members", "revoke"\)/);
  assert.match(service, /MEMBER_ALPHA_PLUS_GRANTED/);
  assert.match(service, /MEMBER_ALPHA_PLUS_REVOKED/);
});

test("VIP entitlement is checked server-side for active, unrevoked, unexpired grants", async () => {
  const session = await read("src/lib/member-session.ts");
  assert.match(session, /key: "ALPHA_PLUS"/);
  assert.match(session, /revokedAt: null/);
  assert.match(session, /expiresAt: \{ gt: now \}/);
  assert.match(session, /requireAlphaPlusMember/);
});

test("unknown or disabled member addresses do not receive OTP and OTP is never logged", async () => {
  const auth = await read("src/lib/member-auth.ts");
  const email = await read("src/lib/member-email.ts");
  assert.match(auth, /if \(!user \|\| !user\.isActive \|\| activeBan\) return/);
  assert.match(auth, /await sendMemberSignInCode/);
  assert.match(email, /api\.resend\.com\/emails/);
  assert.doesNotMatch(email, /console\.log|console\.error/);
});

test("member pages stay private and administration is OWNER-only", async () => {
  const page = await read("src/app/admin/members/page.tsx");
  const header = await read("src/components/admin-header.tsx");
  const route = await read("src/app/member/page.tsx");
  assert.match(page, /adminUser\.role !== "OWNER"/);
  assert.match(header, /role === "OWNER" \? \[/);
  assert.match(header, /href: "\/admin\/members", label: "Members \/ VIP"/);
  assert.match(header, /admin-header__desktop-links/);
  assert.match(header, /admin-header__mobile-panel/);
  assert.match(route, /getCurrentMember/);
  assert.match(route, /robots: \{ index: false, follow: false \}/);
});

test("CI-only mail transport intercepts Resend only inside the isolated browser smoke process", async () => {
  const mock = await read("scripts/mock-resend-fetch.mjs");
  const smoke = await read("scripts/smoke-admin-auth.mjs");
  assert.match(mock, /https:\/\/api\.resend\.com\/emails/);
  assert.match(mock, /re_ci_only_placeholder/);
  assert.match(mock, /MEMBER_TEST_OTP_CAPTURE_FILE/);
  assert.match(smoke, /--import=\$\{memberOtpMockModule\}/);
  assert.match(smoke, /MEMBER_TEST_OTP_CAPTURE_FILE: memberOtpCaptureFile/);
  assert.match(smoke, /hashed member OTP verification must be persisted/);
  assert.match(smoke, /incorrect OTP must not create a member session/);
  assert.match(smoke, /correct OTP must create a member session/);
});

test("member admin UI separates invitation-only provisioning from VIP granting", async () => {
  const manager = await read("src/modules/identity/member-manager.tsx");
  const route = await read("src/app/api/admin/members/invite/route.ts");
  assert.match(manager, /\/api\/admin\/members\/invite/);
  assert.match(manager, /CREATE INVITED MEMBER/);
  assert.match(manager, /does not grant VIP access/);
  assert.match(manager, /Only an invited member account can receive VIP/);
  assert.match(manager, /INVITED MEMBER EMAIL/);
  assert.match(manager, /inviteError \? /);
  assert.match(manager, /inviteNotice \? /);
  assert.match(manager, /setInviteError\(/);
  assert.match(manager, /setInviteNotice\(/);
  assert.match(manager, /GRANT VIP TO INVITED MEMBER/);
  assert.match(route, /provisionMemberAccount/);
});

test("VIP grants are only possible after a separate invitation-only member provisioning step", async () => {
  const service = await read("src/modules/identity/member-service.ts");
  const manager = await read("src/modules/identity/member-manager.tsx");
  const grant = service.slice(
    service.indexOf("export async function grantAlphaPlusAccess"),
    service.indexOf("export async function revokeAlphaPlusAccess"),
  );
  assert.match(grant, /tx\.memberUser\.findUnique/);
  assert.match(grant, /if \(!member\)/);
  assert.match(grant, /MEMBER_NOT_FOUND/);
  assert.match(grant, /Invite this email address before granting Alpha Plus access/);
  assert.doesNotMatch(grant, /memberUser\.upsert|memberUser\.create/);
  assert.match(manager, /Only an invited member account can receive VIP/);
  assert.match(manager, /INVITED MEMBER EMAIL/);
  assert.match(manager, /GRANT VIP TO INVITED MEMBER/);
  assert.doesNotMatch(manager, /SAVE MEMBER & GRANT VIP|create the account and grant VIP together/);
});


test("Member OTP step keeps the entered email visible without changing the non-enumerating response", async () => {
  const form = await read("src/modules/identity/member-login-form.tsx");
  const messages = await read("src/lib/i18n/messages.ts");
  const smoke = await read("scripts/smoke-admin-auth.mjs");

  assert.match(form, /sentTo: string/);
  assert.match(form, /copy\.sentTo/);
  assert.match(form, /<bdi dir="ltr" className="member-login__email-target font-numeric">\{email\.trim\(\)\.toLowerCase\(\)\}<\/bdi>/);
  assert.doesNotMatch(form, /<p className="muted text-sm leading-6">\{copy\.sent\}<\/p>/);
  assert.match(form, /setNotice\(copy\.sent\)/);
  assert.match(messages, /sentTo: "Enter the six-digit code sent to"/);
  assert.match(messages, /sentTo: "کد شش‌رقمی را که به این نشانی فرستاده شده وارد کنید:"/);
  assert.match(smoke, /captureMemberOtpStepScreenshots/);
  assert.match(smoke, /member OTP step must keep the entered email visible/);
});

test("Member private pages localize metadata and preserve locale across unauthenticated/authenticated redirects", async () => {
  const account = await read("src/app/member/page.tsx");
  const login = await read("src/app/member/login/page.tsx");
  const form = await read("src/modules/identity/member-login-form.tsx");
  assert.match(account, /generateMetadata/);
  assert.match(account, /getMessages\(locale\)\.member/);
  assert.match(account, /robots: \{ index: false, follow: false \}/);
  assert.match(account, /redirect\(localizePathname\("\/member\/login", locale\)\)/);
  assert.match(login, /generateMetadata/);
  assert.match(login, /robots: \{ index: false, follow: false \}/);
  assert.match(login, /redirect\(localizePathname\("\/member", locale\)\)/);
  assert.match(form, /usePathname/);
  assert.match(form, /pathname\.startsWith\("\/en\/"\) \? "\/en\/member" : "\/member"/);
});

test("Member account UI exposes semantic identity and server-derived entitlement states", async () => {
  const account = await read("src/app/member/page.tsx");
  const smoke = await read("scripts/smoke-admin-auth.mjs");
  assert.match(account, /className="member-account panel/);
  assert.match(account, /data-alpha-plus=\{member\.hasAlphaPlus \? "active" : "inactive"\}/);
  assert.match(account, /member-account__email/);
  assert.match(account, /member-account__status/);
  assert.match(account, /member-account__expiry/);
  assert.match(smoke, /authenticatedFaLoginResponse/);
  assert.match(smoke, /memberEnglishProfileResponse/);
  assert.match(smoke, /memberEnglishRequestHeaders/);
  assert.match(smoke, /"X-Forwarded-Proto": "http"/);
  assert.match(smoke, /revokedEnglishProfileResponse/);
  assert.match(smoke, /NO ACTIVE ALPHA PLUS ACCESS/);
  assert.match(smoke, /name="robots"/);
  assert.match(smoke, /member-account-redirect-en/);
});


test("OWNER member directory supports bounded server-side search, lifecycle filters and stable pagination", async () => {
  const service = await read("src/modules/identity/member-service.ts");
  const page = await read("src/app/admin/members/page.tsx");
  const manager = await read("src/modules/identity/member-manager.tsx");
  const route = await read("src/app/api/admin/members/route.ts");

  assert.match(service, /pageSize: z\.coerce\.number\(\)\.int\(\)\.min\(1\)\.max\(50\)/);
  assert.match(service, /z\.string\(\)\.trim\(\)\.min\(2\)\.max\(100\)/);
  assert.match(service, /email: \{ contains: query\.q \}/);
  assert.match(service, /displayName: \{ contains: query\.q \}/);
  assert.match(service, /conditions\.push\(\{ entitlements: \{ some: activeEntitlementWhere \} \}\)/);
  assert.match(service, /conditions\.push\(\{ NOT: \{ entitlements: \{ some: activeEntitlementWhere \} \} \}\)/);
  assert.match(service, /skip: \(query\.page - 1\) \* query\.pageSize/);
  assert.match(service, /take: query\.pageSize \+ 1/);
  assert.match(service, /prisma\.memberUser\.count\(\{ where \}\)/);
  assert.match(service, /isActive: true,[\s\S]*banExpires: \{ lte: now \}/);
  assert.match(service, /banExpires: \{ gt: now \}/);

  assert.match(page, /searchParams: Promise/);
  assert.match(page, /listMemberAccounts\(\{ page, pageSize: 20, q, status, alphaPlus \}\)/);
  assert.match(page, /ariaLabel="Member directory filters"/);
  assert.match(page, /label="Member directory pagination"/);
  assert.match(page, /directoryFilters=/);
  assert.match(page, /directoryPagination=/);
  assert.match(manager, /totalCount\.toLocaleString/);
  assert.match(route, /url\.searchParams\.get\("alphaPlus"\)/);
  assert.match(route, /url\.searchParams\.get\("status"\)/);
});


test("Member Directory screenshots verify filtered active and revoked rows at desktop, tablet and mobile widths", async () => {
  const smoke = await read("scripts/smoke-admin-auth.mjs");
  const manager = await read("src/modules/identity/member-manager.tsx");
  assert.match(smoke, /captureAdminMemberDirectoryScreenshots/);
  assert.match(smoke, /expectedAlphaPlus: "ACTIVE"/);
  assert.match(smoke, /expectedAlphaPlus: "INACTIVE"/);
  assert.match(smoke, /alpha-plus-active/);
  assert.match(smoke, /alpha-plus-revoked/);
  assert.match(smoke, /VIP active/);
  assert.match(smoke, /VIP revoked/);
  assert.match(smoke, /details\.member-revoke-confirmation/);
  assert.match(smoke, /revokeDetails\.locator\("summary"\)\.press\("Enter"\)/);
  assert.match(smoke, /CONFIRM REVOKE/);
  assert.match(smoke, /KEEP ACCESS/);
  assert.match(smoke, /extraHTTPHeaders: \{[\s\S]*Cookie: cookieHeader,[\s\S]*"X-Forwarded-Host": host,[\s\S]*"X-Forwarded-Proto": "https"/);
  assert.doesNotMatch(smoke.slice(smoke.indexOf("async function captureAdminMemberDirectoryScreenshots"), smoke.indexOf("async function capturePublicScreenshots")), /requestHeaders\(/);
  assert.match(manager, /statusLabel/);
  assert.match(manager, /function formatUtcDateTime\(value: string\)/);
  assert.match(manager, /timeZone: "UTC"/);
  assert.match(manager, /formatUtcDateTime\(member\.alphaPlusExpiresAt\)/);
  assert.match(smoke, /timezoneId: "Europe\/Berlin"/);
  assert.match(smoke, /hydrationErrors/);
  assert.match(manager, /<details className="member-revoke-confirmation">/);
  assert.match(manager, /CONFIRM REVOKE/);
  assert.match(manager, /KEEP ACCESS/);
  assert.match(manager, /revokeError/);
  assert.match(manager, /role="alert"/);
  assert.match(manager, /revokeNotice/);
  assert.match(smoke, /keyboard activation must open the revoke confirmation/);
  assert.match(smoke, /cancelling the confirmation must not send a revoke request/);
});
