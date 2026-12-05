-- Trading setups are independent records attached to an Opportunity. Existing Project/Opportunity
-- rows, localized research, revisions and source links are not rewritten by this migration.

CREATE TABLE "OpportunityCall" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "projectId" TEXT NOT NULL,
  "setupNumber" INTEGER NOT NULL,
  "slug" TEXT NOT NULL,
  "deliveryType" TEXT NOT NULL,
  "horizon" TEXT NOT NULL,
  "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  "title" TEXT NOT NULL,
  "thesis" TEXT NOT NULL,
  "entryMin" TEXT NOT NULL,
  "entryMax" TEXT,
  "targetLevels" JSONB NOT NULL,
  "invalidationPrice" TEXT,
  "riskLevel" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "authorId" TEXT NOT NULL,
  "reviewerId" TEXT,
  "publisherId" TEXT,
  "submittedAt" DATETIME,
  "approvedAt" DATETIME,
  "publishedAt" DATETIME,
  "issuedAt" DATETIME,
  "archivedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "OpportunityCall_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCall_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCall_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCall_publisherId_fkey" FOREIGN KEY ("publisherId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "OpportunityCall_slug_key" ON "OpportunityCall"("slug");
CREATE UNIQUE INDEX "OpportunityCall_projectId_setupNumber_key" ON "OpportunityCall"("projectId","setupNumber");
CREATE INDEX "OpportunityCall_status_visibility_publishedAt_idx" ON "OpportunityCall"("status","visibility","publishedAt");
CREATE INDEX "OpportunityCall_authorId_createdAt_idx" ON "OpportunityCall"("authorId","createdAt");
CREATE INDEX "OpportunityCall_projectId_createdAt_idx" ON "OpportunityCall"("projectId","createdAt");

CREATE TABLE "OpportunityCallRevision" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "callId" TEXT NOT NULL,
  "editorId" TEXT NOT NULL,
  "revisionNumber" INTEGER NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "snapshot" JSONB NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OpportunityCallRevision_callId_fkey" FOREIGN KEY ("callId") REFERENCES "OpportunityCall" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCallRevision_editorId_fkey" FOREIGN KEY ("editorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "OpportunityCallRevision_callId_revisionNumber_key"
ON "OpportunityCallRevision"("callId","revisionNumber");
CREATE INDEX "OpportunityCallRevision_callId_createdAt_idx"
ON "OpportunityCallRevision"("callId","createdAt");

CREATE TABLE "OpportunityCallEvent" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "callId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "body" JSONB NOT NULL,
  "schemaVersion" INTEGER NOT NULL DEFAULT 1,
  "authorId" TEXT NOT NULL,
  "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OpportunityCallEvent_callId_fkey" FOREIGN KEY ("callId") REFERENCES "OpportunityCall" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCallEvent_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "AdminUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "OpportunityCallEvent_callId_occurredAt_idx"
ON "OpportunityCallEvent"("callId","occurredAt");

CREATE TABLE "OpportunityCallSource" (
  "callId" TEXT NOT NULL,
  "sourceReferenceId" TEXT NOT NULL,
  CONSTRAINT "OpportunityCallSource_callId_fkey" FOREIGN KEY ("callId") REFERENCES "OpportunityCall" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "OpportunityCallSource_sourceReferenceId_fkey" FOREIGN KEY ("sourceReferenceId") REFERENCES "SourceReference" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  PRIMARY KEY ("callId","sourceReferenceId")
);

CREATE INDEX "OpportunityCallSource_sourceReferenceId_idx"
ON "OpportunityCallSource"("sourceReferenceId");

CREATE TRIGGER "OpportunityCall_identity_insert"
BEFORE INSERT ON "OpportunityCall"
WHEN NEW."setupNumber"<=0
 OR NEW."deliveryType" NOT IN ('COMMUNITY_CALL','PERSONAL_ANALYSIS')
 OR NEW."horizon" NOT IN ('SHORT_TERM','MID_TERM')
 OR NEW."visibility" NOT IN ('PUBLIC','ALPHA_PLUS')
 OR NEW."riskLevel" NOT IN ('LOW','MEDIUM','HIGH','EXTREME')
 OR NEW."status"<>'DRAFT'
 OR trim(NEW."slug")=''
 OR length(NEW."slug")>180
 OR trim(NEW."title")=''
 OR length(NEW."title")>180
 OR trim(NEW."thesis")=''
 OR length(NEW."thesis")>12000
 OR trim(NEW."entryMin")=''
 OR length(NEW."entryMin")>96
 OR (NEW."entryMax" IS NOT NULL AND (trim(NEW."entryMax")='' OR length(NEW."entryMax")>96))
 OR (NEW."invalidationPrice" IS NOT NULL AND (trim(NEW."invalidationPrice")='' OR length(NEW."invalidationPrice")>96))
 OR json_valid(NEW."targetLevels")=0
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL OR NEW."issuedAt" IS NULL))
BEGIN SELECT RAISE(ABORT,'Invalid Call identity, terms or lifecycle'); END;

CREATE TRIGGER "OpportunityCall_identity_update"
BEFORE UPDATE ON "OpportunityCall"
WHEN NEW."setupNumber"<=0
 OR NEW."deliveryType" NOT IN ('COMMUNITY_CALL','PERSONAL_ANALYSIS')
 OR NEW."horizon" NOT IN ('SHORT_TERM','MID_TERM')
 OR NEW."visibility" NOT IN ('PUBLIC','ALPHA_PLUS')
 OR NEW."riskLevel" NOT IN ('LOW','MEDIUM','HIGH','EXTREME')
 OR NEW."status" NOT IN ('DRAFT','IN_REVIEW','APPROVED','PUBLISHED','ARCHIVED')
 OR trim(NEW."slug")=''
 OR length(NEW."slug")>180
 OR trim(NEW."title")=''
 OR length(NEW."title")>180
 OR trim(NEW."thesis")=''
 OR length(NEW."thesis")>12000
 OR trim(NEW."entryMin")=''
 OR length(NEW."entryMin")>96
 OR (NEW."entryMax" IS NOT NULL AND (trim(NEW."entryMax")='' OR length(NEW."entryMax")>96))
 OR (NEW."invalidationPrice" IS NOT NULL AND (trim(NEW."invalidationPrice")='' OR length(NEW."invalidationPrice")>96))
 OR json_valid(NEW."targetLevels")=0
 OR (NEW."status" IN ('IN_REVIEW','APPROVED','PUBLISHED') AND NEW."submittedAt" IS NULL)
 OR (NEW."status" IN ('APPROVED','PUBLISHED') AND (NEW."reviewerId" IS NULL OR NEW."approvedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (NEW."publisherId" IS NULL OR NEW."publishedAt" IS NULL OR NEW."issuedAt" IS NULL))
 OR (NEW."status"='PUBLISHED' AND (
      NEW."authorId"=NEW."reviewerId"
      OR NEW."authorId"=NEW."publisherId"
      OR NEW."reviewerId"=NEW."publisherId"
 ))
BEGIN SELECT RAISE(ABORT,'Invalid Call identity, terms or lifecycle'); END;

CREATE TRIGGER "OpportunityCall_status_transition"
BEFORE UPDATE OF "status" ON "OpportunityCall"
WHEN NEW."status"<>OLD."status"
 AND NOT (
   (OLD."status"='DRAFT' AND NEW."status"='IN_REVIEW')
   OR (OLD."status"='IN_REVIEW' AND NEW."status" IN ('DRAFT','APPROVED'))
   OR (OLD."status"='APPROVED' AND NEW."status"='PUBLISHED')
   OR (OLD."status"='PUBLISHED' AND NEW."status"='ARCHIVED')
 )
BEGIN SELECT RAISE(ABORT,'Invalid Call status transition'); END;

-- Once issued, entry, targets, invalidation, thesis, visibility and setup identity are immutable.
-- Follow-ups and changes in live conditions must be appended to OpportunityCallEvent.
CREATE TRIGGER "OpportunityCall_issued_terms_no_update"
BEFORE UPDATE OF "projectId","setupNumber","slug","deliveryType","horizon","visibility",
  "title","thesis","entryMin","entryMax","targetLevels","invalidationPrice","riskLevel","authorId"
ON "OpportunityCall"
WHEN OLD."status" IN ('PUBLISHED','ARCHIVED')
BEGIN SELECT RAISE(ABORT,'Issued Call terms are immutable; append an event instead'); END;

CREATE TRIGGER "OpportunityCallRevision_no_update" BEFORE UPDATE ON "OpportunityCallRevision"
BEGIN SELECT RAISE(ABORT,'Call revisions are append-only'); END;
CREATE TRIGGER "OpportunityCallRevision_no_delete" BEFORE DELETE ON "OpportunityCallRevision"
BEGIN SELECT RAISE(ABORT,'Call revisions are append-only'); END;

CREATE TRIGGER "OpportunityCallEvent_insert"
BEFORE INSERT ON "OpportunityCallEvent"
WHEN NEW."eventType" NOT IN ('COMMENTARY','ENTRY_FILLED','TARGET_REACHED','STOP_HIT','PARTIAL_EXIT','CLOSED','AMENDMENT','NOTE')
 OR json_valid(NEW."body")=0
 OR NEW."schemaVersion"<=0
 OR NOT EXISTS (
   SELECT 1 FROM "OpportunityCall" c
   WHERE c."id"=NEW."callId" AND c."status"='PUBLISHED'
 )
BEGIN SELECT RAISE(ABORT,'Call events require a published call and valid event data'); END;
CREATE TRIGGER "OpportunityCallEvent_no_update" BEFORE UPDATE ON "OpportunityCallEvent"
BEGIN SELECT RAISE(ABORT,'Call events are append-only'); END;
CREATE TRIGGER "OpportunityCallEvent_no_delete" BEFORE DELETE ON "OpportunityCallEvent"
BEGIN SELECT RAISE(ABORT,'Call events are append-only'); END;

CREATE TRIGGER "OpportunityCallRevision_insert"
BEFORE INSERT ON "OpportunityCallRevision"
WHEN NEW."revisionNumber"<=0
 OR NEW."schemaVersion"<>1
 OR json_valid(NEW."snapshot")=0
 OR NOT EXISTS (
   SELECT 1 FROM "OpportunityCall" c
   WHERE c."id"=NEW."callId" AND c."status"='DRAFT'
 )
BEGIN SELECT RAISE(ABORT,'Call revisions can be created only for valid drafts'); END;

CREATE TRIGGER "OpportunityCallSource_insert"
BEFORE INSERT ON "OpportunityCallSource"
WHEN NOT EXISTS (
  SELECT 1 FROM "OpportunityCall" c
  WHERE c."id"=NEW."callId" AND c."status"='DRAFT'
)
BEGIN SELECT RAISE(ABORT,'Call sources can be changed only while the call is a draft'); END;
CREATE TRIGGER "OpportunityCallSource_no_update"
BEFORE UPDATE ON "OpportunityCallSource"
BEGIN SELECT RAISE(ABORT,'Call source links are managed only through draft edits'); END;
CREATE TRIGGER "OpportunityCallSource_delete"
BEFORE DELETE ON "OpportunityCallSource"
WHEN NOT EXISTS (
  SELECT 1 FROM "OpportunityCall" c
  WHERE c."id"=OLD."callId" AND c."status"='DRAFT'
)
BEGIN SELECT RAISE(ABORT,'Issued Call sources are immutable'); END;
