import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { memberAuth } from "@/lib/member-auth";
import { prepareDatabase } from "@/lib/prisma";

export class MemberAuthenticationError extends Error {
  readonly statusCode = 401;
  constructor() {
    super("Member sign-in is required.");
    this.name = "MemberAuthenticationError";
  }
}

export class MemberEntitlementError extends Error {
  readonly statusCode = 403;
  constructor() {
    super("This member account does not have the required access.");
    this.name = "MemberEntitlementError";
  }
}

export const getCurrentMember = cache(async () => {
  const prisma = await prepareDatabase();
  const session = await memberAuth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const now = new Date();
  const user = await prisma.memberUser.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      displayName: true,
      isActive: true,
      banned: true,
      banExpires: true,
      entitlements: {
        where: {
          key: "ALPHA_PLUS",
          revokedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        select: { expiresAt: true },
        take: 1,
      },
    },
  });

  const activeBan = user?.banned === true &&
    (user.banExpires === null || user.banExpires > now);
  if (!user || !user.isActive || activeBan) return null;

  const alphaPlus = user.entitlements[0] ?? null;
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    hasAlphaPlus: alphaPlus !== null,
    alphaPlusExpiresAt: alphaPlus?.expiresAt ?? null,
    sessionExpiresAt: session.session.expiresAt,
  };
});

export async function requireAlphaPlusMember() {
  const member = await getCurrentMember();
  if (!member) throw new MemberAuthenticationError();
  if (!member.hasAlphaPlus) throw new MemberEntitlementError();
  return member;
}
