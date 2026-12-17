import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import Database from "better-sqlite3";

const migration = (name) => readFile(new URL("../prisma/migrations/" + name + "/migration.sql", import.meta.url), "utf8");

test("Telegram member migration preserves OTP accounts, sessions and grants and prevents ambiguous identity", async () => {
  const db = new Database(":memory:");
  try {
    db.exec("CREATE TABLE AdminUser(id TEXT PRIMARY KEY); INSERT INTO AdminUser VALUES ('owner');");
    db.exec(await migration("20261205200000_member_identity_entitlements"));
    db.exec(`
      INSERT INTO MemberUser(id,email,displayName,updatedAt) VALUES ('m','original@example.org','Original',CURRENT_TIMESTAMP);
      INSERT INTO MemberSession(id,memberUserId,expiresAt,token,updatedAt)
        VALUES ('s','m',datetime('now','+1 day'),hex(randomblob(20)),CURRENT_TIMESTAMP);
      INSERT INTO MemberEntitlement(id,memberUserId,key,grantedByAdminId,updatedAt)
        VALUES ('e','m','ALPHA_PLUS','owner',CURRENT_TIMESTAMP);
    `);
    db.exec(await migration("20261218010000_telegram_member_identity"));
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    assert.equal(db.pragma("foreign_keys", { simple: true }), 1);
    assert.deepEqual(db.prepare(`SELECT email,telegramId FROM MemberUser
      JOIN MemberSession ON MemberUser.id=MemberSession.memberUserId
      JOIN MemberEntitlement ON MemberUser.id=MemberEntitlement.memberUserId`).get(),
      { email: "original@example.org", telegramId: null });
    const insert = db.prepare("INSERT INTO MemberUser(id,email,telegramId,displayName,updatedAt) VALUES(hex(randomblob(10)),?,?,'Test',CURRENT_TIMESTAMP)");
    insert.run(null, "5000000001");
    assert.throws(() => insert.run(null, "5000000001"), /UNIQUE/);
    for (const id of [null, "0", "012", "abc", "-5", "9007199254740992"]) {
      assert.throws(() => insert.run(null, id), /CHECK/);
    }
    assert.throws(() => insert.run("other@example.org", "123"), /CHECK/);
    assert.throws(() => insert.run("Upper@example.org", null), /normalized/);
  } finally {
    db.close();
  }
});
