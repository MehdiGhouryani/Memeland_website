import { APIError } from "better-auth/api";
import type { prismaAdapter } from "better-auth/adapters/prisma";
import type { PrismaClient } from "../generated/prisma/client";
import { authAccessControl } from "@/modules/identity/auth-access-control";

type AuthOptionsInput = {
  database: ReturnType<typeof prismaAdapter>;
  prisma: PrismaClient;
  appUrl: string;
  secret: string;
  isProduction: boolean;
};

export function createAuthOptions({
  database,
  prisma,
  appUrl,
  secret,
  isProduction,
}: AuthOptionsInput) {
  return {
    appName: "MEMELAND Admin",
    baseURL: appUrl,
    basePath: "/api/auth",
    secret,
    trustedOrigins: [appUrl],
    database,
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
    },
    user: {
      modelName: "AdminUser",
      fields: {
        name: "displayName",
      },
      additionalFields: {
        isActive: {
          type: "boolean" as const,
          required: true,
          defaultValue: true,
          input: false,
        },
      },
    },
    session: {
      modelName: "AdminSession",
      fields: {
        userId: "adminUserId",
      },
      expiresIn: 60 * 60 * 8,
      disableSessionRefresh: true,
      cookieCache: {
        enabled: false,
      },
    },
    account: {
      modelName: "AdminAccount",
    },
    verification: {
      modelName: "AdminVerification",
    },
    plugins: [
      (awaitlessAdminPlugin()),
    ],
    rateLimit: {
      enabled: true,
      storage: "database" as const,
      customRules: {
        "/sign-in/email": {
          window: 60,
          max: 5,
        },
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      cookiePrefix: "memeland-admin",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax" as const,
        secure: isProduction,
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user: { email: string; [key: string]: unknown }) => ({
            data: {
              ...user,
              email: user.email.trim().toLowerCase(),
            },
          }),
        },
        update: {
          before: async (user: { email?: unknown; [key: string]: unknown }) => ({
            data: {
              ...user,
              ...(typeof user.email === "string"
                ? { email: user.email.trim().toLowerCase() }
                : {}),
            },
          }),
        },
      },
      session: {
        create: {
          before: async (session: { userId: string; [key: string]: unknown }) => {
            const user = await prisma.adminUser.findUnique({
              where: { id: session.userId },
              select: {
                isActive: true,
                banned: true,
                banExpires: true,
              },
            });

            const activeBan =
              user?.banned === true &&
              (user.banExpires === null || user.banExpires > new Date());

            if (!user || !user.isActive || activeBan) {
              throw new APIError("UNAUTHORIZED", {
                message: "This account cannot start a session.",
              });
            }

            return { data: session };
          },
        },
        after: async (session: { userId: string; id: string }) => {
          await prisma.auditEvent.create({
            data: {
              actorType: "ADMIN",
              actorAdminId: session.userId,
              action: "ADMIN_SESSION_CREATED",
              targetType: "AdminSession",
              targetId: session.id,
            },
          });
        },
        delete: {
          after: async (session: { userId: string; id: string }) => {
            await prisma.auditEvent.create({
              data: {
                actorType: "ADMIN",
                actorAdminId: session.userId,
                action: "ADMIN_SESSION_REVOKED",
                targetType: "AdminSession",
                targetId: session.id,
              },
            });
          },
        },
      },
    },
  };
}

function awaitlessAdminPlugin() {
  // Kept in a tiny function so the runtime and schema-generator configs share one options factory.
  return adminPlugin({
    ...authAccessControl,
    defaultRole: "ANALYST",
    adminRoles: ["OWNER"],
  });
}

import { admin as adminPlugin } from "better-auth/plugins";
