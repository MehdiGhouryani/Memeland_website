-- Separate member identity from administrative identities and add OWNER-managed Alpha Plus grants.
CREATE TABLE "MemberUser" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  "image" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "banned" BOOLEAN NOT NULL DEFAULT false,
  "banReason" TEXT,
  "banExpires" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE UNIQUE INDEX "MemberUser_email_key" ON "MemberUser"("email");
CREATE INDEX "MemberUser_isActive_createdAt_idx" ON "MemberUser"("isActive","createdAt");

CREATE TABLE "MemberSession" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "memberUserId" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "token" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  CONSTRAINT "MemberSession_memberUserId_fkey"
    FOREIGN KEY ("memberUserId") REFERENCES "MemberUser"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MemberSession_token_key" ON "MemberSession"("token");
CREATE INDEX "MemberSession_memberUserId_expiresAt_idx" ON "MemberSession"("memberUserId","expiresAt");
CREATE INDEX "MemberSession_expiresAt_idx" ON "MemberSession"("expiresAt");

CREATE TABLE "MemberAccount" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "memberUserId" TEXT NOT NULL,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" DATETIME,
  "refreshTokenExpiresAt" DATETIME,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "MemberAccount_memberUserId_fkey"
    FOREIGN KEY ("memberUserId") REFERENCES "MemberUser"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "MemberAccount_providerId_accountId_key" ON "MemberAccount"("providerId","accountId");
CREATE INDEX "MemberAccount_memberUserId_idx" ON "MemberAccount"("memberUserId");

CREATE TABLE "MemberVerification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE INDEX "MemberVerification_identifier_idx" ON "MemberVerification"("identifier");

CREATE TABLE "MemberEntitlement" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "memberUserId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "expiresAt" DATETIME,
  "revokedAt" DATETIME,
  "grantedByAdminId" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "MemberEntitlement_memberUserId_fkey"
    FOREIGN KEY ("memberUserId") REFERENCES "MemberUser"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MemberEntitlement_grantedByAdminId_fkey"
    FOREIGN KEY ("grantedByAdminId") REFERENCES "AdminUser"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "MemberEntitlement_key_check" CHECK ("key" IN ('ALPHA_PLUS')),
  CONSTRAINT "MemberEntitlement_expiry_check" CHECK ("expiresAt" IS NULL OR julianday("expiresAt") > julianday("createdAt"))
);
CREATE UNIQUE INDEX "MemberEntitlement_memberUserId_key_key" ON "MemberEntitlement"("memberUserId","key");
CREATE INDEX "MemberEntitlement_key_revokedAt_expiresAt_idx" ON "MemberEntitlement"("key","revokedAt","expiresAt");
CREATE INDEX "MemberEntitlement_grantedByAdminId_createdAt_idx" ON "MemberEntitlement"("grantedByAdminId","createdAt");

CREATE TRIGGER "MemberUser_email_insert" BEFORE INSERT ON "MemberUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Member email must be normalized'); END;
CREATE TRIGGER "MemberUser_email_update" BEFORE UPDATE OF "email" ON "MemberUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Member email must be normalized'); END;
CREATE TRIGGER "MemberSession_token_insert" BEFORE INSERT ON "MemberSession"
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid member session token'); END;
CREATE TRIGGER "MemberSession_token_update" BEFORE UPDATE OF "token" ON "MemberSession"
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid member session token'); END;
CREATE TRIGGER "MemberSession_dates_insert" BEFORE INSERT ON "MemberSession"
WHEN julianday(NEW."expiresAt")<=julianday(NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid member session timestamps'); END;
CREATE TRIGGER "MemberSession_dates_update" BEFORE UPDATE OF "expiresAt","createdAt" ON "MemberSession"
WHEN julianday(NEW."expiresAt")<=julianday(NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid member session timestamps'); END;
CREATE TRIGGER "MemberEntitlement_key_insert" BEFORE INSERT ON "MemberEntitlement"
WHEN NEW."key" NOT IN ('ALPHA_PLUS') OR (NEW."expiresAt" IS NOT NULL AND julianday(NEW."expiresAt")<=julianday(NEW."createdAt"))
BEGIN SELECT RAISE(ABORT,'Invalid member entitlement'); END;
CREATE TRIGGER "MemberEntitlement_key_update" BEFORE UPDATE OF "key","expiresAt","createdAt" ON "MemberEntitlement"
WHEN NEW."key" NOT IN ('ALPHA_PLUS') OR (NEW."expiresAt" IS NOT NULL AND julianday(NEW."expiresAt")<=julianday(NEW."createdAt"))
BEGIN SELECT RAISE(ABORT,'Invalid member entitlement'); END;
