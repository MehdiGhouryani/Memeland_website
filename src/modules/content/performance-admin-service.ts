import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import { adminPerformanceListQuerySchema } from "./performance-admin-contracts";

/**
 * Private metadata-only inventory. It deliberately does not select or calculate
 * any return, P&L, fee-percentage or other financial-result fields.
 */
export async function listAdminPerformanceRecords(input: unknown = {}) {
  const actor = await requireAdminPermission("performance", "readPrivate");
  const query = adminPerformanceListQuerySchema.parse(input);
  const prisma = await prepareDatabase();

  const where: Prisma.PerformanceRecordWhereInput = {
    ...(actor.role === "OWNER" ? {} : { createdById: actor.id }),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q ? {
      OR: [
        { instrument: { contains: query.q } },
        { externalReference: { contains: query.q } },
      ],
    } : {}),
  };

  const totalCount = await prisma.performanceRecord.count({ where });
  const pageCount = Math.max(1, Math.ceil(totalCount / query.pageSize));
  const page = Math.min(query.page, pageCount);

  const items = await prisma.performanceRecord.findMany({
    where,
    select: {
      id: true,
      instrument: true,
      direction: true,
      timeframe: true,
      openedAt: true,
      closedAt: true,
      methodologyVersion: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      createdBy: { select: { displayName: true } },
      reviewer: { select: { displayName: true } },
      _count: {
        select: {
          sources: true,
          observations: true,
          revisions: true,
        },
      },
    },
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    skip: (page - 1) * query.pageSize,
    take: query.pageSize,
  });

  return {
    items,
    page,
    pageSize: query.pageSize,
    totalCount,
    pageCount,
    hasMore: page < pageCount,
    filters: {
      q: query.q ?? "",
      status: query.status ?? "",
    },
  };
}
