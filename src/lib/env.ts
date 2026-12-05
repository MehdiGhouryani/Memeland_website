import "server-only";

import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().url().optional(),
);

const schema = z
  .object({
    DATABASE_URL: z
      .string()
      .regex(/^file:.+$/, "DATABASE_URL must be a SQLite file URL.")
      .default("file:./prisma/memeland.db"),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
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
    BOT_INTEGRATION_ENABLED: z.enum(["true", "false"]).default("false"),
    BOT_INTEGRATION_BASE_URL: optionalUrl,
    BOT_INTEGRATION_TOKEN: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    MEMELAND_BACKUP_KEY: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().optional(),
    ),
  })
  .superRefine((value, context) => {
    if (
      value.BOT_INTEGRATION_ENABLED === "true" &&
      (!value.BOT_INTEGRATION_BASE_URL || !value.BOT_INTEGRATION_TOKEN)
    ) {
      context.addIssue({
        code: "custom",
        message: "Bot integration requires a valid base URL and a token of at least 32 characters.",
      });
    }

    if (value.NODE_ENV === "production") {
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
