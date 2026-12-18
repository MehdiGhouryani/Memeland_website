import "server-only";

import { configuredStaff } from "@/lib/telegram-staff";
import { telegramId } from "@/lib/telegram-member";
import { headers } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import { ADMIN_ROLES } from "@/modules/identity/permissions";

export class AdminTeamManagementError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "AdminTeamManagementError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function notFound(): never {
  throw new AdminTeamManagementError(404, "ADMIN_NOT_FOUND", "The administrator account was not found.");
}

function conflict(message: string, code = "ADMIN_TEAM_CONFLICT"): never {
  throw new AdminTeamManagementError(409, code, message);
}

const adminListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  q: z.preprocess(
    (value) => typeof value === "string" && value.trim().length < 2 ? undefined : value,
    z.string().trim().min(2).max(100).optional(),
  ),
  role: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(ADMIN_ROLES).optional(),
  ),
  status: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(["ACTIVE", "DISABLED"]).optional(),
  ),
}).strict();

const createAdminSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(1).max(80),
  password: z.string().min(12).max(128),
  role: z.enum(ADMIN_ROLES),
}).strict();

const activeBanWhere = (now: Date): Prisma.AdminUserWhereInput => ({
  banned: true,
  OR: [{ banExpires: null }, { banExpires: { gt: now } }],
});

function isActiveAdmin(user: {
  isActive: boolean;
  banned: boolean;
  banExpires: Date | null;
}, now: Date): boolean {
  return user.isActive && !(user.banned && (user.banExpires === null || user.banExpires > now));
}

async function auditAdminAction(
  tx: Prisma.TransactionClient,
  actorId: string,
  action: string,
  targetId: string,
  metadata: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  await tx.auditEvent.create({
    data: {
      actorType: "ADMIN",
      actorAdminId: actorId,
      action,
      targetType: "AdminUser",
      targetId,
      metadata,
    },
  });
}

async function assertAnotherActiveOwner(
  tx: Prisma.TransactionClient,
  targetId: string,
  now: Date,
): Promise<void> {
  const activeOwners = await tx.adminUser.count({
    where: {
      id: { not: targetId },
      role: "OWNER",
      isActive: true,
      NOT: activeBanWhere(now),
    },
  });
  if (activeOwners < 1) {
    conflict(
      "The last active OWNER cannot be demoted or deactivated. Promote another active OWNER first.",
      "LAST_ACTIVE_OWNER",
    );
  }
}

export async function listAdminUsers(input: unknown = {}) {
  await requireAdminPermission("admins", "read");
  const query = adminListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();

  const conditions: Prisma.AdminUserWhereInput[] = [];
  if (query.q) {
    conditions.push({
      OR: [
        { email: { contains: query.q } },
        { displayName: { contains: query.q } },
      ],
    });
  }
  if (query.role) conditions.push({ role: query.role });
  if (query.status === "ACTIVE") {
    conditions.push({
      isActive: true,
      NOT: activeBanWhere(now),
    });
  } else if (query.status === "DISABLED") {
    conditions.push({
      OR: [
        { isActive: false },
        { AND: [{ isActive: true }, activeBanWhere(now)] },
      ],
    });
  }
  const where: Prisma.AdminUserWhereInput = conditions.length ? { AND: conditions } : {};

  const [rows, totalCount] = await Promise.all([
    prisma.adminUser.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
      select: {
        id: true,
        telegramStaffId: true,
        email: true,
        displayName: true,
        role: true,
        isActive: true,
        banned: true,
        banReason: true,
        banExpires: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.adminUser.count({ where }),
  ]);

  const pageRows = rows.slice(0, query.pageSize);
  const sessionGroups = pageRows.length
    ? await prisma.adminSession.groupBy({
        by: ["adminUserId"],
        where: {
          adminUserId: { in: pageRows.map((row) => row.id) },
          expiresAt: { gt: now },
          revokedAt: null,
        },
        _count: { _all: true },
      })
    : [];
  const configured = configuredStaff();
  const sessionCounts = new Map(sessionGroups.map((row) => [row.adminUserId, row._count._all]));

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      telegramStaffId: row.telegramStaffId ?? Object.keys(configured).find(uid => configured[uid] === row.id) ?? null,
      managed: Object.values(configured).includes(row.id),
      email: row.email,
      displayName: row.displayName,
      role: row.role,
      isActive: isActiveAdmin(row, now),
      banned: row.banned && (row.banExpires === null || row.banExpires > now),
      banReason: row.banned ? row.banReason : null,
      banExpiresAt: row.banExpires?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      activeSessionCount: sessionCounts.get(row.id) ?? 0,
    })),
    page: query.page,
    pageSize: query.pageSize,
    hasMore: rows.length > query.pageSize,
    totalCount,
  };
}

export async function getAdminUserWithSessions(adminId: string) {
  await requireAdminPermission("admins", "listSessions");
  const prisma = await prepareDatabase();
  const now = new Date();
  const user = await prisma.adminUser.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      isActive: true,
      banned: true,
      banReason: true,
      banExpires: true,
      createdAt: true,
      updatedAt: true,
      sessions: {
        where: { expiresAt: { gt: now }, revokedAt: null },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 50,
        select: {
          id: true,
          createdAt: true,
          lastSeenAt: true,
          expiresAt: true,
          ipAddress: true,
          userAgent: true,
        },
      },
    },
  });
  if (!user) notFound();

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    isActive: isActiveAdmin(user, now),
    banned: user.banned && (user.banExpires === null || user.banExpires > now),
    banReason: user.banned ? user.banReason : null,
    banExpiresAt: user.banExpires?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    sessions: user.sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt.toISOString(),
      lastSeenAt: session.lastSeenAt?.toISOString() ?? null,
      expiresAt: session.expiresAt.toISOString(),
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    })),
  };
}

export async function createAdminUser(input: unknown) {
  const actor = await requireAdminPermission("admins", "create");
  const parsed = createAdminSchema.parse(input);
  const prisma = await prepareDatabase();

  const existing = await prisma.adminUser.findUnique({
    where: { email: parsed.email },
    select: { id: true },
  });
  if (existing) conflict("An administrator already exists for this email.", "ADMIN_EMAIL_EXISTS");

  let created: Awaited<ReturnType<typeof auth.api.createUser>>;
  try {
    created = await auth.api.createUser({
      body: {
        email: parsed.email,
        name: parsed.displayName,
        password: parsed.password,
        role: parsed.role,
      },
      headers: await headers(),
    });
  } catch (error) {
    const candidate = error as { status?: number; body?: { code?: string } };
    if (candidate.status === 400 || candidate.body?.code === "USER_ALREADY_EXISTS") {
      conflict("An administrator already exists for this email.", "ADMIN_EMAIL_EXISTS");
    }
    throw error;
  }

  const user = created.user;
  await prisma.auditEvent.create({
    data: {
      actorType: "ADMIN",
      actorAdminId: actor.id,
      action: "ADMIN_USER_CREATED",
      targetType: "AdminUser",
      targetId: user.id,
      metadata: {
        role: parsed.role,
        email: parsed.email,
      },
    },
  });

  return {
    id: user.id,
    email: user.email,
    displayName: user.name,
    role: user.role,
  };
}

export async function updateAdminUserRole(adminId: string, input: unknown) {
  const actor = await requireAdminPermission("admins", "updateRole");
  if (adminId === actor.id) conflict("You cannot change your own role.", "CANNOT_CHANGE_OWN_ROLE");
  const parsed = z.object({ role: z.enum(ADMIN_ROLES) }).strict().parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const current = await tx.adminUser.findUnique({
      where: { id: adminId },
      select: { role: true, isActive: true, banned: true, banExpires: true },
    });
    if (!current) notFound();

    const wasActiveOwner = current.role === "OWNER" && isActiveAdmin(current, now);
    if (wasActiveOwner && parsed.role !== "OWNER") {
      await assertAnotherActiveOwner(tx, adminId, now);
    }

    if (current.role === parsed.role) return;

    await tx.adminUser.update({
      where: { id: adminId },
      data: { role: parsed.role },
    });
    const revoked = await tx.adminSession.deleteMany({ where: { adminUserId: adminId } });
    await auditAdminAction(tx, actor.id, "ADMIN_ROLE_CHANGED", adminId, {
      previousRole: current.role,
      nextRole: parsed.role,
      revokedSessions: revoked.count,
    });
  });

  return getAdminUserWithSessions(adminId);
}

export async function deactivateAdminUser(adminId: string, input: unknown) {
  const actor = await requireAdminPermission("admins", "deactivate");
  if (adminId === actor.id) conflict("You cannot deactivate your own administrator account.", "CANNOT_DEACTIVATE_SELF");
  const parsed = z.object({ reason: z.string().trim().min(3).max(300) }).strict().parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const current = await tx.adminUser.findUnique({
      where: { id: adminId },
      select: { role: true, isActive: true, banned: true, banExpires: true },
    });
    if (!current) notFound();
    if (current.role === "OWNER" && isActiveAdmin(current, now)) {
      await assertAnotherActiveOwner(tx, adminId, now);
    }
    if (current.banned && current.banExpires === null) {
      conflict("This administrator is already deactivated.");
    }

    await tx.adminUser.update({
      where: { id: adminId },
      data: {
        isActive: false,
        banned: true,
        banReason: parsed.reason,
        banExpires: null,
        updatedAt: now,
      },
    });
    const revoked = await tx.adminSession.deleteMany({ where: { adminUserId: adminId } });
    await auditAdminAction(tx, actor.id, "ADMIN_USER_DEACTIVATED", adminId, {
      reason: parsed.reason,
      revokedSessions: revoked.count,
    });
  });
  return getAdminUserWithSessions(adminId);
}

export async function reactivateAdminUser(adminId: string) {
  const actor = await requireAdminPermission("admins", "deactivate");
  if (adminId === actor.id) conflict("Your own administrator account is already active.");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.adminUser.findUnique({
      where: { id: adminId },
      select: { id: true, isActive: true, banned: true, banExpires: true },
    });
    if (!current) notFound();
    if (current.isActive && !current.banned) conflict("This administrator is already active.");

    await tx.adminUser.update({
      where: { id: adminId },
      data: {
        isActive: true,
        banned: false,
        banReason: null,
        banExpires: null,
      },
    });
    await auditAdminAction(tx, actor.id, "ADMIN_USER_REACTIVATED", adminId);
  });
  return getAdminUserWithSessions(adminId);
}

export async function revokeAdminSession(adminId: string, sessionId: string) {
  const actor = await requireAdminPermission("admins", "revokeSessions");
  if (adminId === actor.id) conflict("You cannot revoke sessions from your own administrator account.");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const session = await tx.adminSession.findFirst({
      where: { id: sessionId, adminUserId: adminId },
      select: { id: true },
    });
    if (!session) notFound();
    await tx.adminSession.delete({ where: { id: session.id } });
    await auditAdminAction(tx, actor.id, "ADMIN_SESSION_REVOKED_BY_OWNER", adminId, {
      sessionId,
    });
  });
  return getAdminUserWithSessions(adminId);
}

export async function revokeAllAdminSessions(adminId: string) {
  const actor = await requireAdminPermission("admins", "revokeSessions");
  if (adminId === actor.id) conflict("You cannot revoke sessions from your own administrator account.");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const user = await tx.adminUser.findUnique({ where: { id: adminId }, select: { id: true } });
    if (!user) notFound();
    const result = await tx.adminSession.deleteMany({ where: { adminUserId: adminId } });
    await auditAdminAction(tx, actor.id, "ADMIN_SESSIONS_REVOKED_BY_OWNER", adminId, {
      revokedSessions: result.count,
    });
  });
  return getAdminUserWithSessions(adminId);
}

export async function linkTelegramStaff(adminId: string, requested: string | null, previous: string | null) {
  const actor = await requireAdminPermission("admins", "updateRole");
  const uid = telegramId.nullable().parse(requested);
  const reserved = configuredStaff();
  if (actor.id === adminId || Object.values(reserved).includes(adminId) || (uid && reserved[uid])) {
    conflict("This Telegram mapping is protected.");
  }
  const db = await prepareDatabase();
  await db.$transaction(async tx => {
    const select = { role: true, isActive: true, banned: true, banExpires: true, telegramStaffId: true };
    const owner = await tx.adminUser.findUnique({ where: { id: actor.id }, select });
    const current = await tx.adminUser.findUnique({ where: { id: adminId }, select });
    if (!current) notFound();
    if (!owner || owner.role !== "OWNER" || !isActiveAdmin(owner, new Date())) conflict("Access denied.");
    if (current.telegramStaffId !== previous) conflict("Refresh the team before changing access.");
    if (uid === previous) return;
    if (uid) {
      if (previous || !isActiveAdmin(current, new Date())) conflict("Remove the existing link first.");
      const member = await tx.memberUser.findUnique({ where: { telegramId: uid } });
      if (!member || !isActiveAdmin(member, new Date())) conflict("An active Telegram member is required.");
      if (await tx.adminUser.findUnique({ where: { telegramStaffId: uid } })) conflict("Telegram ID already linked.");
    }
    await tx.adminUser.update({ where: { id: adminId }, data: { telegramStaffId: uid } });
    const revoked = await tx.adminSession.deleteMany({ where: { adminUserId: adminId } });
    await auditAdminAction(tx, actor.id, uid ? "TELEGRAM_STAFF_LINKED" : "TELEGRAM_STAFF_UNLINKED",
      adminId, { previous, telegramId: uid, revoked: revoked.count });
  });
  return { ok: true };
}
