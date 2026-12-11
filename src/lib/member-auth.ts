import "server-only";

import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { env } from "@/lib/env";
import { getPrismaClient } from "@/lib/prisma";
import { sendMemberSignInCode } from "@/lib/member-email";

const prisma = getPrismaClient();

export const memberAuth = betterAuth({
  appName: "MemeLand Members",
  baseURL: env.APP_URL,
  basePath: "/api/member-auth",
  secret: env.MEMBER_AUTH_SECRET ?? "memeland-member-local-secret-never-use-in-production",
  trustedOrigins: async (request) => {
    const origins = [env.APP_URL];
    if (process.env.MEMELAND_CI_TRUST_LOOPBACK_ORIGIN !== "1" || !request) return origins;

    const origin = request.headers.get("origin");
    if (!origin || !URL.canParse(origin)) return origins;
    const parsedOrigin = new URL(origin);
    const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"];
    if (
      parsedOrigin.protocol === "http:" &&
      loopbackHosts.includes(parsedOrigin.hostname) &&
      parsedOrigin.port.length > 0 &&
      parsedOrigin.origin === origin &&
      !parsedOrigin.username &&
      !parsedOrigin.password
    ) {
      origins.push(parsedOrigin.origin);
    }
    return origins;
  },
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  user: {
    modelName: "MemberUser",
    fields: { name: "displayName" },
  },
  session: {
    modelName: "MemberSession",
    fields: { userId: "memberUserId" },
    expiresIn: 60 * 60 * 24 * 30,
    cookieCache: { enabled: false },
  },
  account: {
    modelName: "MemberAccount",
    fields: { userId: "memberUserId" },
  },
  verification: {
    modelName: "MemberVerification",
  },
  plugins: [
    emailOTP({
      disableSignUp: true,
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 5,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;

        const user = await prisma.memberUser.findUnique({
          where: { email: email.trim().toLowerCase() },
          select: { isActive: true, banned: true, banExpires: true },
        });
        const activeBan = user?.banned === true &&
          (user.banExpires === null || user.banExpires > new Date());

        // Unknown, disabled or banned addresses receive the same successful request response.
        if (!user || !user.isActive || activeBan) return;
        await sendMemberSignInCode(email.trim().toLowerCase(), otp).catch(() => {
          // Keep the response generic for unknown, disabled and temporarily undeliverable addresses.
          console.error("MemeLand member OTP delivery failed.");
        });
      },
    }),
  ],
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/email-otp/send-verification-otp": { window: 60, max: 3 },
      "/sign-in/email-otp": { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    cookiePrefix: "memeland-member",
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user: { email: string }) => ({
          data: { ...user, email: user.email.trim().toLowerCase() },
        }),
      },
      update: {
        before: async (user: { email?: string }) => ({
          data: {
            ...user,
            ...(typeof user.email === "string" ? { email: user.email.trim().toLowerCase() } : {}),
          },
        }),
      },
    },
    session: {
      create: {
        before: async (session: { userId: string }) => {
          const user = await prisma.memberUser.findUnique({
            where: { id: session.userId },
            select: { isActive: true, banned: true, banExpires: true },
          });
          const activeBan = user?.banned === true &&
            (user.banExpires === null || user.banExpires > new Date());

          if (!user || !user.isActive || activeBan) {
            throw new APIError("UNAUTHORIZED", {
              message: "This member account cannot start a session.",
            });
          }
          return { data: session };
        },
      },
    },
  },
});
