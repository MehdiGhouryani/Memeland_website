import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { prepareDatabase } from "@/lib/prisma";
import { staffId, callerTelegramId } from "@/lib/telegram-staff";
import { telegramId } from "@/lib/telegram-member";
import { callDraftCreateSchema, callEventCreateSchema } from "@/modules/content/call-contracts";
import { CallWorkflowError, insertCallDraft, insertCallEvent } from "@/modules/content/call-service";
import { hasAdminPermission } from "./permissions";
import type { Prisma } from "@/generated/prisma/client";

export class SyncError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const id = z.number().int().positive().max(2147483647);
const actor = { actor: telegramId, operation: z.string().regex(/^[a-f0-9]{64}$/) };
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("vip"), ...actor, target: telegramId,
    verb: z.enum(["grant", "extend", "revoke"]), days: z.number().int().min(1).max(36500).optional(),
    expected: id.optional() }).strict(),
  z.object({ action: z.literal("submit"), ...actor, title: z.string().max(180),
    thesis: z.string().max(12000), risk: z.enum(["HIGH", "LOW", "MEDIUM", "EXTREME"]) }).strict(),
  z.object({ action: z.literal("draft"), ...actor, draft: callDraftCreateSchema }).strict(),
  z.object({ action: z.literal("event"), ...actor, slug: z.string().min(1).max(180), event: callEventCreateSchema }).strict(),
  z.object({ action: z.literal("report"), owner: telegramId, cursor: telegramId.optional(),
    local: z.array(telegramId).max(26) }).strict(),
  z.object({ action: z.literal("audience"), ids: z.array(telegramId).max(200) }).strict(),
  z.object({ action: z.literal("repair"), ...actor, target: telegramId }).strict(),
  z.object({ action: z.literal("pending") }).strict(),
  z.object({ action: z.literal("get"), id, recipient: telegramId.optional() }).strict(),
  z.object({ action: z.literal("finish"), id, retry: z.boolean(), applied: z.boolean().optional() }).strict(),
]);
type Mutation = Extract<z.infer<typeof command>, { actor: string }>;
type Tx = Prisma.TransactionClient;

async function revision(tx: Tx, uid: string) {
  return (await tx.telegramChange.findFirst({
    where: { kind: "vip", entity: uid }, orderBy: { id: "desc" }, select: { id: true },
  }))?.id ?? 0;
}

async function write(tx: Tx, data: Mutation) {
  const actorId = await staffId(tx, data.actor);
  if (!actorId) throw new SyncError(403, "UNMAPPED");
  const user = await tx.adminUser.findUnique({ where: { id: actorId },
    select: { role: true, isActive: true, banned: true, banExpires: true } });
  const now = new Date();
  if (!user?.isActive || (user.banned && (!user.banExpires || user.banExpires > now)) ||
    !hasAdminPermission(user.role, (data.action === "vip" || data.action === "repair") ? "members" : "calls",
      data.action === "event" ? "update" : data.action === "vip" && data.verb === "revoke" ? "revoke" : "create")) {
    throw new SyncError(403, "FORBIDDEN");
  }
  const fingerprint = createHash("sha256").update(JSON.stringify(data)).digest("hex");
  const previous = await tx.telegramOperation.findUnique({ where: { id: data.operation } });
  if (previous) {
    if (previous.fingerprint !== fingerprint || previous.actorId !== actorId) throw new SyncError(409, "REUSED");
    return previous.result;
  }
  let result: Prisma.InputJsonObject;
  const audit = { actorType: "ADMIN" as const, actorAdminId: actorId, correlationId: data.operation };
  if (data.action === "repair") {
    const latest = await revision(tx, data.target);
    if (!latest) throw new SyncError(409, "NO_HISTORY");
    await tx.telegramChange.update({ where: { id: latest }, data: { done: false, availableAt: 0 } });
    await tx.auditEvent.create({ data: { ...audit, action: "TELEGRAM_RECONCILE",
      targetType: "TelegramChange", targetId: String(latest) } });
    result = { revision: latest };
  } else if (data.action === "draft" || data.action === "event") {
    const actor = { id: actorId, role: user.role };
    try {
      if (data.action === "draft") {
        result = { callId: await insertCallDraft(tx, actor, data.draft) };
      } else {
        const call = await tx.opportunityCall.findUnique({ where: { slug: data.slug }, select: { id: true } });
        if (!call) throw new SyncError(409, "CALL_NOT_FOUND");
        result = { callId: call.id, eventId: await insertCallEvent(tx, actor, call.id, data.event) };
      }
    } catch (error) {
      if (error instanceof CallWorkflowError) throw new SyncError(409, error.code);
      if (error instanceof Error && "code" in error && error.code === "P2002") throw new SyncError(409, "CONFLICT");
      throw error;
    }
  } else if (data.action === "submit") {
    const row = await tx.telegramSubmission.create({ data: {
      authorId: actorId, title: data.title, thesis: data.thesis, risk: data.risk,
    } });
    await tx.auditEvent.create({ data: { ...audit, action: "TELEGRAM_SUBMITTED",
      targetType: "TelegramSubmission", targetId: row.id } });
    result = { submission: row.id };
  } else {
    const { target, verb, days } = data;
    if ((verb === "revoke") !== (days === undefined)) throw new SyncError(400, "DAYS");
    if (data.expected !== undefined && await revision(tx, target) !== data.expected) {
      throw new SyncError(409, "STALE");
    }
    let member = await tx.memberUser.findUnique({ where: { telegramId: target } });
    if (!member && verb === "grant") {
      member = await tx.memberUser.create({ data: { telegramId: target, displayName: "Telegram " + target } });
    }
    if (!member) throw new SyncError(409, "INACTIVE");
    if (verb !== "revoke" && (!member.isActive || (member.banned && (!member.banExpires || member.banExpires > now)))) {
      throw new SyncError(409, "DISABLED");
    }
    const key = { memberUserId: member.id, key: "ALPHA_PLUS" as const };
    const where = { memberUserId_key: key };
    const existing = await tx.memberEntitlement.findUnique({ where });
    const active = existing && !existing.revokedAt && (!existing.expiresAt || existing.expiresAt > now);
    if (verb === "grant" && active) throw new SyncError(409, "ACTIVE");
    if (verb !== "grant" && !active) throw new SyncError(409, "INACTIVE");
    if (verb === "extend" && !existing?.expiresAt) throw new SyncError(409, "LIFETIME");
    const start = verb === "extend" ? existing!.expiresAt! : now;
    const expiresAt = days ? new Date(start.getTime() + days * 86400000) : null;
    if (verb === "revoke") {
      await tx.memberEntitlement.update({ where, data: { revokedAt: now } });
    } else {
      const grant = { expiresAt, grantedByAdminId: actorId, revokedAt: null };
      await tx.memberEntitlement.upsert({ where, create: { ...key, ...grant }, update: grant });
    }
    await tx.auditEvent.create({ data: { ...audit,
      action: verb === "revoke" ? "MEMBER_ALPHA_PLUS_REVOKED" : "MEMBER_ALPHA_PLUS_GRANTED",
      targetType: "MemberUser", targetId: member.id,
      metadata: { verb, telegramId: target, expiresAt: expiresAt?.toISOString() ?? null, key: key.key },
    } });
    result = { revision: await revision(tx, target), target, expiresAt: expiresAt?.toISOString() ?? null };
  }
  await tx.telegramOperation.create({ data: { id: data.operation, actorId, fingerprint, result } });
  return result;
}

async function vipSnapshot(tx: Tx, uid: string) {
  const latest = await revision(tx, uid);
  const member = await tx.memberUser.findUnique({ where: { telegramId: uid },
    include: { entitlements: { where: { key: "ALPHA_PLUS" }, take: 1 } } });
  const now = new Date();
  const suspended = member?.banned && (!member.banExpires || member.banExpires > now);
  const entitlement = member?.entitlements[0];
  const active = !!(member?.isActive && !suspended && entitlement && !entitlement.revokedAt &&
    (!entitlement.expiresAt || entitlement.expiresAt > now));
  const next = suspended ? member?.banExpires : active ? entitlement?.expiresAt : null;
  return { kind: "vip", target: uid, revision: latest, active,
    expiresAt: active ? entitlement?.expiresAt?.toISOString() ?? null : null,
    suspended: !!(suspended || (member && !member.isActive)), revoked: !!entitlement?.revokedAt,
    expired: !!(entitlement && !entitlement.revokedAt && entitlement.expiresAt && entitlement.expiresAt <= now),
    wake: next ? Math.ceil(next.getTime() / 1000) : null };
}

export async function runSync(input: unknown) {
  const parsed = command.safeParse(input);
  if (!parsed.success) throw new SyncError(400, "INVALID");
  const data = parsed.data;
  const db = await prepareDatabase();
  const now = Math.floor(Date.now() / 1000);
  if (data.action === "audience") {
    const at = new Date();
    const eligible = await db.memberUser.findMany({
      where: { telegramId: { in: data.ids }, isActive: true,
        OR: [{ banned: false }, { banExpires: { lte: at } }],
        entitlements: { some: { key: "ALPHA_PLUS", revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: at } }] } } },
      select: { telegramId: true },
    });
    return { ids: eligible.map(row => row.telegramId) };
  }
  if (data.action === "pending") {
    return { items: await db.telegramChange.findMany({
      where: { done: false, availableAt: { lte: now } }, select: { id: true },
      orderBy: [{ availableAt: "asc" }, { id: "asc" }], take: 30,
    }) };
  }
  return db.$transaction(async (tx) => {
    if ("actor" in data) return write(tx, data);
    if (data.action === "report") {
      const owner = await staffId(tx, data.owner);
      const staff = owner && await tx.adminUser.findUnique({ where: { id: owner },
        select: { role: true, isActive: true, banned: true, banExpires: true } });
      if (!staff || !staff.isActive || staff.role !== "OWNER" ||
          (staff.banned && (!staff.banExpires || staff.banExpires > new Date()))) {
        throw new SyncError(403, "FORBIDDEN");
      }
      const web = await tx.memberUser.findMany({
        where: { telegramId: { gt: data.cursor ?? "" }, entitlements: { some: { key: "ALPHA_PLUS" } } },
        select: { telegramId: true }, orderBy: { telegramId: "asc" }, take: 26,
      });
      const ids = [...new Set([...data.local, ...web.map(row => row.telegramId!)])].sort();
      const items = [];
      for (const uid of ids.slice(0, 25)) items.push(await vipSnapshot(tx, uid));
      return { items, next: ids.length > 25 ? ids[24] : null };
    }
    const change = await tx.telegramChange.findUnique({ where: { id: data.id } });
    if (!change) throw new SyncError(404, "MISSING");
    const vip = change.kind === "vip" ? await vipSnapshot(tx, change.entity) : null;
    if (data.action === "finish") {
      const wake = vip?.revision === change.id ? vip.wake : null;
      const retry = data.retry || (vip?.revision === change.id && vip.active !== data.applied);
      await tx.telegramChange.update({ where: { id: change.id },
        data: { done: !retry && !wake, availableAt: retry ? now + 30 : Math.min(wake ?? 0, now + 86400) } });
      return { ok: true };
    }
    if (vip) return vip.revision === change.id ? vip : { skip: true };
    if (change.kind === "article") {
      const source = await tx.articleTranslation.findUnique({ where: { id: change.entity },
        select: { articleId: true, publishedAt: true, status: true, locale: true } });
      if (source?.status !== "PUBLISHED" || !source.publishedAt ||
          source.publishedAt.toISOString() !== change.eventId ||
          Date.now() - source.publishedAt.getTime() > 86400000) return { skip: true };
      const translations = await tx.articleTranslation.findMany({
        where: { articleId: source.articleId, status: "PUBLISHED", publishedAt: { not: null },
          OR: (["fa", "en"] as const).map(locale => ({ locale, category: { translations: { some: { locale } } } })) },
        select: { locale: true, slug: true, title: true },
      });
      if (!translations.some(row => row.locale === source.locale)) return { skip: true };
      return { kind: "article", source: source.locale, translations };
    }
    if (change.kind !== "call" && change.kind !== "event") return { skip: true };
    const call = await tx.opportunityCall.findFirst({
      where: { id: change.entity, status: "PUBLISHED", issuedAt: { not: null }, publishedAt: { not: null },
        quoteSymbol: { not: "UNSPECIFIED" },
        invalidationRule: { not: "REVIEW REQUIRED: document the condition that invalidates this setup." },
        project: { is: { status: { not: "ARCHIVED" }, opportunityType: "TOKEN",
          translations: { some: { locale: "en", status: "PUBLISHED", publishedAt: { not: null } } } } } },
      select: { slug: true, title: true, authorId: true, visibility: true, publishedAt: true },
    });
    if (!call) return { skip: true };
    const restricted = call.visibility === "ALPHA_PLUS";
    if (restricted && data.recipient && !(await vipSnapshot(tx, data.recipient)).active) return { skip: true };
    const event = change.eventId ? await tx.opportunityCallEvent.findFirst({
      where: { id: change.eventId, callId: change.entity }, select: { eventType: true, createdAt: true },
    }) : null;
    if (change.eventId && !event) return { skip: true };
    const timestamp = event?.createdAt ?? call.publishedAt;
    if (!timestamp || Date.now() - timestamp.getTime() > 3600000) return { skip: true };
    const caller = await callerTelegramId(tx, call.authorId);
    return { kind: change.kind, caller, restricted, event: restricted ? null : event?.eventType ?? null,
      title: restricted ? null : call.title, slug: restricted ? null : call.slug };
  });
}
