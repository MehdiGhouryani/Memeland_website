import "server-only";

import { betterAuth } from "better-auth/minimal";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthOptions } from "./auth-options";
import { env } from "./env";
import { getPrismaClient } from "./prisma";

const prisma = getPrismaClient();

export const auth = betterAuth(
  createAuthOptions({
    database: prismaAdapter(prisma, { provider: "sqlite" }),
    prisma,
    appUrl: env.APP_URL,
    secret:
      env.AUTH_SECRET ?? "memeland-local-development-secret-never-use-in-production",
    isProduction: env.NODE_ENV === "production",
  }),
);
