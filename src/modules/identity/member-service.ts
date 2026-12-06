import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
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

const grantSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(1).max(80),
  expiresAt: z.string().datetime({ offset: true }).nullable().optional(),
}).strict().superRefine((value, context) => {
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
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: Date;
  entitlements: Array<{ expiresAt: Date | null; revokedAt: Date | null }>;
}, now: Date) {
  const entitlement = member.entitlements[0] ?? null;
  let alphaPlusStatus: "NONE" | "ACTIVE" | "EXPIRED" | "REVOKED" = "NONE";
  if (entitlement?.revokedAt) alphaPlusStatus = "REVOKED";
  else if (entitlement?.expiresAt && entitlement.expiresAt <= now) alphaPlusStatus = "EXPIRED";
  else if (entitlement) alphaPlusStatus = "ACTIVE";

  return {
    id: member.id,
    email: member.email,
    displayName: member.displayName,
    isActive: member.isActive,
    createdAt: member.createdAt.toISOString(),
    alphaPlusStatus,
    alphaPlusExpiresAt: entitlement?.expiresAt?.toISOString() ?? null,
  };
}

export async function listMemberAccounts() {
  await requireAdminPermission("members", "read");
  const prisma = await prepareDatabase();
  const now = new Date();
  const rows = await prisma.memberUser.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 200,
    select: {
      id: true,
      email: true,
      displayName: true,
      isActive: true,
      createdAt: true,
      entitlements: {
        where: { key: "ALPHA_PLUS" },
        select: { expiresAt: true, revokedAt: true },
        take: 1,
      },
    },
  });
  return { items: rows.map((row) => serializeMember(row, now)) };
}


const inviteSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(1).max(80),
}).strict();

export async function provisionMemberAccount(input: unknown) {
  const actor = await requireAdminPermission("members", "create");
  const parsed = inviteSchema.parse(input);
  const prisma = await prepareDatabase();
  const now = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.memberUser.findUnique({
        where: { email: parsed.email },
        select: { id: true },
      });
      if (existing) {
        throw new MemberManagementError(409, "MEMBER_ALREADY_EXISTS", "A member account already exists for this email address.");
      }

      const member = await tx.memberUser.create({
        data: {
          email: parsed.email,
          displayName: parsed.displayName,
          emailVerified: false,
        },
        select: {
          id: true,
          email: true,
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
            email: member.email,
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
      throw new MemberManagementError(409, "MEMBER_ALREADY_EXISTS", "A member account already exists for this email address.");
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
    const existing = await tx.memberUser.findUnique({
      where: { email: parsed.email },
      select: { id: true, isActive: true, banned: true, banExpires: true },
    });
    const activeBan = existing?.banned === true &&
      (existing.banExpires === null || existing.banExpires > now);
    if (existing && (!existing.isActive || activeBan)) {
      throw new MemberManagementError(409, "MEMBER_DISABLED", "This member account is disabled and cannot receive access.");
    }

    const member = await tx.memberUser.upsert({
      where: { email: parsed.email },
      create: {
        email: parsed.email,
        displayName: parsed.displayName,
        emailVerified: false,
      },
      update: { displayName: parsed.displayName },
      select: { id: true, email: true, displayName: true, isActive: true, createdAt: true },
    });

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
          email: member.email,
          key: "ALPHA_PLUS",
          expiresAt: entitlement.expiresAt?.toISOString() ?? null,
        } satisfies Prisma.InputJsonObject,
      },
    });

    return {
      ...serializeMember({ ...member, entitlements: [entitlement] }, now),
      createdOrUpdated: existing ? "updated" : "created",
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
      select: { id: true, email: true },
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
          email: member.email,
          key: "ALPHA_PLUS",
        } satisfies Prisma.InputJsonObject,
      },
    });

    return { memberId: member.id, revokedAt: now.toISOString() };
  });
}
