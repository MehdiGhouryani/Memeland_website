/*
  Warnings:

  - You are about to drop the column `tokenHash` on the `AdminSession` table. All the data in the column will be lost.
  - Added the required column `token` to the `AdminSession` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "AdminAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" DATETIME,
    "refreshTokenExpiresAt" DATETIME,
    "scope" TEXT,
    "password" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AdminAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AdminUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdminVerification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "rateLimit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AdminSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminUserId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "lastSeenAt" DATETIME,
    "revokedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "token" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "impersonatedBy" TEXT,
    CONSTRAINT "AdminSession_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
-- Existing opaque-token hashes cannot be reused as Better Auth session tokens. Revoke all pre-auth sessions.
DELETE FROM "AdminSession";
DROP TABLE "AdminSession";
ALTER TABLE "new_AdminSession" RENAME TO "AdminSession";
CREATE UNIQUE INDEX "AdminSession_token_key" ON "AdminSession"("token");
CREATE INDEX "AdminSession_adminUserId_expiresAt_idx" ON "AdminSession"("adminUserId", "expiresAt");
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");
CREATE TABLE "new_AdminUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "displayName" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'ANALYST',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" DATETIME
);
INSERT INTO "new_AdminUser" ("createdAt", "displayName", "email", "id", "isActive", "passwordHash", "role", "updatedAt") SELECT "createdAt", "displayName", "email", "id", "isActive", "passwordHash", "role", "updatedAt" FROM "AdminUser";
DROP TABLE "AdminUser";
ALTER TABLE "new_AdminUser" RENAME TO "AdminUser";
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AdminAccount_userId_idx" ON "AdminAccount"("userId");

-- CreateIndex
CREATE INDEX "AdminVerification_identifier_idx" ON "AdminVerification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "rateLimit_key_key" ON "rateLimit"("key");

-- Restore application-level SQLite invariants after Prisma rebuilds the admin tables.
CREATE TRIGGER "AdminUser_role_insert" BEFORE INSERT ON "AdminUser"
WHEN NEW."role" NOT IN ('OWNER','EDITOR','ANALYST')
BEGIN SELECT RAISE(ABORT,'Invalid AdminRole'); END;

CREATE TRIGGER "AdminUser_role_update" BEFORE UPDATE OF "role" ON "AdminUser"
WHEN NEW."role" NOT IN ('OWNER','EDITOR','ANALYST')
BEGIN SELECT RAISE(ABORT,'Invalid AdminRole'); END;

CREATE TRIGGER "AdminUser_email_insert" BEFORE INSERT ON "AdminUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Admin email must be normalized'); END;

CREATE TRIGGER "AdminUser_email_update" BEFORE UPDATE OF "email" ON "AdminUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Admin email must be normalized'); END;

CREATE TRIGGER "AdminSession_token_insert" BEFORE INSERT ON "AdminSession"
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token'); END;

CREATE TRIGGER "AdminSession_token_update" BEFORE UPDATE OF "token" ON "AdminSession"
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token'); END;

CREATE TRIGGER "AdminSession_dates_insert" BEFORE INSERT ON "AdminSession"
WHEN NEW."expiresAt"<=NEW."createdAt" OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid session timestamps'); END;

CREATE TRIGGER "AdminSession_dates_update" BEFORE UPDATE OF "expiresAt","createdAt","revokedAt" ON "AdminSession"
WHEN NEW."expiresAt"<=NEW."createdAt" OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid session timestamps'); END;

-- Session revocation must be audited even when Better Auth uses a bulk delete path.


-- Record session creation at the database boundary so every creation path is covered.
CREATE TRIGGER "AdminSession_create_audit"
AFTER INSERT ON "AdminSession"
BEGIN
  INSERT INTO "AuditEvent" (
    "id", "actorType", "actorAdminId", "action", "targetType", "targetId",
    "schemaVersion", "occurredAt"
  ) VALUES (
    lower(hex(randomblob(16))), 'ADMIN', NEW."adminUserId",
    'ADMIN_SESSION_CREATED', 'AdminSession', NEW."id", 1, CURRENT_TIMESTAMP
  );
END;

CREATE TRIGGER "AdminSession_delete_audit"
AFTER DELETE ON "AdminSession"
BEGIN
  INSERT INTO "AuditEvent" (
    "id", "actorType", "actorAdminId", "action", "targetType", "targetId",
    "schemaVersion", "occurredAt"
  ) VALUES (
    lower(hex(randomblob(16))), 'ADMIN', OLD."adminUserId",
    'ADMIN_SESSION_REVOKED', 'AdminSession', OLD."id", 1, CURRENT_TIMESTAMP
  );
END;

