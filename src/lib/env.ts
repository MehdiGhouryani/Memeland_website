import "server-only";

import { z } from "zod";

const schema = z
  .object({
    TELEGRAM_SYNC_KEY: z.string().optional(),
    MINI_BRIDGE_KEY: z.string().optional(),
    MINI_BRIDGE_PORT: z.string().optional(),
    MINI_ADMIN_MAP: z.string().optional(),
    DATABASE_URL: z
      .string()
      .regex(/^file:.+$/, "DATABASE_URL must be a SQLite file URL.")
      .default("file:./prisma/memeland.db"),
    CI: z.string().optional(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    MEMELAND_CI_TRUST_LOOPBACK_ORIGIN: z.enum(["1"]).optional(),
    MEMBER_AUTH_SECRET: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    RESEND_API_KEY: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(1).optional(),
    ),
    MEMBER_EMAIL_FROM: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(3).optional(),
    ),
    AUTH_SECRET: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    APP_URL: z
      .string()
      .url()
      .refine((value) => {
        if (!URL.canParse(value)) return false;
        const url = new URL(value);
        return (
          url.pathname === "/" &&
          !url.search &&
          !url.hash &&
          !url.username &&
          !url.password
        );
      }, "APP_URL must be an origin without credentials, path, query, or fragment")
      .default("http://localhost:3000"),
    MEMELAND_BACKUP_KEY: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().optional(),
    ),
  })
  .superRefine((value, context) => {
    if (value.MEMELAND_CI_TRUST_LOOPBACK_ORIGIN &&
        (value.CI !== "true" || value.APP_URL !== "https://memeland.test")) {
      context.addIssue({
        code: "custom",
        path: ["MEMELAND_CI_TRUST_LOOPBACK_ORIGIN"],
        message: "Loopback is restricted to the isolated CI test origin.",
      });
    }
    if (value.NODE_ENV === "production") {
      if (value.AUTH_SECRET && value.AUTH_SECRET === value.MEMBER_AUTH_SECRET) {
        context.addIssue({
          code: "custom",
          path: ["MEMBER_AUTH_SECRET"],
          message: "Member and admin authentication require distinct secrets.",
        });
      }
      if (!value.DATABASE_URL.startsWith("file:/")) {
        context.addIssue({
          code: "custom",
          path: ["DATABASE_URL"],
          message: "Production SQLite must use an absolute file path on persistent storage.",
        });
      }
      if (!value.MEMBER_AUTH_SECRET) {
        context.addIssue({
          code: "custom",
          path: ["MEMBER_AUTH_SECRET"],
          message: "MEMBER_AUTH_SECRET is required in production.",
        });
      }
      if (!value.RESEND_API_KEY || !value.MEMBER_EMAIL_FROM) {
        context.addIssue({
          code: "custom",
          path: ["RESEND_API_KEY"],
          message: "RESEND_API_KEY and MEMBER_EMAIL_FROM are required in production for member email sign-in.",
        });
      }
      if (!value.AUTH_SECRET) {
        context.addIssue({
          code: "custom",
          path: ["AUTH_SECRET"],
          message: "AUTH_SECRET is required in production.",
        });
      }

      const appUrl = URL.canParse(value.APP_URL) ? new URL(value.APP_URL) : undefined;
      if (
        appUrl &&
        (appUrl.protocol !== "https:" ||
          ["localhost", "127.0.0.1", "::1", "[::1]"].includes(appUrl.hostname))
      ) {
        context.addIssue({
          code: "custom",
          path: ["APP_URL"],
          message: "Production APP_URL must use HTTPS and a public hostname.",
        });
      }
    }
  });

export const env = schema.parse(process.env);
