import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import { adminAuditListQuerySchema } from "./audit-contracts";

const DISPLAY_METADATA_KEYS = [
  "revisionNumber",
  "changedFields",
  "reason",
  "locale",
  "status",
  "visibility",
  "sourceCount",
] as const;

function summarizeMetadata(value: Prisma.JsonValue | null): string | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;

  const metadata = value as Record<string, unknown>;
  const parts: string[] = [];

  for (const key of DISPLAY_METADATA_KEYS) {
    const field = metadata[key];
    if (typeof field !== "string" && typeof field !== "number" && typeof field !== "boolean") continue;

    const label = key === "revisionNumber"
      ? "Revision"
      : key === "changedFields"
        ? "Changed"
        : key === "reason"
          ? "Review note"
          : key === "sourceCount"
            ? "Sources"
            : key.charAt(0).toUpperCase() + key.slice(1);
    const text = String(field).trim();
    if (!text) continue;
    parts.push(label + ": " + (text.length > 180 ? text.slice(0, 177) + "…" : text));
  }

  return parts.length > 0 ? parts.join(" · ") : null;
}

export async function listAdminAuditEvents(input: unknown = {}) {
  await requireAdminPermission("audit", "read");

  const query = adminAuditListQuerySchema.parse(input);
  const prisma = await prepareDatabase();

  const matchingActors = query.q
    ? await prisma.adminUser.findMany({
        where: { displayName: { contains: query.q } },
        select: { id: true },
        take: 100,
      })
    : [];

  const where: Prisma.AuditEventWhereInput = {
    ...(query.action ? { action: query.action } : {}),
    ...(query.actorId ? { actorAdminId: query.actorId } : {}),
    ...(query.targetType ? { targetType: query.targetType } : {}),
    ...(query.q ? {
      OR: [
        { action: { contains: query.q } },
        { targetType: { contains: query.q } },
        { targetId: { contains: query.q } },
        { correlationId: { contains: query.q } },
        ...(matchingActors.length > 0
          ? [{ actorAdminId: { in: matchingActors.map((actor) => actor.id) } }]
          : []),
      ],
    } : {}),
  };

  const totalCount = await prisma.auditEvent.count({ where });
  const pageCount = Math.max(1, Math.ceil(totalCount / query.pageSize));
  const page = Math.min(query.page, pageCount);

  const [rows, actionGroups, targetGroups, actorGroups] = await Promise.all([
    prisma.auditEvent.findMany({
      where,
      select: {
        id: true,
        actorType: true,
        actorAdminId: true,
        action: true,
        targetType: true,
        targetId: true,
        correlationId: true,
        metadata: true,
        schemaVersion: true,
        occurredAt: true,
      },
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * query.pageSize,
      take: query.pageSize + 1,
    }),
    prisma.auditEvent.groupBy({
      by: ["action"],
      orderBy: { action: "asc" },
      take: 100,
    }),
    prisma.auditEvent.groupBy({
      by: ["targetType"],
      where: { targetType: { not: null } },
      orderBy: { targetType: "asc" },
      take: 50,
    }),
    prisma.auditEvent.groupBy({
      by: ["actorAdminId"],
      where: { actorAdminId: { not: null } },
      orderBy: { actorAdminId: "asc" },
      take: 100,
    }),
  ]);

  const hasMore = rows.length > query.pageSize;
  const items = rows.slice(0, query.pageSize);
  const actorIds = [...new Set([
    ...items.flatMap((row) => row.actorAdminId ? [row.actorAdminId] : []),
    ...actorGroups.flatMap((row) => row.actorAdminId ? [row.actorAdminId] : []),
  ])];
  const actorRecords = actorIds.length > 0
    ? await prisma.adminUser.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, displayName: true },
      })
    : [];
  const actorNames = new Map(actorRecords.map((actor) => [actor.id, actor.displayName]));

  return {
    items: items.map((row) => ({
      id: row.id,
      actorType: row.actorType,
      actorName: row.actorAdminId ? actorNames.get(row.actorAdminId) ?? "Former admin" : null,
      action: row.action,
      targetType: row.targetType,
      targetId: row.targetId,
      correlationId: row.correlationId,
      schemaVersion: row.schemaVersion,
      metadataSummary: summarizeMetadata(row.metadata),
      occurredAt: row.occurredAt.toISOString(),
    })),
    page,
    pageSize: query.pageSize,
    hasMore,
    totalCount,
    filters: {
      q: query.q ?? "",
      action: query.action ?? "",
      actorId: query.actorId ?? "",
      targetType: query.targetType ?? "",
    },
    options: {
      actions: actionGroups.map((row) => row.action),
      actors: actorGroups.flatMap((row) => {
        if (!row.actorAdminId) return [];
        return [{
          id: row.actorAdminId,
          displayName: actorNames.get(row.actorAdminId) ?? "Former admin",
        }];
      }),
      targetTypes: targetGroups.flatMap((row) => row.targetType ? [row.targetType] : []),
    },
  };
}
