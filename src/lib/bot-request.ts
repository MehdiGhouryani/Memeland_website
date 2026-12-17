import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";
import { telegramId } from "./telegram-member";

const seen = new Map<string, number>();

// Single website instance. Read-only, 30s clock skew, one nonce per request.
export function verifiedAccount(headers: Headers) {
  const key = env.MINI_BRIDGE_KEY;
  if (!key || key.length < 32) return null;
  const proof = headers.get("x-ml-proof") ?? "";
  const parts = /^(\d{10})\.([a-f0-9]{32})\.([1-9]\d{0,15})\.([a-f0-9]{64})$/.exec(proof);
  if (!parts) return null;
  const [, stamp, nonce, id, mac] = parts;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(stamp)) > 30 || !telegramId.safeParse(id).success) return null;
  const expected = createHmac("sha256", key).update("alpha:v1:" + [stamp, nonce, id].join(".")).digest();
  if (!timingSafeEqual(expected, Buffer.from(mac, "hex"))) return null;
  for (const [value, until] of seen) {
    if (until >= now) break;
    seen.delete(value);
  }
  if (seen.has(nonce) || seen.size >= 10000) return null;
  seen.set(nonce, now + 60);
  return id;
}

export function verifySync(headers: Headers, body: string) {
  const key = env.TELEGRAM_SYNC_KEY;
  if (!key || key.length < 32 || key === env.MINI_BRIDGE_KEY) return false;
  const parts = /^(\d{10})\.([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(headers.get("x-ml-sync") ?? "");
  if (!parts) return false;
  const [, stamp, nonce, mac] = parts;
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(stamp)) > 30) return false;
  const expected = createHmac("sha256", key).update("sync:v1:" + stamp + "." + nonce + "." + body).digest();
  if (!timingSafeEqual(expected, Buffer.from(mac, "hex"))) return false;
  for (const [value, until] of seen) {
    if (until >= now) break;
    seen.delete(value);
  }
  if (seen.has(nonce) || seen.size >= 10000) return false;
  seen.set(nonce, now + 60);
  return true;
}
