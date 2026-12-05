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
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token'); END;
CREATE TRIGGER "AdminSession_token_update" BEFORE UPDATE OF "token" ON "AdminSession"
WHEN length(NEW."token")<32 OR length(NEW."token")>256 OR NEW."token" GLOB '*[^!-~]*'
BEGIN SELECT RAISE(ABORT,'Invalid session token'); END;
CREATE TRIGGER "AdminSession_dates_insert" BEFORE INSERT ON "AdminSession"
WHEN julianday(NEW."expiresAt")<=julianday(NEW."createdAt") OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
BEGIN SELECT RAISE(ABORT,'Invalid session timestamps'); END;
CREATE TRIGGER "AdminSession_dates_update" BEFORE UPDATE OF "expiresAt","createdAt","revokedAt" ON "AdminSession"
WHEN julianday(NEW."expiresAt")<=julianday(NEW."createdAt") OR (NEW."revokedAt" IS NOT NULL AND NEW."revokedAt"<NEW."createdAt")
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

-- Price and return values are stored as canonical decimal TEXT. Numeric syntax,
-- bounds and sign are validated in the server write contract; SQLite must not
-- coerce these strings to REAL or compare them using NUMERIC affinity.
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


-- Session lifecycle audit is enforced by SQLite so bulk deletes and all insert paths are covered.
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


-- Member identity and access invariants.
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
