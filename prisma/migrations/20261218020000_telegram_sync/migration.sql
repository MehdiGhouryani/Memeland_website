CREATE TABLE "TelegramChange" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "kind" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "eventId" TEXT,
  "availableAt" INTEGER NOT NULL DEFAULT 0,
  "done" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX "TelegramChange_done_availableAt_id_idx" ON "TelegramChange"("done","availableAt","id");
CREATE INDEX "TelegramChange_kind_entity_id_idx" ON "TelegramChange"("kind","entity","id");
CREATE TABLE "TelegramOperation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "fingerprint" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "result" JSONB NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "TelegramSubmission" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "authorId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "thesis" TEXT NOT NULL,
  "risk" TEXT NOT NULL,
  "callId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "TelegramSubmission_callId_key" ON "TelegramSubmission"("callId");
CREATE INDEX "TelegramSubmission_authorId_createdAt_idx" ON "TelegramSubmission"("authorId","createdAt");

-- Only Telegram-bound grants are projected. Never broadcast historical Calls.
INSERT INTO TelegramChange(kind,entity)
 SELECT 'vip',m.telegramId FROM MemberUser m JOIN MemberEntitlement e ON e.memberUserId=m.id
 WHERE m.telegramId IS NOT NULL AND e.key='ALPHA_PLUS';

CREATE TRIGGER telegram_grant AFTER INSERT ON MemberEntitlement WHEN NEW.key='ALPHA_PLUS'
BEGIN
  INSERT INTO TelegramChange(kind,entity) SELECT 'vip',telegramId FROM MemberUser
    WHERE id=NEW.memberUserId AND telegramId IS NOT NULL;
END;
CREATE TRIGGER telegram_renew AFTER UPDATE OF expiresAt,revokedAt ON MemberEntitlement WHEN NEW.key='ALPHA_PLUS'
BEGIN
  INSERT INTO TelegramChange(kind,entity) SELECT 'vip',telegramId FROM MemberUser
    WHERE id=NEW.memberUserId AND telegramId IS NOT NULL;
END;
CREATE TRIGGER telegram_delete_grant AFTER DELETE ON MemberEntitlement WHEN OLD.key='ALPHA_PLUS'
BEGIN
  INSERT INTO TelegramChange(kind,entity) SELECT 'vip',telegramId FROM MemberUser
    WHERE id=OLD.memberUserId AND telegramId IS NOT NULL;
END;
CREATE TRIGGER telegram_delete_member BEFORE DELETE ON MemberUser WHEN OLD.telegramId IS NOT NULL
BEGIN
  INSERT INTO TelegramChange(kind,entity) VALUES ('vip',OLD.telegramId);
END;
CREATE TRIGGER telegram_suspend AFTER UPDATE OF isActive,banned,banExpires ON MemberUser
WHEN NEW.telegramId IS NOT NULL
BEGIN
  INSERT INTO TelegramChange(kind,entity) VALUES ('vip',NEW.telegramId);
END;
CREATE TRIGGER telegram_publish AFTER UPDATE OF status ON OpportunityCall
WHEN NEW.status='PUBLISHED' AND OLD.status!='PUBLISHED'
BEGIN
  INSERT INTO TelegramChange(kind,entity) VALUES ('call',NEW.id);
END;
CREATE TRIGGER telegram_result AFTER INSERT ON OpportunityCallEvent
BEGIN
  INSERT INTO TelegramChange(kind,entity,eventId) VALUES ('event',NEW.callId,NEW.id);
END;
