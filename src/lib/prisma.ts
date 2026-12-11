import "server-only";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { Prisma, PrismaClient } from "../generated/prisma/client";
import { env } from "./env";
import { assertDatabaseReady } from "./database-readiness";

const globalForPrisma = globalThis as typeof globalThis & {
  memelandPrisma?: PrismaClient;
  memelandSqliteReady?: Promise<void>;
};

export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.memelandPrisma) {
    const adapter = new PrismaBetterSqlite3({ url: env.DATABASE_URL });
    globalForPrisma.memelandPrisma = new PrismaClient({
      adapter,
      log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }

  return globalForPrisma.memelandPrisma;
}

export async function prepareDatabase(): Promise<PrismaClient> {
  const client = getPrismaClient();

  if (!globalForPrisma.memelandSqliteReady) {
    globalForPrisma.memelandSqliteReady = (async () => {
      await client.$queryRawUnsafe("PRAGMA journal_mode = WAL");
      await client.$queryRawUnsafe("PRAGMA foreign_keys = ON");
      await client.$queryRawUnsafe("PRAGMA busy_timeout = 5000");
      await client.$queryRaw`SELECT 1`;
    })().catch((error: unknown) => {
      globalForPrisma.memelandSqliteReady = undefined;
      throw error;
    });
  }

  await globalForPrisma.memelandSqliteReady;
  return client;
}

export async function checkDatabaseReadiness(): Promise<void> {
  const client = await prepareDatabase();
  // RateLimit is the only model with a different physical table name (@@map).
  const tables = Object.values(Prisma.ModelName).map((model) =>
    model === "RateLimit" ? "rateLimit" : model,
  );
  await assertDatabaseReady(client, tables);
}
