import "server-only";
import { staffId } from "./telegram-staff";
import { env } from "./env";
import { randomUUID, createHash } from "node:crypto";
import { z } from "zod";
import { prepareDatabase } from "./prisma";

export const miniCookie = "__Host-ml-mini";
export const adminCookie = "__Host-ml-panel";
const identity = z.object({
  session: z.string().regex(/^[\w-]{43}$/),
  expires: z.number().int(),
  id: z.string().regex(/^[1-9]\d{0,15}$/),
  name: z.string(),
  staff: z.boolean(),
  vip: z.boolean(),
  days: z.number().nullable(),
  support: z.string().regex(/^(https:\/\/t\.me\/[a-zA-Z]\w{4,31}|tg:\/\/user\?id=\d+)$/).nullable(),
});

export async function miniIdentity(body: Record<string, unknown>) {
  const key = env.MINI_BRIDGE_KEY;
  const port = Number(env.MINI_BRIDGE_PORT || 8443);
  if (!key || key.length < 32 || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  const result = await fetch("http://127.0.0.1:" + port + "/internal/v1/mini", {
    method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4000),
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (result.status === 429 || result.status >= 500) throw new Error("Mini bridge unavailable");
  if (!result.ok || body.logout) return null;
  const data = identity.parse(await result.json());
  if (data.expires * 1000 <= Date.now()) return null;
  return data;
}

function panelId(session: string) {
  return "mini-" + createHash("sha256").update(session).digest("hex");
}

export async function mappedAdmin(profile: z.infer<typeof identity>) {
  if (!profile.staff) return null;
  const db = await prepareDatabase();
  const id = await staffId(db, profile.id);
  if (!id) return null;
  const user = await db.adminUser.findUnique({ where: { id },
    select: { isActive: true, banned: true, banExpires: true } });
  if (!user?.isActive || (user.banned && (!user.banExpires || user.banExpires > new Date()))) return null;
  return id;
}

export async function panelSession(token: string) {
  const db = await prepareDatabase();
  const session = await db.adminSession.findUnique({ where: { id: panelId(token) } });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;
  const profile = await miniIdentity({ session: token });
  if (!profile || await mappedAdmin(profile) !== session.adminUserId) {
    await db.adminSession.deleteMany({ where: { id: session.id } });
    return null;
  }
  return { user: { id: session.adminUserId }, session };
}

export async function registerPanel(session: string, adminUserId: string, expiresAt: Date) {
  const db = await prepareDatabase();
  await db.adminSession.create({
    data: { id: panelId(session), token: randomUUID(), adminUserId, expiresAt },
  });
}

export async function revokePanel(token: string) {
  const db = await prepareDatabase();
  await db.adminSession.deleteMany({ where: { id: panelId(token) } });
}
