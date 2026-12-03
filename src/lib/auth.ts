import "server-only";

import { betterAuth } from "better-auth/minimal";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { authAccessControl } from "@/modules/identity/auth-access-control";
import { env } from "./env";
import { getPrismaClient } from "./prisma";

const isProduction = env.NODE_ENV === "production";
const authSecret =
  env.AUTH_SECRET ?? "memeland-local-development-secret-never-use-in-production";

export const auth = betterAuth({
  appName: "MEMELAND Admin",
  baseURL: env.APP_URL,
  basePath: "/api/auth",
  secret: authSecret,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(getPrismaClient(), { provider: "sqlite" }),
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
        type: "boolean",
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
    admin({
      ...authAccessControl,
      defaultRole: "ANALYST",
      adminRoles: ["OWNER"],
    }),
  ],
  rateLimit: {
    enabled: true,
    storage: "database",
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
      sameSite: "lax",
      secure: isProduction,
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: {
            ...user,
            email: user.email.trim().toLowerCase(),
          },
        }),
      },
      update: {
        before: async (user) => ({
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
        before: async (session) => {
          const user = await getPrismaClient().adminUser.findUnique({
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
      after: async (session) => {
        await getPrismaClient().auditEvent.create({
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
        after: async (session) => {
          await getPrismaClient().auditEvent.create({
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
});
