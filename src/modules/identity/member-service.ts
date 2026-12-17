import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { telegramId } from "@/lib/telegram-member";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";

export class MemberManagementError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "MemberManagementError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function oneIdentity(value: { email?: string; telegramId?: string }) {
  return Boolean(value.email) !== Boolean(value.telegramId);
}

function memberKey(value: { email?: string | null; telegramId?: string | null }) {
  if (value.telegramId) return { telegramId: value.telegramId };
  if (value.email) return { email: value.email };
  throw new MemberManagementError(400, "INVALID_IDENTITY", "A member identity is required.");
}

const grantSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
  telegramId: telegramId.optional(),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
}).strict().refine(oneIdentity).superRefine((value, context) => {
  if (value.expiresAt && new Date(value.expiresAt) <= new Date()) {
    context.addIssue({
      code: "custom",
      path: ["expiresAt"],
      message: "Expiration must be in the future.",
    });
  }
});

function serializeMember(member: {
  id: string;
  email: string | null;
  telegramId: string | null;
  displayName: string;
  isActive: boolean;
  banned?: boolean;
  banExpires?: Date | null;
  createdAt: Date;
  entitlements: Array<{ expiresAt: Date | null; revokedAt: Date | null }>;
}, now: Date) {
  const entitlement = member.entitlements[0] ?? null;
  const activeBan = member.banned === true &&
    (member.banExpires == null || member.banExpires > now);
  let alphaPlusStatus: "NONE" | "ACTIVE" | "EXPIRED" | "REVOKED" = "NONE";
  if (entitlement?.revokedAt) alphaPlusStatus = "REVOKED";
  else if (entitlement?.expiresAt && entitlement.expiresAt <= now) alphaPlusStatus = "EXPIRED";
  else if (entitlement) alphaPlusStatus = "ACTIVE";

  return {
    id: member.id,
    email: member.email,
    telegramId: member.telegramId,
    displayName: member.displayName,
    isActive: member.isActive && !activeBan,
    createdAt: member.createdAt.toISOString(),
    alphaPlusStatus,
    alphaPlusExpiresAt: entitlement?.expiresAt?.toISOString() ?? null,
  };
}

const memberListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  q: z.preprocess(
    (value) => typeof value === "string" && value.trim().length < 2 ? undefined : value,
    z.string().trim().min(2).max(100).optional(),
  ),
  status: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(["ACTIVE", "DISABLED"]).optional(),
  ),
  alphaPlus: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.enum(["ACTIVE", "INACTIVE"]).optional(),
  ),
}).strict();

const activeAlphaPlusEntitlement = {
  key: "ALPHA_PLUS" as const,
  revokedAt: null,
};

export async function listMemberAccounts(input: unknown = {}) {
  await requireAdminPermission("members", "read");
  const query = memberListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();
  const conditions: Prisma.MemberUserWhereInput[] = [];
  if (query.q) {
    conditions.push({
      OR: [
        { email: { contains: query.q } },
        { telegramId: { contains: query.q } },
        { displayName: { contains: query.q } },
      ],
    });
  }

  if (query.status === "ACTIVE") {
    conditions.push({
      isActive: true,
      OR: [{ banned: false }, { banned: true, banExpires: { lte: now } }],
    });
  } else if (query.status === "DISABLED") {
    conditions.push({
      OR: [
        { isActive: false },
        { banned: true, OR: [{ banExpires: null }, { banExpires: { gt: now } }] },
      ],
    });
  }

  const activeEntitlementWhere = {
    ...activeAlphaPlusEntitlement,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
  };
  if (query.alphaPlus === "ACTIVE") {
    conditions.push({ entitlements: { some: activeEntitlementWhere } });
  } else if (query.alphaPlus === "INACTIVE") {
    conditions.push({ NOT: { entitlements: { some: activeEntitlementWhere } } });
  }

  const where: Prisma.MemberUserWhereInput = conditions.length > 0 ? { AND: conditions } : {};

  const [rows, totalCount] = await Promise.all([
    prisma.memberUser.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
      select: {
        id: true,
        email: true,
        telegramId: true,
        displayName: true,
        isActive: true,
        banned: true,
        banExpires: true,
        createdAt: true,
        entitlements: {
          where: { key: "ALPHA_PLUS" },
          select: { expiresAt: true, revokedAt: true },
          take: 1,
        },
      },
    }),
    prisma.memberUser.count({ where }),
  ]);

  const hasMore = rows.length > query.pageSize;
  return {
    items: rows.slice(0, query.pageSize).map((row) => serializeMember(row, now)),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
    totalCount,
  };
}


const inviteSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()).optional(),
  telegramId: telegramId.optional(),
  displayName: z.string().trim().min(1).max(80),
}).strict().refine(oneIdentity);

export async function provisionMemberAccount(input: unknown) {
  const actor = await requireAdminPermission("members", "create");
  const parsed = inviteSchema.parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.memberUser.findUnique({
        where: memberKey(parsed),
        select: { id: true },
      });
      if (existing) {
        throw new MemberManagementError(409, "MEMBER_ALREADY_EXISTS", "A member account already exists for this identity.");
      }

      const member = await tx.memberUser.create({
        data: {
          ...memberKey(parsed),
          displayName: parsed.displayName,
          emailVerified: false,
        },
        select: {
          id: true,
          email: true,
          telegramId: true,
          displayName: true,
          isActive: true,
          createdAt: true,
        },
      });

      await tx.auditEvent.create({
        data: {
          actorType: "ADMIN",
          actorAdminId: actor.id,
          action: "MEMBER_INVITED",
          targetType: "MemberUser",
          targetId: member.id,
          metadata: {
            ...memberKey(member),
            vipGranted: false,
          } satisfies Prisma.InputJsonObject,
        },
      });

      return {
        ...serializeMember({ ...member, entitlements: [] }, now),
        createdOrUpdated: "created" as const,
      };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new MemberManagementError(409, "MEMBER_ALREADY_EXISTS", "A member account already exists for this identity.");
    }
    throw error;
  }
}

export async function grantAlphaPlusAccess(input: unknown) {
  const actor = await requireAdminPermission("members", "create");
  const parsed = grantSchema.parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();
  const expiresAt = parsed.expiresAt ? new Date(parsed.expiresAt) : null;

  return prisma.$transaction(async (tx) => {
    const member = await tx.memberUser.findUnique({
      where: memberKey(parsed),
      select: {
        id: true,
        email: true,
        telegramId: true,
        displayName: true,
        isActive: true,
        banned: true,
        banExpires: true,
        createdAt: true,
      },
    });

    if (!member) {
      throw new MemberManagementError(
        404,
        "MEMBER_NOT_FOUND",
        parsed.telegramId ? "Create this Telegram member before granting Alpha Plus access." : "Invite this email address before granting Alpha Plus access.",
      );
    }

    const activeBan = member.banned === true &&
      (member.banExpires === null || member.banExpires > now);
    if (!member.isActive || activeBan) {
      throw new MemberManagementError(409, "MEMBER_DISABLED", "This member account is disabled and cannot receive access.");
    }

    const entitlement = await tx.memberEntitlement.upsert({
      where: { memberUserId_key: { memberUserId: member.id, key: "ALPHA_PLUS" } },
      create: {
        memberUserId: member.id,
        key: "ALPHA_PLUS",
        expiresAt,
        grantedByAdminId: actor.id,
      },
      update: {
        expiresAt,
        revokedAt: null,
        grantedByAdminId: actor.id,
      },
      select: { expiresAt: true, revokedAt: true },
    });

    await tx.auditEvent.create({
      data: {
        actorType: "ADMIN",
        actorAdminId: actor.id,
        action: "MEMBER_ALPHA_PLUS_GRANTED",
        targetType: "MemberUser",
        targetId: member.id,
        metadata: {
          ...memberKey(member),
          key: "ALPHA_PLUS",
          expiresAt: entitlement.expiresAt?.toISOString() ?? null,
        } satisfies Prisma.InputJsonObject,
      },
    });

    return {
      ...serializeMember({ ...member, entitlements: [entitlement] }, now),
      createdOrUpdated: "updated" as const,
    };
  });
}

export async function revokeAlphaPlusAccess(memberId: string) {
  const actor = await requireAdminPermission("members", "revoke");
  const prisma = await prepareDatabase();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const member = await tx.memberUser.findUnique({
      where: { id: memberId },
      select: { id: true, email: true, telegramId: true },
    });
    if (!member) {
      throw new MemberManagementError(404, "MEMBER_NOT_FOUND", "Member account was not found.");
    }

    const entitlement = await tx.memberEntitlement.findUnique({
      where: { memberUserId_key: { memberUserId: member.id, key: "ALPHA_PLUS" } },
      select: { id: true, revokedAt: true },
    });
    if (!entitlement || entitlement.revokedAt) {
      throw new MemberManagementError(409, "ENTITLEMENT_NOT_ACTIVE", "This account has no active Alpha Plus grant.");
    }

    await tx.memberEntitlement.update({
      where: { id: entitlement.id },
      data: { revokedAt: now },
    });
    await tx.auditEvent.create({
      data: {
        actorType: "ADMIN",
        actorAdminId: actor.id,
        action: "MEMBER_ALPHA_PLUS_REVOKED",
        targetType: "MemberUser",
        targetId: member.id,
        metadata: {
          ...memberKey(member),
          key: "ALPHA_PLUS",
        } satisfies Prisma.InputJsonObject,
      },
    });

    return { memberId: member.id, revokedAt: now.toISOString() };
  });
}
