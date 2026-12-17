import "server-only";

import { cache } from "react";
import { miniCookie, miniIdentity } from "./mini";
import { cookies, headers } from "next/headers";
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
  const token = (await cookies()).get(miniCookie)?.value;
  if (token) {
    const profile = await miniIdentity({ session: token }).catch(() => null);
    if (!profile) return null;
    return memberAccess({ telegramId: profile.id }, new Date(profile.expires * 1000));
  }
  const session = await memberAuth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return memberAccess({ id: session.user.id }, session.session.expiresAt);
});

export async function memberAccess(where: { id: string } | { telegramId: string }, sessionExpiresAt?: Date) {
  const prisma = await prepareDatabase();
  const now = new Date();
  const user = await prisma.memberUser.findUnique({
    where,
    select: {
      id: true,
      email: true,
      telegramId: true,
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
    telegramId: user.telegramId,
    displayName: user.displayName,
    hasAlphaPlus: alphaPlus !== null,
    alphaPlusExpiresAt: alphaPlus?.expiresAt ?? null,
    sessionExpiresAt,
  };
}

export async function requireAlphaPlusMember() {
  const member = await getCurrentMember();
  if (!member) throw new MemberAuthenticationError();
  if (!member.hasAlphaPlus) throw new MemberEntitlementError();
  return member;
}
