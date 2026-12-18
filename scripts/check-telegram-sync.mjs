// Exercise the Python signer against the built Next server and a disposable migrated store.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import Database from "better-sqlite3";

const dir = mkdtempSync(join(tmpdir(), "ml-contract-"));
const file = join(dir, "test.db");
const db = new Database(file);
const key = () => randomBytes(32).toString("hex");
const keys = { alpha: key(), sync: key() };
const uid = "450000000001";
const origin = "http://127.0.0.1:3199";
let server;
function signed(kind, payload, offset = 0) {
  const prefix = [Math.floor(Date.now()/1000) + offset, key().slice(0,32)].join(".");
  const proof = execFileSync("python3", ["-B", "-c",
    "from signal_bot.services.bridge_signing import proof; import sys,json; print(proof(*json.load(sys.stdin)))"],
    { cwd: "bot", input: JSON.stringify([kind, keys[kind], prefix, payload]), encoding: "utf8" }).trim();
  return { "Content-Type": "application/json", [kind === "sync" ? "X-ML-Sync" : "X-ML-Proof"]: proof };
}
async function post(kind, body, status = 200, headers = signed(kind, body)) {
  const result = await fetch(origin + "/api/internal/v1/" + kind, {
    method: "POST", headers, body: kind === "sync" ? body : undefined,
  });
  const text = await result.text();
  assert.equal(result.status, status, kind + " " + result.status + " " + text.slice(0,100));
  return text && JSON.parse(text);
}
const sync = (data, status) => post("sync", JSON.stringify(data), status);
try {
  for (const name of readdirSync("prisma/migrations").filter(n => /^\d/.test(n)).sort()) {
    db.exec(readFileSync("prisma/migrations/" + name + "/migration.sql", "utf8"));
  }
  db.exec("INSERT INTO AdminUser(id,email,role,displayName,updatedAt) VALUES('fixture','owner@example.test','OWNER','Test',CURRENT_TIMESTAMP)");
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3199"], {
    env: { ...process.env, DATABASE_URL: "file:" + file, MINI_ADMIN_MAP: '{"123":"fixture"}',
      RESEND_API_KEY: "", MEMBER_EMAIL_FROM: "", TELEGRAM_SYNC_KEY: keys.sync, MINI_BRIDGE_KEY: keys.alpha }, stdio: "inherit",
  });
  for (let n = 0; n < 80; n++) {
    if (server.exitCode !== null) throw new Error("Test server exited");
    if (await fetch(origin + "/api/health").then(r => r.ok, () => false)) break;
    await delay(250);
  }
  for (const path of ["email-otp/send-verification-otp", "sign-in/email-otp"]) {
    const unavailable = await fetch(origin + "/api/member-auth/" + path, { method: "POST" });
    assert.equal(unavailable.status, 503);
  }
  for (const [kind, data] of [["alpha",uid], ["sync",'{"action":"pending"}']]) {
    const headers = signed(kind, data);
    await post(kind, data, 200, headers);
    await post(kind, data, 401, headers);
    await post(kind, data, 401, signed(kind, data, -60));
    await post(kind, data, 401, signed(kind, data, 60));
    await post(kind, data, 401, { "Content-Type": "application/json" });
  }
  await post("sync", '{"action":"pending"}', 401, signed("sync", "{}"));
  const grant = { action: "vip", actor: "123", target: uid, verb: "grant", days: 1, operation: key() };
  await sync({ ...grant, actor: "321" }, 403);
  const result = await sync(grant);
  assert.deepEqual(await sync(grant), result);
  assert.equal((await sync({ ...grant, days: 2 }, 409)).error, "REUSED");
  assert.equal((await post("alpha", uid)).active, true);
  const extend = { ...grant, operation: key(), verb: "extend", expected: result.revision };
  const next = await sync(extend);
  assert.equal(Date.parse(next.expiresAt) - Date.parse(result.expiresAt), 86400000);
  assert.equal((await sync({ ...extend, operation: key() }, 409)).error, "STALE");
  assert.deepEqual(await sync({ action: "get", id: result.revision }), { skip: true });
  assert.equal((await sync({ action: "get", id: next.revision })).active, true);
  await sync({ action: "vip", actor: "123", operation: key(), target: uid, verb: "revoke", expected: next.revision });
  assert.equal((await post("alpha", uid)).active, false);
  assert.deepEqual(await sync({ action: "audience", ids: [uid] }), { ids: [] });
  const renewed = await sync({ ...grant, operation: key() });
  db.exec("UPDATE MemberEntitlement SET expiresAt=NULL");
  assert.equal((await post("alpha", uid)).active, true);
  assert.equal((await sync({ ...extend, operation: key(), expected: renewed.revision }, 409)).error, "STALE");
  assert.equal((await sync({ ...extend, operation: key(), expected: undefined }, 409)).error, "LIFETIME");
  db.prepare("UPDATE MemberEntitlement SET expiresAt=?").run(new Date(Date.now() + 1100).toISOString());
  await delay(1250);
  assert.equal((await post("alpha", uid)).active, false);
  assert.deepEqual(await sync({ action: "audience", ids: [uid] }), { ids: [] });
  const draft = { action: "submit", actor: "123", operation: key(), title: "نمونه", thesis: "Test", risk: "HIGH" };
  assert.deepEqual(await sync(draft), await sync(draft));
  db.exec("UPDATE AdminUser SET isActive=0");
  await sync({ ...draft, operation: key() }, 403);
  console.log("Signed contract, permissions, VIP transitions and intake replay passed.");
} finally {
  if (server && server.exitCode === null) {
    const closed = new Promise(resolve => server.once("exit", resolve));
    server.kill();
    await closed;
  }
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
