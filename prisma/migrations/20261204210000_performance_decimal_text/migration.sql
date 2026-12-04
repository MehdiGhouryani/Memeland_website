-- Preserve performance rows and dependent evidence while changing SQLite DECIMAL/NUMERIC
-- columns to TEXT. SQLite NUMERIC affinity may coerce decimal strings to REAL.
-- This migration runs before performance ingestion/reporting is implemented.
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_PerformanceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalReference" TEXT,
    "instrument" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "entry" TEXT NOT NULL,
    "exit" TEXT,
    "outcome" TEXT NOT NULL DEFAULT 'OPEN',
    "grossReturnPct" TEXT,
    "netReturnPct" TEXT,
    "feesPct" TEXT,
    "openedAt" DATETIME NOT NULL,
    "closedAt" DATETIME,
    "methodologyVersion" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT NOT NULL,
    "reviewerId" TEXT,
    "revokedById" TEXT,
    "submittedAt" DATETIME,
    "approvedAt" DATETIME,
    "revokedAt" DATETIME,
    "revocationReason" TEXT,
    "sourceUpdatedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PerformanceRecord_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PerformanceRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PerformanceRecord_revokedById_fkey" FOREIGN KEY ("revokedById") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_PerformanceRecord" (
    "id","externalReference","instrument","direction","timeframe","entry","exit","outcome",
    "grossReturnPct","netReturnPct","feesPct","openedAt","closedAt","methodologyVersion",
    "status","createdById","reviewerId","revokedById","submittedAt","approvedAt","revokedAt",
    "revocationReason","sourceUpdatedAt","createdAt","updatedAt"
)
SELECT
    "id","externalReference","instrument","direction","timeframe",
    CAST("entry" AS TEXT),
    CASE WHEN "exit" IS NULL THEN NULL ELSE CAST("exit" AS TEXT) END,
    "outcome",
    CASE WHEN "grossReturnPct" IS NULL THEN NULL ELSE CAST("grossReturnPct" AS TEXT) END,
    CASE WHEN "netReturnPct" IS NULL THEN NULL ELSE CAST("netReturnPct" AS TEXT) END,
    CASE WHEN "feesPct" IS NULL THEN NULL ELSE CAST("feesPct" AS TEXT) END,
    "openedAt","closedAt","methodologyVersion","status","createdById","reviewerId","revokedById",
    "submittedAt","approvedAt","revokedAt","revocationReason","sourceUpdatedAt","createdAt","updatedAt"
FROM "PerformanceRecord";

DROP TABLE "PerformanceRecord";
ALTER TABLE "new_PerformanceRecord" RENAME TO "PerformanceRecord";

CREATE UNIQUE INDEX "PerformanceRecord_externalReference_key"
ON "PerformanceRecord"("externalReference");
CREATE INDEX "PerformanceRecord_status_openedAt_idx"
ON "PerformanceRecord"("status","openedAt");
CREATE INDEX "PerformanceRecord_outcome_openedAt_idx"
ON "PerformanceRecord"("outcome","openedAt");
CREATE INDEX "PerformanceRecord_createdById_createdAt_idx"
ON "PerformanceRecord"("createdById","createdAt");

CREATE TRIGGER "PerformanceRecord_direction_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."direction" NOT IN ('LONG','SHORT')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceDirection'); END;
CREATE TRIGGER "PerformanceRecord_direction_update" BEFORE UPDATE OF "direction" ON "PerformanceRecord"
WHEN NEW."direction" NOT IN ('LONG','SHORT')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceDirection'); END;
CREATE TRIGGER "PerformanceRecord_outcome_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."outcome" NOT IN ('OPEN','WIN','LOSS','BREAKEVEN','CANCELLED')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceOutcome'); END;
CREATE TRIGGER "PerformanceRecord_outcome_update" BEFORE UPDATE OF "outcome" ON "PerformanceRecord"
WHEN NEW."outcome" NOT IN ('OPEN','WIN','LOSS','BREAKEVEN','CANCELLED')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceOutcome'); END;
CREATE TRIGGER "PerformanceRecord_status_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','REVOKED')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceStatus'); END;
CREATE TRIGGER "PerformanceRecord_status_update" BEFORE UPDATE OF "status" ON "PerformanceRecord"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','REVOKED')
BEGIN SELECT RAISE(ABORT,'Invalid PerformanceStatus'); END;

-- Numeric syntax, precision, scale, and sign are checked in the server write contract.
-- SQLite only enforces non-empty, bounded TEXT and non-numeric lifecycle invariants.
CREATE TRIGGER "PerformanceRecord_values_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN trim(NEW."entry")='' OR length(NEW."entry")>96
 OR (NEW."exit" IS NOT NULL AND (trim(NEW."exit")='' OR length(NEW."exit")>96))
 OR (NEW."grossReturnPct" IS NOT NULL AND (trim(NEW."grossReturnPct")='' OR length(NEW."grossReturnPct")>96))
 OR (NEW."netReturnPct" IS NOT NULL AND (trim(NEW."netReturnPct")='' OR length(NEW."netReturnPct")>96))
 OR (NEW."feesPct" IS NOT NULL AND (trim(NEW."feesPct")='' OR length(NEW."feesPct")>96))
 OR (NEW."closedAt" IS NOT NULL AND NEW."closedAt"<NEW."openedAt")
 OR (NEW."outcome"='OPEN' AND (NEW."exit" IS NOT NULL OR NEW."closedAt" IS NOT NULL))
 OR (NEW."outcome" IN ('WIN','LOSS','BREAKEVEN') AND (NEW."exit" IS NULL OR NEW."closedAt" IS NULL))
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','REVOKED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','REVOKED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='REVOKED' AND (NEW."revokedById" IS NULL OR NEW."revokedAt" IS NULL OR trim(coalesce(NEW."revocationReason",''))=''))
BEGIN SELECT RAISE(ABORT,'Invalid performance record values or lifecycle'); END;
CREATE TRIGGER "PerformanceRecord_values_update" BEFORE UPDATE ON "PerformanceRecord"
WHEN trim(NEW."entry")='' OR length(NEW."entry")>96
 OR (NEW."exit" IS NOT NULL AND (trim(NEW."exit")='' OR length(NEW."exit")>96))
 OR (NEW."grossReturnPct" IS NOT NULL AND (trim(NEW."grossReturnPct")='' OR length(NEW."grossReturnPct")>96))
 OR (NEW."netReturnPct" IS NOT NULL AND (trim(NEW."netReturnPct")='' OR length(NEW."netReturnPct")>96))
 OR (NEW."feesPct" IS NOT NULL AND (trim(NEW."feesPct")='' OR length(NEW."feesPct")>96))
 OR (NEW."closedAt" IS NOT NULL AND NEW."closedAt"<NEW."openedAt")
 OR (NEW."outcome"='OPEN' AND (NEW."exit" IS NOT NULL OR NEW."closedAt" IS NOT NULL))
 OR (NEW."outcome" IN ('WIN','LOSS','BREAKEVEN') AND (NEW."exit" IS NULL OR NEW."closedAt" IS NULL))
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','REVOKED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','REVOKED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='REVOKED' AND (NEW."revokedById" IS NULL OR NEW."revokedAt" IS NULL OR trim(coalesce(NEW."revocationReason",''))=''))
BEGIN SELECT RAISE(ABORT,'Invalid performance record values or lifecycle'); END;

PRAGMA foreign_keys=ON;
