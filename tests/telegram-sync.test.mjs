import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Database from "better-sqlite3";

test("Telegram queue shares writer rollback and captures new publications only", () => {
  const db = new Database(":memory:");
  try {
    db.exec(`
      CREATE TABLE MemberUser(id, telegramId, banned, banExpires, isActive);
      CREATE TABLE MemberEntitlement(memberUserId, key, expiresAt, revokedAt);
      CREATE TABLE OpportunityCall(id, status);
      CREATE TABLE OpportunityCallEvent(id, callId);
      INSERT INTO MemberUser VALUES (1,'123',0,NULL,1), (2,NULL,0,NULL,1);
      INSERT INTO MemberEntitlement VALUES (1,'ALPHA_PLUS',NULL,NULL);
      INSERT INTO OpportunityCall VALUES ('old','PUBLISHED'),('new','DRAFT');
    `);
    db.exec(readFileSync("prisma/migrations/20261218020000_telegram_sync/migration.sql", "utf8"));
    const kinds = () => db.prepare("SELECT kind FROM TelegramChange ORDER BY id").pluck().all();
    db.exec(`
      INSERT INTO MemberEntitlement VALUES (2,'ALPHA_PLUS',NULL,NULL);
      BEGIN;
      UPDATE MemberEntitlement SET revokedAt=CURRENT_TIMESTAMP;
      UPDATE OpportunityCall SET status='PUBLISHED' WHERE id='new';
      ROLLBACK;
    `);
    assert.deepEqual(kinds(), ["vip"]);
    db.exec(`
      UPDATE MemberEntitlement SET expiresAt=CURRENT_TIMESTAMP;
      UPDATE MemberUser SET banned=1;
      DELETE FROM MemberEntitlement;
      UPDATE OpportunityCall SET status='PUBLISHED';
      UPDATE OpportunityCall SET status='PUBLISHED';
      INSERT INTO OpportunityCallEvent VALUES ('result','new');
    `);
    assert.deepEqual(kinds(), ["vip", "vip", "vip", "vip", "call", "event"]);
    assert.equal(db.prepare("SELECT eventId FROM TelegramChange WHERE kind='event'").get().eventId, "result");
  } finally {
    db.close();
  }
});
