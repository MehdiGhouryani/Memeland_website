-- Initial, reviewed domain foundation for MEMELAND.
-- Custom constraints and triggers below are intentionally stronger than Prisma's schema language.

CREATE TYPE "AdminRole" AS ENUM ('OWNER', 'EDITOR', 'ANALYST');
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "ProjectStatus" AS ENUM ('RESEARCHING', 'WATCHLIST', 'COVERED', 'ARCHIVED');
CREATE TYPE "PerformanceStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'REVOKED');
CREATE TYPE "PerformanceOutcome" AS ENUM ('OPEN', 'WIN', 'LOSS', 'BREAKEVEN', 'CANCELLED');
CREATE TYPE "PerformanceDirection" AS ENUM ('LONG', 'SHORT');
CREATE TYPE "AuditActorType" AS ENUM ('ADMIN', 'SYSTEM', 'ANONYMOUS');

CREATE TABLE "AdminUser" (
  "id" TEXT NOT NULL,
  "email" VARCHAR(320) NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "displayName" VARCHAR(120) NOT NULL,
  "role" "AdminRole" NOT NULL DEFAULT 'EDITOR',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdminUser_email_normalized_check" CHECK ("email" = lower(btrim("email")))
);
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

CREATE TABLE "AdminSession" (
  "id" TEXT NOT NULL,
  "adminUserId" TEXT NOT NULL,
  "tokenHash" CHAR(64) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "lastSeenAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AdminSession_token_hash_check" CHECK ("tokenHash" ~ '^[0-9a-f]{64}$'),
  CONSTRAINT "AdminSession_expiry_check" CHECK ("expiresAt" > "createdAt"),
  CONSTRAINT "AdminSession_revocation_check" CHECK ("revokedAt" IS NULL OR "revokedAt" >= "createdAt")
);
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");
CREATE INDEX "AdminSession_adminUserId_expiresAt_idx" ON "AdminSession"("adminUserId", "expiresAt");
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");
ALTER TABLE "AdminSession" ADD CONSTRAINT "AdminSession_adminUserId_fkey"
  FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ArticleCategory" (
  "id" TEXT NOT NULL,
  "key" VARCHAR(80) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ArticleCategory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ArticleCategory_key_check" CHECK ("key" ~ '^[a-z0-9]+([_-][a-z0-9]+)*$')
);
CREATE UNIQUE INDEX "ArticleCategory_key_key" ON "ArticleCategory"("key");

CREATE TABLE "ArticleCategoryTranslation" (
  "id" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "locale" VARCHAR(35) NOT NULL,
  "label" VARCHAR(100) NOT NULL,
  "slug" VARCHAR(120) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ArticleCategoryTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ArticleCategoryTranslation_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  CONSTRAINT "ArticleCategoryTranslation_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE UNIQUE INDEX "ArticleCategoryTranslation_categoryId_locale_key" ON "ArticleCategoryTranslation"("categoryId", "locale");
CREATE UNIQUE INDEX "ArticleCategoryTranslation_locale_slug_key" ON "ArticleCategoryTranslation"("locale", "slug");
ALTER TABLE "ArticleCategoryTranslation" ADD CONSTRAINT "ArticleCategoryTranslation_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ArticleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Article" (
  "id" TEXT NOT NULL,
  "featured" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ArticleTranslation" (
  "id" TEXT NOT NULL,
  "articleId" TEXT NOT NULL,
  "categoryId" TEXT NOT NULL,
  "locale" VARCHAR(35) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "excerpt" VARCHAR(320) NOT NULL,
  "body" JSONB NOT NULL,
  "seoTitle" VARCHAR(180),
  "seoDescription" VARCHAR(320),
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "authorId" TEXT NOT NULL,
  "reviewerId" TEXT,
  "publisherId" TEXT,
  "submittedAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ArticleTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ArticleTranslation_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  CONSTRAINT "ArticleTranslation_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "ArticleTranslation_submission_check" CHECK ("status" NOT IN ('IN_REVIEW', 'APPROVED', 'PUBLISHED') OR "submittedAt" IS NOT NULL),
  CONSTRAINT "ArticleTranslation_approval_check" CHECK ("status" NOT IN ('APPROVED', 'PUBLISHED') OR ("reviewerId" IS NOT NULL AND "approvedAt" IS NOT NULL)),
  CONSTRAINT "ArticleTranslation_publication_check" CHECK ("status" <> 'PUBLISHED' OR ("publisherId" IS NOT NULL AND "publishedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "ArticleTranslation_articleId_locale_key" ON "ArticleTranslation"("articleId", "locale");
CREATE UNIQUE INDEX "ArticleTranslation_locale_slug_key" ON "ArticleTranslation"("locale", "slug");
CREATE INDEX "ArticleTranslation_status_publishedAt_idx" ON "ArticleTranslation"("status", "publishedAt");
CREATE INDEX "ArticleTranslation_categoryId_status_publishedAt_idx" ON "ArticleTranslation"("categoryId", "status", "publishedAt");
CREATE INDEX "ArticleTranslation_authorId_createdAt_idx" ON "ArticleTranslation"("authorId", "createdAt");
ALTER TABLE "ArticleTranslation" ADD CONSTRAINT "ArticleTranslation_articleId_fkey"
  FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslation" ADD CONSTRAINT "ArticleTranslation_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "ArticleCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslation" ADD CONSTRAINT "ArticleTranslation_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslation" ADD CONSTRAINT "ArticleTranslation_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslation" ADD CONSTRAINT "ArticleTranslation_publisherId_fkey"
  FOREIGN KEY ("publisherId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ArticleTranslationRevision" (
  "id" TEXT NOT NULL,
  "translationId" TEXT NOT NULL,
  "editorId" TEXT NOT NULL,
  "revisionNumber" INTEGER NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ArticleTranslationRevision_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ArticleTranslationRevision_version_check" CHECK ("revisionNumber" > 0 AND "schemaVersion" > 0)
);
CREATE UNIQUE INDEX "ArticleTranslationRevision_translationId_revisionNumber_key" ON "ArticleTranslationRevision"("translationId", "revisionNumber");
CREATE INDEX "ArticleTranslationRevision_translationId_createdAt_idx" ON "ArticleTranslationRevision"("translationId", "createdAt");
ALTER TABLE "ArticleTranslationRevision" ADD CONSTRAINT "ArticleTranslationRevision_translationId_fkey"
  FOREIGN KEY ("translationId") REFERENCES "ArticleTranslation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslationRevision" ADD CONSTRAINT "ArticleTranslationRevision_editorId_fkey"
  FOREIGN KEY ("editorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "Project" (
  "id" TEXT NOT NULL,
  "status" "ProjectStatus" NOT NULL DEFAULT 'RESEARCHING',
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "Project" ADD CONSTRAINT "Project_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectTranslation" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "locale" VARCHAR(35) NOT NULL,
  "slug" VARCHAR(180) NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "summary" VARCHAR(500) NOT NULL,
  "thesis" TEXT NOT NULL,
  "risks" JSONB NOT NULL,
  "catalysts" JSONB,
  "seoTitle" VARCHAR(180),
  "seoDescription" VARCHAR(320),
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "authorId" TEXT NOT NULL,
  "reviewerId" TEXT,
  "publisherId" TEXT,
  "submittedAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProjectTranslation_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  CONSTRAINT "ProjectTranslation_slug_check" CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT "ProjectTranslation_submission_check" CHECK ("status" NOT IN ('IN_REVIEW', 'APPROVED', 'PUBLISHED') OR "submittedAt" IS NOT NULL),
  CONSTRAINT "ProjectTranslation_approval_check" CHECK ("status" NOT IN ('APPROVED', 'PUBLISHED') OR ("reviewerId" IS NOT NULL AND "approvedAt" IS NOT NULL)),
  CONSTRAINT "ProjectTranslation_publication_check" CHECK ("status" <> 'PUBLISHED' OR ("publisherId" IS NOT NULL AND "publishedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "ProjectTranslation_projectId_locale_key" ON "ProjectTranslation"("projectId", "locale");
CREATE UNIQUE INDEX "ProjectTranslation_locale_slug_key" ON "ProjectTranslation"("locale", "slug");
CREATE INDEX "ProjectTranslation_status_publishedAt_idx" ON "ProjectTranslation"("status", "publishedAt");
CREATE INDEX "ProjectTranslation_authorId_createdAt_idx" ON "ProjectTranslation"("authorId", "createdAt");
ALTER TABLE "ProjectTranslation" ADD CONSTRAINT "ProjectTranslation_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectTranslation" ADD CONSTRAINT "ProjectTranslation_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectTranslation" ADD CONSTRAINT "ProjectTranslation_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectTranslation" ADD CONSTRAINT "ProjectTranslation_publisherId_fkey"
  FOREIGN KEY ("publisherId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectTranslationRevision" (
  "id" TEXT NOT NULL,
  "translationId" TEXT NOT NULL,
  "editorId" TEXT NOT NULL,
  "revisionNumber" INTEGER NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectTranslationRevision_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProjectTranslationRevision_version_check" CHECK ("revisionNumber" > 0 AND "schemaVersion" > 0)
);
CREATE UNIQUE INDEX "ProjectTranslationRevision_translationId_revisionNumber_key" ON "ProjectTranslationRevision"("translationId", "revisionNumber");
CREATE INDEX "ProjectTranslationRevision_translationId_createdAt_idx" ON "ProjectTranslationRevision"("translationId", "createdAt");
ALTER TABLE "ProjectTranslationRevision" ADD CONSTRAINT "ProjectTranslationRevision_translationId_fkey"
  FOREIGN KEY ("translationId") REFERENCES "ProjectTranslation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectTranslationRevision" ADD CONSTRAINT "ProjectTranslationRevision_editorId_fkey"
  FOREIGN KEY ("editorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectUpdate" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectUpdate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectUpdate_projectId_createdAt_idx" ON "ProjectUpdate"("projectId", "createdAt");
ALTER TABLE "ProjectUpdate" ADD CONSTRAINT "ProjectUpdate_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectUpdate" ADD CONSTRAINT "ProjectUpdate_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectUpdateTranslation" (
  "id" TEXT NOT NULL,
  "projectUpdateId" TEXT NOT NULL,
  "locale" VARCHAR(35) NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "body" JSONB NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  "authorId" TEXT NOT NULL,
  "reviewerId" TEXT,
  "publisherId" TEXT,
  "submittedAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "archivedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ProjectUpdateTranslation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProjectUpdateTranslation_locale_check" CHECK ("locale" ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  CONSTRAINT "ProjectUpdateTranslation_submission_check" CHECK ("status" NOT IN ('IN_REVIEW', 'APPROVED', 'PUBLISHED') OR "submittedAt" IS NOT NULL),
  CONSTRAINT "ProjectUpdateTranslation_approval_check" CHECK ("status" NOT IN ('APPROVED', 'PUBLISHED') OR ("reviewerId" IS NOT NULL AND "approvedAt" IS NOT NULL)),
  CONSTRAINT "ProjectUpdateTranslation_publication_check" CHECK ("status" <> 'PUBLISHED' OR ("publisherId" IS NOT NULL AND "publishedAt" IS NOT NULL))
);
CREATE UNIQUE INDEX "ProjectUpdateTranslation_projectUpdateId_locale_key" ON "ProjectUpdateTranslation"("projectUpdateId", "locale");
CREATE INDEX "ProjectUpdateTranslation_status_publishedAt_idx" ON "ProjectUpdateTranslation"("status", "publishedAt");
CREATE INDEX "ProjectUpdateTranslation_projectUpdateId_createdAt_idx" ON "ProjectUpdateTranslation"("projectUpdateId", "createdAt");
ALTER TABLE "ProjectUpdateTranslation" ADD CONSTRAINT "ProjectUpdateTranslation_projectUpdateId_fkey"
  FOREIGN KEY ("projectUpdateId") REFERENCES "ProjectUpdate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectUpdateTranslation" ADD CONSTRAINT "ProjectUpdateTranslation_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectUpdateTranslation" ADD CONSTRAINT "ProjectUpdateTranslation_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectUpdateTranslation" ADD CONSTRAINT "ProjectUpdateTranslation_publisherId_fkey"
  FOREIGN KEY ("publisherId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectUpdateTranslationRevision" (
  "id" TEXT NOT NULL,
  "translationId" TEXT NOT NULL,
  "editorId" TEXT NOT NULL,
  "revisionNumber" INTEGER NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProjectUpdateTranslationRevision_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProjectUpdateTranslationRevision_version_check" CHECK ("revisionNumber" > 0 AND "schemaVersion" > 0)
);
CREATE UNIQUE INDEX "ProjectUpdateTranslationRevision_translationId_revisionNumber_key" ON "ProjectUpdateTranslationRevision"("translationId", "revisionNumber");
CREATE INDEX "ProjectUpdateTranslationRevision_translationId_createdAt_idx" ON "ProjectUpdateTranslationRevision"("translationId", "createdAt");
ALTER TABLE "ProjectUpdateTranslationRevision" ADD CONSTRAINT "ProjectUpdateTranslationRevision_translationId_fkey"
  FOREIGN KEY ("translationId") REFERENCES "ProjectUpdateTranslation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectUpdateTranslationRevision" ADD CONSTRAINT "ProjectUpdateTranslationRevision_editorId_fkey"
  FOREIGN KEY ("editorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "SourceReference" (
  "id" TEXT NOT NULL,
  "canonicalUrl" VARCHAR(2048) NOT NULL,
  "title" VARCHAR(300) NOT NULL,
  "publisher" VARCHAR(180),
  "publishedAt" TIMESTAMP(3),
  "retrievedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "addedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SourceReference_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SourceReference_url_check" CHECK ("canonicalUrl" ~ '^https?://')
);
CREATE UNIQUE INDEX "SourceReference_canonicalUrl_key" ON "SourceReference"("canonicalUrl");
CREATE INDEX "SourceReference_publisher_publishedAt_idx" ON "SourceReference"("publisher", "publishedAt");
ALTER TABLE "SourceReference" ADD CONSTRAINT "SourceReference_addedById_fkey"
  FOREIGN KEY ("addedById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ArticleTranslationSource" (
  "translationId" TEXT NOT NULL,
  "sourceReferenceId" TEXT NOT NULL,
  CONSTRAINT "ArticleTranslationSource_pkey" PRIMARY KEY ("translationId", "sourceReferenceId")
);
CREATE INDEX "ArticleTranslationSource_sourceReferenceId_idx" ON "ArticleTranslationSource"("sourceReferenceId");
ALTER TABLE "ArticleTranslationSource" ADD CONSTRAINT "ArticleTranslationSource_translationId_fkey"
  FOREIGN KEY ("translationId") REFERENCES "ArticleTranslation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArticleTranslationSource" ADD CONSTRAINT "ArticleTranslationSource_sourceReferenceId_fkey"
  FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ProjectTranslationSource" (
  "translationId" TEXT NOT NULL,
  "sourceReferenceId" TEXT NOT NULL,
  CONSTRAINT "ProjectTranslationSource_pkey" PRIMARY KEY ("translationId", "sourceReferenceId")
);
CREATE INDEX "ProjectTranslationSource_sourceReferenceId_idx" ON "ProjectTranslationSource"("sourceReferenceId");
ALTER TABLE "ProjectTranslationSource" ADD CONSTRAINT "ProjectTranslationSource_translationId_fkey"
  FOREIGN KEY ("translationId") REFERENCES "ProjectTranslation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ProjectTranslationSource" ADD CONSTRAINT "ProjectTranslationSource_sourceReferenceId_fkey"
  FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "PerformanceRecord" (
  "id" TEXT NOT NULL,
  "externalReference" VARCHAR(160),
  "instrument" VARCHAR(80) NOT NULL,
  "direction" "PerformanceDirection" NOT NULL,
  "timeframe" VARCHAR(32) NOT NULL,
  "entry" DECIMAL(24,10) NOT NULL,
  "exit" DECIMAL(24,10),
  "outcome" "PerformanceOutcome" NOT NULL DEFAULT 'OPEN',
  "grossReturnPct" DECIMAL(16,6),
  "netReturnPct" DECIMAL(16,6),
  "feesPct" DECIMAL(16,6),
  "openedAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3),
  "methodologyVersion" VARCHAR(50) NOT NULL,
  "status" "PerformanceStatus" NOT NULL DEFAULT 'DRAFT',
  "createdById" TEXT NOT NULL,
  "reviewerId" TEXT,
  "revokedById" TEXT,
  "submittedAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "revocationReason" VARCHAR(500),
  "sourceUpdatedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PerformanceRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceRecord_entry_check" CHECK ("entry" > 0 AND ("exit" IS NULL OR "exit" > 0)),
  CONSTRAINT "PerformanceRecord_fees_check" CHECK ("feesPct" IS NULL OR "feesPct" >= 0),
  CONSTRAINT "PerformanceRecord_dates_check" CHECK ("closedAt" IS NULL OR "closedAt" >= "openedAt"),
  CONSTRAINT "PerformanceRecord_outcome_check" CHECK (
    ("outcome" <> 'OPEN' OR ("exit" IS NULL AND "closedAt" IS NULL)) AND
    ("outcome" NOT IN ('WIN', 'LOSS', 'BREAKEVEN') OR ("exit" IS NOT NULL AND "closedAt" IS NOT NULL))
  ),
  CONSTRAINT "PerformanceRecord_submission_check" CHECK ("status" NOT IN ('IN_REVIEW', 'APPROVED', 'REVOKED') OR "submittedAt" IS NOT NULL),
  CONSTRAINT "PerformanceRecord_approval_check" CHECK ("status" NOT IN ('APPROVED', 'REVOKED') OR ("reviewerId" IS NOT NULL AND "approvedAt" IS NOT NULL)),
  CONSTRAINT "PerformanceRecord_revocation_check" CHECK ("status" <> 'REVOKED' OR ("revokedById" IS NOT NULL AND "revokedAt" IS NOT NULL AND length(btrim("revocationReason")) > 0))
);
CREATE UNIQUE INDEX "PerformanceRecord_externalReference_key" ON "PerformanceRecord"("externalReference");
CREATE INDEX "PerformanceRecord_status_openedAt_idx" ON "PerformanceRecord"("status", "openedAt");
CREATE INDEX "PerformanceRecord_outcome_openedAt_idx" ON "PerformanceRecord"("outcome", "openedAt");
CREATE INDEX "PerformanceRecord_createdById_createdAt_idx" ON "PerformanceRecord"("createdById", "createdAt");
ALTER TABLE "PerformanceRecord" ADD CONSTRAINT "PerformanceRecord_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PerformanceRecord" ADD CONSTRAINT "PerformanceRecord_reviewerId_fkey"
  FOREIGN KEY ("reviewerId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PerformanceRecord" ADD CONSTRAINT "PerformanceRecord_revokedById_fkey"
  FOREIGN KEY ("revokedById") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "PerformanceRecordRevision" (
  "id" TEXT NOT NULL,
  "performanceRecordId" TEXT NOT NULL,
  "editorId" TEXT NOT NULL,
  "revisionNumber" INTEGER NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PerformanceRecordRevision_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceRecordRevision_version_check" CHECK ("revisionNumber" > 0 AND "schemaVersion" > 0)
);
CREATE UNIQUE INDEX "PerformanceRecordRevision_performanceRecordId_revisionNumber_key" ON "PerformanceRecordRevision"("performanceRecordId", "revisionNumber");
CREATE INDEX "PerformanceRecordRevision_performanceRecordId_createdAt_idx" ON "PerformanceRecordRevision"("performanceRecordId", "createdAt");
ALTER TABLE "PerformanceRecordRevision" ADD CONSTRAINT "PerformanceRecordRevision_performanceRecordId_fkey"
  FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PerformanceRecordRevision" ADD CONSTRAINT "PerformanceRecordRevision_editorId_fkey"
  FOREIGN KEY ("editorId") REFERENCES "AdminUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "PerformanceObservation" (
  "id" TEXT NOT NULL,
  "sourceSystem" VARCHAR(80) NOT NULL,
  "externalReference" VARCHAR(180) NOT NULL,
  "payload" JSONB NOT NULL,
  "payloadSchemaVersion" INTEGER NOT NULL DEFAULT 1,
  "payloadSha256" CHAR(64) NOT NULL,
  "observedAt" TIMESTAMP(3) NOT NULL,
  "performanceRecordId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PerformanceObservation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceObservation_payload_check" CHECK ("payloadSchemaVersion" > 0 AND "payloadSha256" ~ '^[0-9a-f]{64}$')
);
CREATE UNIQUE INDEX "PerformanceObservation_sourceSystem_externalReference_payloadSha256_key"
  ON "PerformanceObservation"("sourceSystem", "externalReference", "payloadSha256");
CREATE INDEX "PerformanceObservation_sourceSystem_externalReference_observedAt_idx"
  ON "PerformanceObservation"("sourceSystem", "externalReference", "observedAt");
CREATE INDEX "PerformanceObservation_performanceRecordId_idx" ON "PerformanceObservation"("performanceRecordId");
ALTER TABLE "PerformanceObservation" ADD CONSTRAINT "PerformanceObservation_performanceRecordId_fkey"
  FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PerformanceRecordSource" (
  "performanceRecordId" TEXT NOT NULL,
  "sourceReferenceId" TEXT NOT NULL,
  CONSTRAINT "PerformanceRecordSource_pkey" PRIMARY KEY ("performanceRecordId", "sourceReferenceId")
);
CREATE INDEX "PerformanceRecordSource_sourceReferenceId_idx" ON "PerformanceRecordSource"("sourceReferenceId");
ALTER TABLE "PerformanceRecordSource" ADD CONSTRAINT "PerformanceRecordSource_performanceRecordId_fkey"
  FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PerformanceRecordSource" ADD CONSTRAINT "PerformanceRecordSource_sourceReferenceId_fkey"
  FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL,
  "actorType" "AuditActorType" NOT NULL DEFAULT 'SYSTEM',
  "actorAdminId" TEXT,
  "action" VARCHAR(120) NOT NULL,
  "targetType" VARCHAR(80),
  "targetId" VARCHAR(180),
  "correlationId" VARCHAR(120),
  "metadata" JSONB,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "ipHash" CHAR(64),
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditEvent_version_check" CHECK ("schemaVersion" > 0),
  CONSTRAINT "AuditEvent_ip_hash_check" CHECK ("ipHash" IS NULL OR "ipHash" ~ '^[0-9a-f]{64}$')
);
CREATE INDEX "AuditEvent_actorAdminId_occurredAt_idx" ON "AuditEvent"("actorAdminId", "occurredAt");
CREATE INDEX "AuditEvent_targetType_targetId_occurredAt_idx" ON "AuditEvent"("targetType", "targetId", "occurredAt");
CREATE INDEX "AuditEvent_correlationId_idx" ON "AuditEvent"("correlationId");

-- Revisions and audit events are append-only. Correct a record by appending a new revision/event.
CREATE OR REPLACE FUNCTION "reject_immutable_row_mutation"()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'This record is immutable; append a new revision or event instead.'
    USING ERRCODE = '55000';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ArticleTranslationRevision_immutable"
  BEFORE UPDATE OR DELETE ON "ArticleTranslationRevision"
  FOR EACH ROW EXECUTE FUNCTION "reject_immutable_row_mutation"();
CREATE TRIGGER "ProjectTranslationRevision_immutable"
  BEFORE UPDATE OR DELETE ON "ProjectTranslationRevision"
  FOR EACH ROW EXECUTE FUNCTION "reject_immutable_row_mutation"();
CREATE TRIGGER "ProjectUpdateTranslationRevision_immutable"
  BEFORE UPDATE OR DELETE ON "ProjectUpdateTranslationRevision"
  FOR EACH ROW EXECUTE FUNCTION "reject_immutable_row_mutation"();
CREATE TRIGGER "PerformanceRecordRevision_immutable"
  BEFORE UPDATE OR DELETE ON "PerformanceRecordRevision"
  FOR EACH ROW EXECUTE FUNCTION "reject_immutable_row_mutation"();
CREATE TRIGGER "AuditEvent_immutable"
  BEFORE UPDATE OR DELETE ON "AuditEvent"
  FOR EACH ROW EXECUTE FUNCTION "reject_immutable_row_mutation"();
