import "server-only";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { env } from "./env";
import { telegramId } from "./telegram-member";

export function configuredStaff() {
  const map = z.record(telegramId, z.string().min(1)).parse(JSON.parse(env.MINI_ADMIN_MAP || "{}"));
  if (new Set(Object.values(map)).size !== Object.keys(map).length) throw new Error("Duplicate staff mapping");
  return map;
}

// Never allow a database mapping to shadow an operator-managed account.
export async function staffId(db: Prisma.TransactionClient, uid: string) {
  const map = configuredStaff();
  const linked = await db.adminUser.findUnique({ where: { telegramStaffId: uid }, select: { id: true } });
  if (linked && (map[uid] || Object.values(map).includes(linked.id))) return null;
  if (linked) {
    const member = await db.memberUser.findUnique({ where: { telegramId: uid },
      select: { isActive: true, banned: true, banExpires: true } });
    if (!member?.isActive || (member.banned && (!member.banExpires || member.banExpires > new Date()))) return null;
  }
  return linked?.id ?? map[uid] ?? null;
}

export async function callerTelegramId(db: Prisma.TransactionClient, adminId: string) {
  const map = configuredStaff();
  const owner = Object.keys(map).find(uid => map[uid] === adminId);
  const row = await db.adminUser.findUnique({ where: { id: adminId }, select: { telegramStaffId: true } });
  const uid = owner ?? row?.telegramStaffId;
  return uid && await staffId(db, uid) === adminId ? uid : null;
}
