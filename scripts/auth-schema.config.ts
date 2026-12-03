import "dotenv/config";

import { betterAuth } from "better-auth/minimal";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { createAuthOptions } from "../src/lib/auth-options";

const databaseUrl = process.env.DATABASE_URL ?? "file:./prisma/memeland.db";
const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: databaseUrl }),
  log: ["error"],
});

await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL");
await prisma.$queryRawUnsafe("PRAGMA foreign_keys = ON");
await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000");

export const auth = betterAuth(
  createAuthOptions({
    database: prismaAdapter(prisma, { provider: "sqlite" }),
    prisma,
    appUrl: process.env.APP_URL ?? "http://localhost:3000",
    secret:
      process.env.AUTH_SECRET ??
      "memeland-local-development-secret-never-use-in-production",
    isProduction: process.env.NODE_ENV === "production",
  }),
);
