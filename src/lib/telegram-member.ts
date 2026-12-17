import "server-only";
import { z } from "zod";
import { prepareDatabase } from "./prisma";

export const telegramId = z.string().regex(/^[1-9]\d{0,15}$/)
  .refine((value) => Number.isSafeInteger(Number(value)));

// Called only after bot-side signature verification. Pre-provisioned accounts
// retain their name, suspension state and grants on every subsequent launch.
export async function registerTelegramMember(id: string, name: string) {
  const prisma = await prepareDatabase();
  const key = telegramId.parse(id);
  await prisma.memberUser.upsert({
    where: { telegramId: key },
    create: { telegramId: key, displayName: Array.from(name.trim() || key).slice(0, 80).join("") },
    update: { telegramId: key },
    select: { id: true },
  });
}
