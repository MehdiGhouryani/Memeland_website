import "server-only";

import { cache } from "react";
import { adminCookie, miniCookie, panelSession } from "./mini";
import { cookies, headers } from "next/headers";
import { auth } from "./auth";
import { prepareDatabase } from "./prisma";
import {
  assertAdminPermission,
  type AdminAction,
  type AdminResource,
} from "@/modules/identity/permissions";

export class AdminAuthenticationError extends Error {
  readonly statusCode = 401;

  constructor() {
    super("Authentication is required.");
    this.name = "AdminAuthenticationError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const getCurrentAdmin = cache(async () => {
  const prisma = await prepareDatabase();
  const jar = await cookies();
  const token = jar.get(adminCookie)?.value;
  if (jar.has(miniCookie) && !token) return null;
  if (token && token !== jar.get(miniCookie)?.value) return null;
  const session = token ? await panelSession(token).catch(() => null) : await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      isActive: true,
      banned: true,
      banExpires: true,
    },
  });

  if (!user || !user.isActive) return null;

  const activeBan =
    user.banned && (user.banExpires === null || user.banExpires > new Date());
  if (activeBan) return null;

  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    sessionId: session.session.id,
    sessionExpiresAt: session.session.expiresAt,
  };
});

export async function requireAdminPermission(
  resource: AdminResource,
  action: AdminAction,
) {
  const adminUser = await getCurrentAdmin();

  if (!adminUser) {
    throw new AdminAuthenticationError();
  }

  assertAdminPermission(adminUser.role, resource, action);
  return adminUser;
}
