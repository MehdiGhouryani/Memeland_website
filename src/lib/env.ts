import "server-only";

import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().url().optional(),
);

const schema = z
  .object({
    DATABASE_URL: optionalUrl,
    DIRECT_URL: optionalUrl,
    AUTH_SECRET: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
    ),
    APP_URL: z.string().url().default("http://localhost:3000"),
    BOT_INTEGRATION_ENABLED: z.enum(["true", "false"]).default("false"),
    BOT_INTEGRATION_BASE_URL: optionalUrl,
    BOT_INTEGRATION_TOKEN: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().min(32).optional(),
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
  });

export const env = schema.parse(process.env);
