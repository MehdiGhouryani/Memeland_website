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

/**
 * Private evidence metadata for one record. Object visibility is scoped to the
 * OWNER workspace or the ANALYST's own records. Raw observation payloads,
 * revision snapshots and all financial-result fields are intentionally omitted.
 */
export async function getAdminPerformanceEvidenceRecord(recordId: string) {
  const actor = await requireAdminPermission("performance", "readPrivate");
  if (typeof recordId !== "string" || recordId.length < 1 || recordId.length > 128) {
    return null;
  }

  const prisma = await prepareDatabase();
  const where: Prisma.PerformanceRecordWhereInput = {
    id: recordId,
    ...(actor.role === "OWNER" ? {} : { createdById: actor.id }),
  };

  return prisma.performanceRecord.findFirst({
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
      sources: {
        select: {
          sourceReference: {
            select: {
              id: true,
              title: true,
              publisher: true,
              canonicalUrl: true,
              publishedAt: true,
              retrievedAt: true,
            },
          },
        },
      },
      observations: {
        orderBy: [{ observedAt: "desc" }, { id: "asc" }],
        select: {
          id: true,
          sourceSystem: true,
          externalReference: true,
          payloadSchemaVersion: true,
          payloadSha256: true,
          observedAt: true,
          createdAt: true,
        },
      },
      revisions: {
        orderBy: [{ revisionNumber: "desc" }],
        select: {
          id: true,
          revisionNumber: true,
          schemaVersion: true,
          createdAt: true,
          editor: { select: { displayName: true } },
        },
      },
    },
  });
}
