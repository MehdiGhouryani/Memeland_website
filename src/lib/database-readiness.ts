import type { PrismaClient } from "../generated/prisma/client";

// Keep this at the latest committed migration; the regression test checks it.
export const REQUIRED_SCHEMA_MIGRATION = "20261210204000_performance_observation_immutability";

export async function assertDatabaseReady(
  client: Pick<PrismaClient, "$queryRaw">,
  requiredTables: readonly string[],
): Promise<void> {
  // These reads must run on every readiness request, independently of the
  // memoized connection setup. A previous success is not current DB health.
  const migrations = await client.$queryRaw<{
    migration_name: string;
    finished_at: unknown;
    rolled_back_at: unknown;
  }[]>`SELECT migration_name, finished_at, rolled_back_at FROM "_prisma_migrations"`;

  const latestApplied = migrations.some((migration) =>
    migration.migration_name === REQUIRED_SCHEMA_MIGRATION
    && migration.finished_at !== null
    && migration.rolled_back_at === null,
  );
  const unfinished = migrations.some((migration) =>
    migration.finished_at === null && migration.rolled_back_at === null,
  );
  if (!latestApplied || unfinished) {
    throw new Error("Database migrations are not ready.");
  }

  const tables = await client.$queryRaw<{ name: string }[]>`
    SELECT name FROM sqlite_schema WHERE type = 'table'
  `;
  const available = new Set(tables.map((table) => table.name));
  if (requiredTables.some((table) => !available.has(table))) {
    throw new Error("Application database tables are not ready.");
  }
}
