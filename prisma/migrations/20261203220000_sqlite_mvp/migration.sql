-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'EDITOR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AdminSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminUserId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "lastSeenAt" DATETIME,
    "revokedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminSession_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ArticleCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ArticleCategoryTranslation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categoryId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ArticleCategoryTranslation_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ArticleCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Article" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ArticleTranslation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "articleId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "publisherId" TEXT,
    "submittedAt" DATETIME,
    "approvedAt" DATETIME,
    "publishedAt" DATETIME,
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ArticleTranslation_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslation_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ArticleCategory" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslation_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslation_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslation_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ArticleTranslationRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "translationId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ArticleTranslationRevision_translationId_fkey" FOREIGN KEY ("translationId") REFERENCES "ArticleTranslation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslationRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'RESEARCHING',
    "createdById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectTranslation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "thesis" TEXT NOT NULL,
    "risks" JSONB NOT NULL,
    "catalysts" JSONB,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "publisherId" TEXT,
    "submittedAt" DATETIME,
    "approvedAt" DATETIME,
    "publishedAt" DATETIME,
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProjectTranslation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectTranslation_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectTranslation_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectTranslation_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectTranslationRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "translationId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectTranslationRevision_translationId_fkey" FOREIGN KEY ("translationId") REFERENCES "ProjectTranslation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectTranslationRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectUpdate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProjectUpdate_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectUpdate_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectUpdateTranslation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectUpdateId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "authorId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "publisherId" TEXT,
    "submittedAt" DATETIME,
    "approvedAt" DATETIME,
    "publishedAt" DATETIME,
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProjectUpdateTranslation_projectUpdateId_fkey" FOREIGN KEY ("projectUpdateId") REFERENCES "ProjectUpdate" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectUpdateTranslation_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectUpdateTranslation_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectUpdateTranslation_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectUpdateTranslationRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "translationId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectUpdateTranslationRevision_translationId_fkey" FOREIGN KEY ("translationId") REFERENCES "ProjectUpdateTranslation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectUpdateTranslationRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SourceReference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "canonicalUrl" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "publisher" TEXT,
    "publishedAt" DATETIME,
    "retrievedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "addedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SourceReference_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "AdminUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ArticleTranslationSource" (
    "translationId" TEXT NOT NULL,
    "sourceReferenceId" TEXT NOT NULL,

    PRIMARY KEY ("translationId", "sourceReferenceId"),
    CONSTRAINT "ArticleTranslationSource_translationId_fkey" FOREIGN KEY ("translationId") REFERENCES "ArticleTranslation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArticleTranslationSource_sourceReferenceId_fkey" FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectTranslationSource" (
    "translationId" TEXT NOT NULL,
    "sourceReferenceId" TEXT NOT NULL,

    PRIMARY KEY ("translationId", "sourceReferenceId"),
    CONSTRAINT "ProjectTranslationSource_translationId_fkey" FOREIGN KEY ("translationId") REFERENCES "ProjectTranslation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectTranslationSource_sourceReferenceId_fkey" FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PerformanceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalReference" TEXT,
    "instrument" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "entry" DECIMAL NOT NULL,
    "exit" DECIMAL,
    "outcome" TEXT NOT NULL DEFAULT 'OPEN',
    "grossReturnPct" DECIMAL,
    "netReturnPct" DECIMAL,
    "feesPct" DECIMAL,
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

-- CreateTable
CREATE TABLE "PerformanceRecordRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "performanceRecordId" TEXT NOT NULL,
    "editorId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "snapshot" JSONB NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PerformanceRecordRevision_performanceRecordId_fkey" FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PerformanceRecordRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PerformanceObservation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceSystem" TEXT NOT NULL,
    "externalReference" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "payloadSchemaVersion" INTEGER NOT NULL DEFAULT 1,
    "payloadSha256" TEXT NOT NULL,
    "observedAt" DATETIME NOT NULL,
    "performanceRecordId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PerformanceObservation_performanceRecordId_fkey" FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PerformanceRecordSource" (
    "performanceRecordId" TEXT NOT NULL,
    "sourceReferenceId" TEXT NOT NULL,

    PRIMARY KEY ("performanceRecordId", "sourceReferenceId"),
    CONSTRAINT "PerformanceRecordSource_performanceRecordId_fkey" FOREIGN KEY ("performanceRecordId") REFERENCES "PerformanceRecord" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PerformanceRecordSource_sourceReferenceId_fkey" FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorType" TEXT NOT NULL DEFAULT 'SYSTEM',
    "actorAdminId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "correlationId" TEXT,
    "metadata" JSONB,
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "ipHash" TEXT,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminSession_tokenHash_key" ON "AdminSession"("tokenHash");

-- CreateIndex
CREATE INDEX "AdminSession_adminUserId_expiresAt_idx" ON "AdminSession"("adminUserId", "expiresAt");

-- CreateIndex
CREATE INDEX "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleCategory_key_key" ON "ArticleCategory"("key");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleCategoryTranslation_categoryId_locale_key" ON "ArticleCategoryTranslation"("categoryId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleCategoryTranslation_locale_slug_key" ON "ArticleCategoryTranslation"("locale", "slug");

-- CreateIndex
CREATE INDEX "ArticleTranslation_status_publishedAt_idx" ON "ArticleTranslation"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "ArticleTranslation_categoryId_status_publishedAt_idx" ON "ArticleTranslation"("categoryId", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "ArticleTranslation_authorId_createdAt_idx" ON "ArticleTranslation"("authorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleTranslation_articleId_locale_key" ON "ArticleTranslation"("articleId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleTranslation_locale_slug_key" ON "ArticleTranslation"("locale", "slug");

-- CreateIndex
CREATE INDEX "ArticleTranslationRevision_translationId_createdAt_idx" ON "ArticleTranslationRevision"("translationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleTranslationRevision_translationId_revisionNumber_key" ON "ArticleTranslationRevision"("translationId", "revisionNumber");

-- CreateIndex
CREATE INDEX "ProjectTranslation_status_publishedAt_idx" ON "ProjectTranslation"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "ProjectTranslation_authorId_createdAt_idx" ON "ProjectTranslation"("authorId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTranslation_projectId_locale_key" ON "ProjectTranslation"("projectId", "locale");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTranslation_locale_slug_key" ON "ProjectTranslation"("locale", "slug");

-- CreateIndex
CREATE INDEX "ProjectTranslationRevision_translationId_createdAt_idx" ON "ProjectTranslationRevision"("translationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTranslationRevision_translationId_revisionNumber_key" ON "ProjectTranslationRevision"("translationId", "revisionNumber");

-- CreateIndex
CREATE INDEX "ProjectUpdate_projectId_createdAt_idx" ON "ProjectUpdate"("projectId", "createdAt");

-- CreateIndex
CREATE INDEX "ProjectUpdateTranslation_status_publishedAt_idx" ON "ProjectUpdateTranslation"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "ProjectUpdateTranslation_projectUpdateId_createdAt_idx" ON "ProjectUpdateTranslation"("projectUpdateId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectUpdateTranslation_projectUpdateId_locale_key" ON "ProjectUpdateTranslation"("projectUpdateId", "locale");

-- CreateIndex
CREATE INDEX "ProjectUpdateTranslationRevision_translationId_createdAt_idx" ON "ProjectUpdateTranslationRevision"("translationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectUpdateTranslationRevision_translationId_revisionNumber_key" ON "ProjectUpdateTranslationRevision"("translationId", "revisionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "SourceReference_canonicalUrl_key" ON "SourceReference"("canonicalUrl");

-- CreateIndex
CREATE INDEX "SourceReference_publisher_publishedAt_idx" ON "SourceReference"("publisher", "publishedAt");

-- CreateIndex
CREATE INDEX "ArticleTranslationSource_sourceReferenceId_idx" ON "ArticleTranslationSource"("sourceReferenceId");

-- CreateIndex
CREATE INDEX "ProjectTranslationSource_sourceReferenceId_idx" ON "ProjectTranslationSource"("sourceReferenceId");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceRecord_externalReference_key" ON "PerformanceRecord"("externalReference");

-- CreateIndex
CREATE INDEX "PerformanceRecord_status_openedAt_idx" ON "PerformanceRecord"("status", "openedAt");

-- CreateIndex
CREATE INDEX "PerformanceRecord_outcome_openedAt_idx" ON "PerformanceRecord"("outcome", "openedAt");

-- CreateIndex
CREATE INDEX "PerformanceRecord_createdById_createdAt_idx" ON "PerformanceRecord"("createdById", "createdAt");

-- CreateIndex
CREATE INDEX "PerformanceRecordRevision_performanceRecordId_createdAt_idx" ON "PerformanceRecordRevision"("performanceRecordId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceRecordRevision_performanceRecordId_revisionNumber_key" ON "PerformanceRecordRevision"("performanceRecordId", "revisionNumber");

-- CreateIndex
CREATE INDEX "PerformanceObservation_sourceSystem_externalReference_observedAt_idx" ON "PerformanceObservation"("sourceSystem", "externalReference", "observedAt");

-- CreateIndex
CREATE INDEX "PerformanceObservation_performanceRecordId_idx" ON "PerformanceObservation"("performanceRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceObservation_sourceSystem_externalReference_payloadSha256_key" ON "PerformanceObservation"("sourceSystem", "externalReference", "payloadSha256");

-- CreateIndex
CREATE INDEX "PerformanceRecordSource_sourceReferenceId_idx" ON "PerformanceRecordSource"("sourceReferenceId");

-- CreateIndex
CREATE INDEX "AuditEvent_actorAdminId_occurredAt_idx" ON "AuditEvent"("actorAdminId", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditEvent_targetType_targetId_occurredAt_idx" ON "AuditEvent"("targetType", "targetId", "occurredAt");

-- CreateIndex
CREATE INDEX "AuditEvent_correlationId_idx" ON "AuditEvent"("correlationId");

-- SQLite-specific integrity rules that Prisma Schema Language cannot express for this provider.
-- Shared Zod contracts remain the authoritative write boundary; these triggers also protect raw SQL.

-- Limit the active MVP locales. Add a locale only after adding app strings and route support.
CREATE TRIGGER "ArticleCategoryTranslation_locale_insert" BEFORE INSERT ON "ArticleCategoryTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ArticleCategoryTranslation_locale_update" BEFORE UPDATE OF "locale" ON "ArticleCategoryTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ArticleTranslation_locale_insert" BEFORE INSERT ON "ArticleTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ArticleTranslation_locale_update" BEFORE UPDATE OF "locale" ON "ArticleTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ProjectTranslation_locale_insert" BEFORE INSERT ON "ProjectTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ProjectTranslation_locale_update" BEFORE UPDATE OF "locale" ON "ProjectTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ProjectUpdateTranslation_locale_insert" BEFORE INSERT ON "ProjectUpdateTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;
CREATE TRIGGER "ProjectUpdateTranslation_locale_update" BEFORE UPDATE OF "locale" ON "ProjectUpdateTranslation"
WHEN NEW."locale" NOT IN ('en','fa') BEGIN SELECT RAISE(ABORT,'Unsupported content locale'); END;

-- Prisma validates enums at the Client layer; SQLite stores enum columns as TEXT.
CREATE TRIGGER "AdminUser_role_insert" BEFORE INSERT ON "AdminUser"
WHEN NEW."role" NOT IN ('OWNER','EDITOR','ANALYST') BEGIN SELECT RAISE(ABORT,'Invalid AdminRole'); END;
CREATE TRIGGER "AdminUser_role_update" BEFORE UPDATE OF "role" ON "AdminUser"
WHEN NEW."role" NOT IN ('OWNER','EDITOR','ANALYST') BEGIN SELECT RAISE(ABORT,'Invalid AdminRole'); END;

CREATE TRIGGER "ArticleTranslation_status_insert" BEFORE INSERT ON "ArticleTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;
CREATE TRIGGER "ArticleTranslation_status_update" BEFORE UPDATE OF "status" ON "ArticleTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;
CREATE TRIGGER "ProjectTranslation_status_insert" BEFORE INSERT ON "ProjectTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;
CREATE TRIGGER "ProjectTranslation_status_update" BEFORE UPDATE OF "status" ON "ProjectTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;
CREATE TRIGGER "ProjectUpdateTranslation_status_insert" BEFORE INSERT ON "ProjectUpdateTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;
CREATE TRIGGER "ProjectUpdateTranslation_status_update" BEFORE UPDATE OF "status" ON "ProjectUpdateTranslation"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ContentStatus'); END;

CREATE TRIGGER "Project_status_insert" BEFORE INSERT ON "Project"
WHEN NEW."status" NOT IN ('RESEARCHING','WATCHLIST','COVERED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ProjectStatus'); END;
CREATE TRIGGER "Project_status_update" BEFORE UPDATE OF "status" ON "Project"
WHEN NEW."status" NOT IN ('RESEARCHING','WATCHLIST','COVERED','ARCHIVED') BEGIN SELECT RAISE(ABORT,'Invalid ProjectStatus'); END;

CREATE TRIGGER "PerformanceRecord_direction_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."direction" NOT IN ('LONG','SHORT') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceDirection'); END;
CREATE TRIGGER "PerformanceRecord_direction_update" BEFORE UPDATE OF "direction" ON "PerformanceRecord"
WHEN NEW."direction" NOT IN ('LONG','SHORT') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceDirection'); END;
CREATE TRIGGER "PerformanceRecord_outcome_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."outcome" NOT IN ('OPEN','WIN','LOSS','BREAKEVEN','CANCELLED') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceOutcome'); END;
CREATE TRIGGER "PerformanceRecord_outcome_update" BEFORE UPDATE OF "outcome" ON "PerformanceRecord"
WHEN NEW."outcome" NOT IN ('OPEN','WIN','LOSS','BREAKEVEN','CANCELLED') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceOutcome'); END;
CREATE TRIGGER "PerformanceRecord_status_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','REVOKED') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceStatus'); END;
CREATE TRIGGER "PerformanceRecord_status_update" BEFORE UPDATE OF "status" ON "PerformanceRecord"
WHEN NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','REVOKED') BEGIN SELECT RAISE(ABORT,'Invalid PerformanceStatus'); END;
CREATE TRIGGER "AuditEvent_actor_insert" BEFORE INSERT ON "AuditEvent"
WHEN NEW."actorType" NOT IN ('ADMIN','SYSTEM','ANONYMOUS') BEGIN SELECT RAISE(ABORT,'Invalid AuditActorType'); END;
CREATE TRIGGER "AuditEvent_actor_update" BEFORE UPDATE OF "actorType" ON "AuditEvent"
WHEN NEW."actorType" NOT IN ('ADMIN','SYSTEM','ANONYMOUS') BEGIN SELECT RAISE(ABORT,'Invalid AuditActorType'); END;

-- Safe, lowercase, single-segment Unicode slugs. NFC and Unicode letter/number rules are enforced by Zod.
CREATE TRIGGER "ArticleCategoryTranslation_slug_insert" BEFORE INSERT ON "ArticleCategoryTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;
CREATE TRIGGER "ArticleCategoryTranslation_slug_update" BEFORE UPDATE OF "slug" ON "ArticleCategoryTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;
CREATE TRIGGER "ArticleTranslation_slug_insert" BEFORE INSERT ON "ArticleTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;
CREATE TRIGGER "ArticleTranslation_slug_update" BEFORE UPDATE OF "slug" ON "ArticleTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;
CREATE TRIGGER "ProjectTranslation_slug_insert" BEFORE INSERT ON "ProjectTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;
CREATE TRIGGER "ProjectTranslation_slug_update" BEFORE UPDATE OF "slug" ON "ProjectTranslation"
WHEN NEW."slug"='' OR NEW."slug"!=lower(NEW."slug") OR instr(NEW."slug",'/')>0 OR instr(NEW."slug",'?')>0 OR instr(NEW."slug",'#')>0 OR instr(NEW."slug",'%')>0 OR instr(NEW."slug",' ')>0 OR instr(NEW."slug",char(9))>0 OR instr(NEW."slug",'--')>0 OR substr(NEW."slug",1,1)='-' OR substr(NEW."slug",-1,1)='-'
BEGIN SELECT RAISE(ABORT,'Invalid localized slug'); END;

CREATE TRIGGER "AdminUser_email_insert" BEFORE INSERT ON "AdminUser"
WHEN NEW."email"!=lower(trim(NEW."email")) BEGIN SELECT RAISE(ABORT,'Admin email must be normalized'); END;
CREATE TRIGGER "AdminUser_email_update" BEFORE UPDATE OF "email" ON "AdminUser"
WHEN NEW."email"!=lower(trim(NEW."email")) BEGIN SELECT RAISE(ABORT,'Admin email must be normalized'); END;

CREATE TRIGGER "AdminSession_token_insert" BEFORE INSERT ON "AdminSession"
WHEN length(NEW."tokenHash")!=64 OR NEW."tokenHash" GLOB '*[^0-9a-f]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token hash'); END;
CREATE TRIGGER "AdminSession_token_update" BEFORE UPDATE OF "tokenHash" ON "AdminSession"
WHEN length(NEW."tokenHash")!=64 OR NEW."tokenHash" GLOB '*[^0-9a-f]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token hash'); END;
CREATE TRIGGER "AdminSession_dates_insert" BEFORE INSERT ON "AdminSession"
WHEN NEW."expiresAt"<=NEW."createdAt" OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid session timestamps'); END;
CREATE TRIGGER "AdminSession_dates_update" BEFORE UPDATE OF "expiresAt","createdAt","revokedAt" ON "AdminSession"
WHEN NEW."expiresAt"<=NEW."createdAt" OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid session timestamps'); END;

-- Lifecycle checks are triggered for INSERT and every subsequent UPDATE.
CREATE TRIGGER "ArticleTranslation_lifecycle_insert" BEFORE INSERT ON "ArticleTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete article lifecycle'); END;
CREATE TRIGGER "ArticleTranslation_lifecycle_update" BEFORE UPDATE ON "ArticleTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete article lifecycle'); END;
CREATE TRIGGER "ProjectTranslation_lifecycle_insert" BEFORE INSERT ON "ProjectTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete project lifecycle'); END;
CREATE TRIGGER "ProjectTranslation_lifecycle_update" BEFORE UPDATE ON "ProjectTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete project lifecycle'); END;
CREATE TRIGGER "ProjectUpdateTranslation_lifecycle_insert" BEFORE INSERT ON "ProjectUpdateTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete project update lifecycle'); END;
CREATE TRIGGER "ProjectUpdateTranslation_lifecycle_update" BEFORE UPDATE ON "ProjectUpdateTranslation"
WHEN (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Incomplete project update lifecycle'); END;

CREATE TRIGGER "ArticleTranslation_body_json_insert" BEFORE INSERT ON "ArticleTranslation"
WHEN json_valid(NEW."body")=0 BEGIN SELECT RAISE(ABORT,'Article body must be valid JSON'); END;
CREATE TRIGGER "ArticleTranslation_body_json_update" BEFORE UPDATE OF "body" ON "ArticleTranslation"
WHEN json_valid(NEW."body")=0 BEGIN SELECT RAISE(ABORT,'Article body must be valid JSON'); END;
CREATE TRIGGER "ProjectTranslation_json_insert" BEFORE INSERT ON "ProjectTranslation"
WHEN json_valid(NEW."risks")=0 OR (NEW."catalysts" IS NOT NULL AND json_valid(NEW."catalysts")=0)
BEGIN SELECT RAISE(ABORT,'Project fields must be valid JSON'); END;
CREATE TRIGGER "ProjectTranslation_json_update" BEFORE UPDATE OF "risks","catalysts" ON "ProjectTranslation"
WHEN json_valid(NEW."risks")=0 OR (NEW."catalysts" IS NOT NULL AND json_valid(NEW."catalysts")=0)
BEGIN SELECT RAISE(ABORT,'Project fields must be valid JSON'); END;
CREATE TRIGGER "ProjectUpdateTranslation_body_json_insert" BEFORE INSERT ON "ProjectUpdateTranslation"
WHEN json_valid(NEW."body")=0 BEGIN SELECT RAISE(ABORT,'Project update body must be valid JSON'); END;
CREATE TRIGGER "ProjectUpdateTranslation_body_json_update" BEFORE UPDATE OF "body" ON "ProjectUpdateTranslation"
WHEN json_valid(NEW."body")=0 BEGIN SELECT RAISE(ABORT,'Project update body must be valid JSON'); END;
CREATE TRIGGER "AuditEvent_metadata_json_insert" BEFORE INSERT ON "AuditEvent"
WHEN NEW."metadata" IS NOT NULL AND json_valid(NEW."metadata")=0
BEGIN SELECT RAISE(ABORT,'Audit metadata must be valid JSON'); END;
CREATE TRIGGER "AuditEvent_metadata_json_update" BEFORE UPDATE OF "metadata" ON "AuditEvent"
WHEN NEW."metadata" IS NOT NULL AND json_valid(NEW."metadata")=0
BEGIN SELECT RAISE(ABORT,'Audit metadata must be valid JSON'); END;
CREATE TRIGGER "PerformanceObservation_payload_json_insert" BEFORE INSERT ON "PerformanceObservation"
WHEN json_valid(NEW."payload")=0 BEGIN SELECT RAISE(ABORT,'Observation payload must be valid JSON'); END;
CREATE TRIGGER "PerformanceObservation_payload_json_update" BEFORE UPDATE OF "payload" ON "PerformanceObservation"
WHEN json_valid(NEW."payload")=0 BEGIN SELECT RAISE(ABORT,'Observation payload must be valid JSON'); END;

CREATE TRIGGER "PerformanceRecord_values_insert" BEFORE INSERT ON "PerformanceRecord"
WHEN NEW."entry"<=0 OR (NEW."exit" IS NOT NULL AND NEW."exit"<=0)
 OR (NEW."feesPct" IS NOT NULL AND NEW."feesPct"<0)
 OR (NEW."closedAt" IS NOT NULL AND NEW."closedAt"<NEW."openedAt")
 OR (NEW."outcome"='OPEN' AND (NEW."exit" IS NOT NULL OR NEW."closedAt" IS NOT NULL))
 OR (NEW."outcome" IN ('WIN','LOSS','BREAKEVEN') AND (NEW."exit" IS NULL OR NEW."closedAt" IS NULL))
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','REVOKED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','REVOKED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='REVOKED' AND (NEW."revokedById" IS NULL OR NEW."revokedAt" IS NULL OR trim(coalesce(NEW."revocationReason",''))=''))
BEGIN SELECT RAISE(ABORT,'Invalid performance record values or lifecycle'); END;
CREATE TRIGGER "PerformanceRecord_values_update" BEFORE UPDATE ON "PerformanceRecord"
WHEN NEW."entry"<=0 OR (NEW."exit" IS NOT NULL AND NEW."exit"<=0)
 OR (NEW."feesPct" IS NOT NULL AND NEW."feesPct"<0)
 OR (NEW."closedAt" IS NOT NULL AND NEW."closedAt"<NEW."openedAt")
 OR (NEW."outcome"='OPEN' AND (NEW."exit" IS NOT NULL OR NEW."closedAt" IS NOT NULL))
 OR (NEW."outcome" IN ('WIN','LOSS','BREAKEVEN') AND (NEW."exit" IS NULL OR NEW."closedAt" IS NULL))
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','REVOKED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','REVOKED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='REVOKED' AND (NEW."revokedById" IS NULL OR NEW."revokedAt" IS NULL OR trim(coalesce(NEW."revocationReason",''))=''))
BEGIN SELECT RAISE(ABORT,'Invalid performance record values or lifecycle'); END;

CREATE TRIGGER "PerformanceObservation_hash_insert" BEFORE INSERT ON "PerformanceObservation"
WHEN NEW."payloadSchemaVersion"<=0 OR length(NEW."payloadSha256")!=64 OR NEW."payloadSha256" GLOB '*[^0-9a-f]*'
BEGIN SELECT RAISE(ABORT,'Invalid observation payload hash'); END;
CREATE TRIGGER "PerformanceObservation_hash_update" BEFORE UPDATE OF "payloadSchemaVersion","payloadSha256" ON "PerformanceObservation"
WHEN NEW."payloadSchemaVersion"<=0 OR length(NEW."payloadSha256")!=64 OR NEW."payloadSha256" GLOB '*[^0-9a-f]*'
BEGIN SELECT RAISE(ABORT,'Invalid observation payload hash'); END;
CREATE TRIGGER "AuditEvent_fields_insert" BEFORE INSERT ON "AuditEvent"
WHEN NEW."schemaVersion"<=0 OR (NEW."ipHash" IS NOT NULL AND (length(NEW."ipHash")!=64 OR NEW."ipHash" GLOB '*[^0-9a-f]*'))
BEGIN SELECT RAISE(ABORT,'Invalid audit fields'); END;
CREATE TRIGGER "AuditEvent_fields_update" BEFORE UPDATE OF "schemaVersion","ipHash" ON "AuditEvent"
WHEN NEW."schemaVersion"<=0 OR (NEW."ipHash" IS NOT NULL AND (length(NEW."ipHash")!=64 OR NEW."ipHash" GLOB '*[^0-9a-f]*'))
BEGIN SELECT RAISE(ABORT,'Invalid audit fields'); END;

-- Immutable revision and audit/event history.
CREATE TRIGGER "ArticleTranslationRevision_no_update" BEFORE UPDATE ON "ArticleTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "ArticleTranslationRevision_no_delete" BEFORE DELETE ON "ArticleTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "ProjectTranslationRevision_no_update" BEFORE UPDATE ON "ProjectTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "ProjectTranslationRevision_no_delete" BEFORE DELETE ON "ProjectTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "ProjectUpdateTranslationRevision_no_update" BEFORE UPDATE ON "ProjectUpdateTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "ProjectUpdateTranslationRevision_no_delete" BEFORE DELETE ON "ProjectUpdateTranslationRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "PerformanceRecordRevision_no_update" BEFORE UPDATE ON "PerformanceRecordRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "PerformanceRecordRevision_no_delete" BEFORE DELETE ON "PerformanceRecordRevision"
BEGIN SELECT RAISE(ABORT,'Revision history is append-only'); END;
CREATE TRIGGER "AuditEvent_no_update" BEFORE UPDATE ON "AuditEvent"
BEGIN SELECT RAISE(ABORT,'Audit events are append-only'); END;
CREATE TRIGGER "AuditEvent_no_delete" BEFORE DELETE ON "AuditEvent"
BEGIN SELECT RAISE(ABORT,'Audit events are append-only'); END;
