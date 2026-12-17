-- Keep Telegram-only identities separate from OTP accounts. Preserve all child rows.
PRAGMA foreign_keys=OFF;
BEGIN IMMEDIATE;
CREATE TABLE "new_MemberUser" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT,
  "displayName" TEXT NOT NULL,
  "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  "image" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "banned" BOOLEAN NOT NULL DEFAULT false,
  "banReason" TEXT,
  "banExpires" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  "telegramId" TEXT,
  CHECK (("email" IS NOT NULL AND "telegramId" IS NULL) OR
         ("email" IS NULL AND "telegramId" IS NOT NULL AND "emailVerified" = false
          AND length("telegramId") BETWEEN 1 AND 16
          AND "telegramId" NOT GLOB '*[^0-9]*' AND "telegramId" NOT LIKE '0%'
          AND CAST("telegramId" AS INTEGER) <= 9007199254740991))
);
INSERT INTO "new_MemberUser" ("id","email","displayName","emailVerified","image","isActive","banned","banReason","banExpires","createdAt","updatedAt") SELECT "id","email","displayName","emailVerified","image","isActive","banned","banReason","banExpires","createdAt","updatedAt" FROM "MemberUser";
DROP TABLE "MemberUser";
ALTER TABLE "new_MemberUser" RENAME TO "MemberUser";
CREATE UNIQUE INDEX "MemberUser_telegramId_key" ON "MemberUser"("telegramId");
CREATE UNIQUE INDEX "MemberUser_email_key" ON "MemberUser"("email");
CREATE INDEX "MemberUser_isActive_createdAt_idx" ON "MemberUser"("isActive","createdAt");

CREATE TRIGGER "MemberUser_email_insert" BEFORE INSERT ON "MemberUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Member email must be normalized'); END;
CREATE TRIGGER "MemberUser_email_update" BEFORE UPDATE OF "email" ON "MemberUser"
WHEN NEW."email"!=lower(trim(NEW."email"))
BEGIN SELECT RAISE(ABORT,'Member email must be normalized'); END;
COMMIT;
PRAGMA foreign_keys=ON;
