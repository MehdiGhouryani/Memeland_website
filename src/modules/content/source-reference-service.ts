import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import { ArticleWorkflowError } from "./article-workflow-error";
import {
  sourceReferenceCreateSchema,
  sourceReferenceListQuerySchema,
  sourceReferenceUpdateSchema,
} from "./contracts";

function notFound(): never {
  throw new ArticleWorkflowError(404, "ARTICLE_NOT_FOUND", "Article was not found.");
}

function conflict(message: string): never {
  throw new ArticleWorkflowError(409, "ARTICLE_WORKFLOW_CONFLICT", message);
}

function snapshotJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function sourceListContext(input: unknown) {
  const actor = await requireAdminPermission("articles", "readPrivate");
  const query = sourceReferenceListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const where: Prisma.SourceReferenceWhereInput = query.q
    ? {
        OR: [
          { title: { contains: query.q } },
          { canonicalUrl: { contains: query.q } },
          { publisher: { contains: query.q } },
        ],
      }
    : {};
  const args = {
    where,
    orderBy: [{ retrievedAt: "desc" as const }, { id: "desc" as const }],
    skip: (query.page - 1) * query.pageSize,
    take: query.pageSize + 1,
  };
  return { actor, prisma, query, args };
}

export async function listSourceOptions(input: unknown) {
  const { prisma, query, args } = await sourceListContext(input);
  const rows = await prisma.sourceReference.findMany({
    ...args,
    select: { id: true, title: true, publisher: true },
  });
  return {
    items: rows.slice(0, query.pageSize),
    page: query.page,
    hasMore: rows.length > query.pageSize,
  };
}

export async function listAdminSourceReferences(input: unknown = {}) {
  const { actor, prisma, query, args } = await sourceListContext(input);
  const rows = await prisma.sourceReference.findMany({
    ...args,
    select: {
      id: true,
      canonicalUrl: true,
      title: true,
      publisher: true,
      publishedAt: true,
      retrievedAt: true,
      addedBy: { select: { id: true, displayName: true } },
    },
  });

  const hasMore = rows.length > query.pageSize;
  const items = rows.slice(0, query.pageSize);
  const sourceIds = items.map((row) => row.id);
  const ownArticleUsage = actor.role === "OWNER" ? {} : { translation: { authorId: actor.id } };
  const ownProjectUsage = actor.role === "OWNER" ? {} : { translation: { authorId: actor.id } };
  const ownUpdateUsage = actor.role === "OWNER" ? {} : { translation: { authorId: actor.id } };
  const ownCallUsage = actor.role === "OWNER" ? {} : { call: { authorId: actor.id } };

  const [articleRows, projectRows, updateRows, callRows] = await Promise.all([
    prisma.articleTranslationSource.groupBy({
      by: ["sourceReferenceId"],
      where: { sourceReferenceId: { in: sourceIds }, ...ownArticleUsage },
      _count: { _all: true },
    }),
    prisma.projectTranslationSource.groupBy({
      by: ["sourceReferenceId"],
      where: { sourceReferenceId: { in: sourceIds }, ...ownProjectUsage },
      _count: { _all: true },
    }),
    prisma.projectUpdateTranslationSource.groupBy({
      by: ["sourceReferenceId"],
      where: { sourceReferenceId: { in: sourceIds }, ...ownUpdateUsage },
      _count: { _all: true },
    }),
    prisma.opportunityCallSource.groupBy({
      by: ["sourceReferenceId"],
      where: { sourceReferenceId: { in: sourceIds }, ...ownCallUsage },
      _count: { _all: true },
    }),
  ]);

  const performanceRows = actor.role === "EDITOR"
    ? []
    : await prisma.performanceRecordSource.groupBy({
        by: ["sourceReferenceId"],
        where: {
          sourceReferenceId: { in: sourceIds },
          ...(actor.role === "OWNER" ? {} : { performanceRecord: { createdById: actor.id } }),
        },
        _count: { _all: true },
      });

  function countsBySource(rows: Array<{ sourceReferenceId: string; _count: { _all: number } }>) {
    return new Map(rows.map((row) => [row.sourceReferenceId, row._count._all]));
  }
  const articleCounts = countsBySource(articleRows);
  const projectCounts = countsBySource(projectRows);
  const updateCounts = countsBySource(updateRows);
  const callCounts = countsBySource(callRows);
  const performanceCounts = countsBySource(performanceRows);

  return {
    items: items.map((row) => {
      const usage = {
        articles: articleCounts.get(row.id) ?? 0,
        opportunities: projectCounts.get(row.id) ?? 0,
        updates: updateCounts.get(row.id) ?? 0,
        calls: callCounts.get(row.id) ?? 0,
        performance: performanceCounts.get(row.id) ?? 0,
      };
      return {
        id: row.id,
        canonicalUrl: row.canonicalUrl,
        title: row.title,
        publisher: row.publisher,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        retrievedAt: row.retrievedAt.toISOString(),
        addedBy: row.addedBy,
        usage: { ...usage, total: Object.values(usage).reduce((sum, count) => sum + count, 0) },
      };
    }),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
    q: query.q ?? "",
  };
}

const SOURCE_USAGE_PAGE_SIZE = 25;
const SOURCE_USAGE_CURSOR_SECRET = env.AUTH_SECRET ?? "memeland-local-development-secret-never-use-in-production";

type SourceUsageGroup =
  | "articles"
  | "opportunities"
  | "updates"
  | "calls"
  | "performance";

type SourceUsageCursorKey =
  | "articlesCursor"
  | "opportunitiesCursor"
  | "updatesCursor"
  | "callsCursor"
  | "performanceCursor";

type SourceUsageCursors = Partial<Record<SourceUsageCursorKey, string>>;

type DecodedSourceUsageCursor = {
  direction: "after" | "before";
  updatedAt: Date;
  id: string;
};

type SourceUsageCursorEnvelope = {
  version: 1;
  sourceReferenceId: string;
  group: SourceUsageGroup;
  direction: "after" | "before";
  updatedAt: string;
  id: string;
};

function invalidSourceUsageCursor(): never {
  throw new ArticleWorkflowError(
    400,
    "INVALID_SOURCE_USAGE_CURSOR",
    "The Source usage cursor is invalid or belongs to a different Source section.",
  );
}

function decodeSourceUsageCursor(
  value: string | undefined,
  sourceReferenceId: string,
  group: SourceUsageGroup,
): DecodedSourceUsageCursor | null {
  if (value === undefined || value === "") return null;
  if (value.length > 1200 || !/^[A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$/.test(value)) {
    invalidSourceUsageCursor();
  }

  const [payload, suppliedSignature] = value.split(".");
  if (!payload || !suppliedSignature) invalidSourceUsageCursor();

  const expectedSignature = createHmac("sha256", SOURCE_USAGE_CURSOR_SECRET)
    .update(payload)
    .digest();
  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(suppliedSignature, "base64url");
  } catch {
    invalidSourceUsageCursor();
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    invalidSourceUsageCursor();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    invalidSourceUsageCursor();
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("version" in parsed) ||
    !("sourceReferenceId" in parsed) ||
    !("group" in parsed) ||
    !("direction" in parsed) ||
    !("updatedAt" in parsed) ||
    !("id" in parsed)
  ) {
    invalidSourceUsageCursor();
  }

  const cursor = parsed as SourceUsageCursorEnvelope;
  const timestamp = typeof cursor.updatedAt === "string" ? new Date(cursor.updatedAt) : null;
  if (
    cursor.version !== 1 ||
    cursor.sourceReferenceId !== sourceReferenceId ||
    cursor.group !== group ||
    (cursor.direction !== "after" && cursor.direction !== "before") ||
    typeof cursor.id !== "string" ||
    cursor.id.length < 1 ||
    cursor.id.length > 128 ||
    !timestamp ||
    !Number.isFinite(timestamp.getTime()) ||
    timestamp.toISOString() !== cursor.updatedAt
  ) {
    invalidSourceUsageCursor();
  }

  return {
    direction: cursor.direction,
    updatedAt: timestamp,
    id: cursor.id,
  };
}

function encodeSourceUsageCursor(
  sourceReferenceId: string,
  group: SourceUsageGroup,
  direction: "after" | "before",
  row: { id: string; updatedAt: Date },
): string {
  const envelope: SourceUsageCursorEnvelope = {
    version: 1,
    sourceReferenceId,
    group,
    direction,
    updatedAt: row.updatedAt.toISOString(),
    id: row.id,
  };
  const payload = Buffer.from(JSON.stringify(envelope)).toString("base64url");
  const signature = createHmac("sha256", SOURCE_USAGE_CURSOR_SECRET)
    .update(payload)
    .digest("base64url");
  return payload + "." + signature;
}

type SourceUsageSqlSpec = {
  table: string;
  sourceTable: string;
  sourceForeignKey: string;
  authorColumn?: string;
  publicOnlyForNonOwner?: boolean;
};

const SOURCE_USAGE_SQL = {
  articles: {
    table: "ArticleTranslation",
    sourceTable: "ArticleTranslationSource",
    sourceForeignKey: "translationId",
    authorColumn: "authorId",
  },
  opportunities: {
    table: "ProjectTranslation",
    sourceTable: "ProjectTranslationSource",
    sourceForeignKey: "translationId",
    authorColumn: "authorId",
  },
  updates: {
    table: "ProjectUpdateTranslation",
    sourceTable: "ProjectUpdateTranslationSource",
    sourceForeignKey: "translationId",
    authorColumn: "authorId",
  },
  calls: {
    table: "OpportunityCall",
    sourceTable: "OpportunityCallSource",
    sourceForeignKey: "callId",
    authorColumn: "authorId",
    publicOnlyForNonOwner: true,
  },
  performance: {
    table: "PerformanceRecord",
    sourceTable: "PerformanceRecordSource",
    sourceForeignKey: "performanceRecordId",
    authorColumn: "createdById",
  },
} as const satisfies Record<SourceUsageGroup, SourceUsageSqlSpec>;

async function sourceUsageCursorIds(
  prisma: Awaited<ReturnType<typeof prepareDatabase>>,
  sourceReferenceId: string,
  group: SourceUsageGroup,
  cursor: DecodedSourceUsageCursor | null,
  actor: { id: string; role: string },
): Promise<string[]> {
  if (group === "performance" && actor.role === "EDITOR") return [];

  const spec: SourceUsageSqlSpec = SOURCE_USAGE_SQL[group];
  const conditions = ['source."sourceReferenceId" = ?'];
  const values: Array<string | number> = [sourceReferenceId];

  if (actor.role !== "OWNER" && spec.authorColumn) {
    conditions.push('record."' + spec.authorColumn + '" = ?');
    values.push(actor.id);
  }
  if (actor.role !== "OWNER" && spec.publicOnlyForNonOwner) {
    conditions.push('record."visibility" = ?');
    values.push("PUBLIC");
  }

  if (cursor?.direction === "after") {
    conditions.push('(record."updatedAt" < ? OR (record."updatedAt" = ? AND record."id" > ?))');
    values.push(cursor.updatedAt.toISOString(), cursor.updatedAt.toISOString(), cursor.id);
  } else if (cursor?.direction === "before") {
    conditions.push('(record."updatedAt" > ? OR (record."updatedAt" = ? AND record."id" < ?))');
    values.push(cursor.updatedAt.toISOString(), cursor.updatedAt.toISOString(), cursor.id);
  }

  // Identifiers come from the fixed server-owned spec above; all values are bound.
  const updatedAtOrder = cursor?.direction === "before" ? "ASC" : "DESC";
  const idOrder = cursor?.direction === "before" ? "DESC" : "ASC";
  values.push(SOURCE_USAGE_PAGE_SIZE + 1);
  const query = [
    'SELECT record."id" AS "id"',
    'FROM "' + spec.table + '" AS record',
    'INNER JOIN "' + spec.sourceTable + '" AS source ON source."'+ spec.sourceForeignKey + '" = record."id"',
    "WHERE " + conditions.join(" AND "),
    'ORDER BY record."updatedAt" ' + updatedAtOrder + ', record."id" ' + idOrder,
    "LIMIT ?",
  ].join("\n");
  const rows = await prisma.$queryRawUnsafe<Array<{ id: string }>>(query, ...values);
  return rows.map((row) => row.id);
}
function visibleSourceUsageItems<T extends { id: string; updatedAt: Date }>(
  rows: T[],
  cursor: DecodedSourceUsageCursor | null,
  sourceReferenceId: string,
  group: SourceUsageGroup,
  totalCount: number,
) {
  const hasExtra = rows.length > SOURCE_USAGE_PAGE_SIZE;
  const selected = rows.slice(0, SOURCE_USAGE_PAGE_SIZE);
  const items = cursor?.direction === "before" ? selected.reverse() : selected;
  const hasPrevious = items.length > 0 && (
    cursor?.direction === "after" ||
    (cursor?.direction === "before" && hasExtra)
  );
  const hasNext = items.length > 0 && (
    cursor?.direction === "before" ||
    hasExtra
  );
  const first = items[0];
  const last = items[items.length - 1];

  return {
    items,
    totalCount,
    hasPrevious,
    hasNext,
    previousCursor: hasPrevious && first
      ? encodeSourceUsageCursor(sourceReferenceId, group, "before", first)
      : null,
    nextCursor: hasNext && last
      ? encodeSourceUsageCursor(sourceReferenceId, group, "after", last)
      : null,
  };
}

export async function getAdminSourceReference(
  sourceReferenceId: string,
  requestedCursors: SourceUsageCursors = {},
) {
  const actor = await requireAdminPermission("articles", "readPrivate");
  const prisma = await prepareDatabase();
  const source = await prisma.sourceReference.findUnique({
    where: { id: sourceReferenceId },
    select: {
      id: true,
      canonicalUrl: true,
      title: true,
      publisher: true,
      publishedAt: true,
      retrievedAt: true,
      createdAt: true,
      updatedAt: true,
      addedBy: { select: { id: true, displayName: true } },
    },
  });
  if (!source) notFound();

  const cursors = {
    articles: decodeSourceUsageCursor(requestedCursors.articlesCursor, sourceReferenceId, "articles"),
    opportunities: decodeSourceUsageCursor(requestedCursors.opportunitiesCursor, sourceReferenceId, "opportunities"),
    updates: decodeSourceUsageCursor(requestedCursors.updatesCursor, sourceReferenceId, "updates"),
    calls: decodeSourceUsageCursor(requestedCursors.callsCursor, sourceReferenceId, "calls"),
    performance: decodeSourceUsageCursor(requestedCursors.performanceCursor, sourceReferenceId, "performance"),
  };
  const ownTranslation = actor.role === "OWNER" ? {} : { authorId: actor.id };
  const ownCall = actor.role === "OWNER"
    ? {}
    : { authorId: actor.id, visibility: "PUBLIC" as const };
  const ownPerformance = actor.role === "OWNER"
    ? {}
    : { createdById: actor.id };

  const articleVisibilityWhere: Prisma.ArticleTranslationWhereInput = {
    ...ownTranslation,
    sources: { some: { sourceReferenceId } },
  };
  const opportunityVisibilityWhere: Prisma.ProjectTranslationWhereInput = {
    ...ownTranslation,
    sources: { some: { sourceReferenceId } },
  };
  const updateVisibilityWhere: Prisma.ProjectUpdateTranslationWhereInput = {
    ...ownTranslation,
    sources: { some: { sourceReferenceId } },
  };
  const callVisibilityWhere: Prisma.OpportunityCallWhereInput = {
    ...ownCall,
    sources: { some: { sourceReferenceId } },
  };
  const performanceVisibilityWhere: Prisma.PerformanceRecordWhereInput = {
    ...ownPerformance,
    sources: { some: { sourceReferenceId } },
  };


  const performanceVisible = actor.role !== "EDITOR";

  const [
    articleCursorRecord,
    opportunityCursorRecord,
    updateCursorRecord,
    callCursorRecord,
    performanceCursorRecord,
  ] = await Promise.all([
    cursors.articles
      ? prisma.articleTranslation.findFirst({
          where: { id: cursors.articles.id, ...articleVisibilityWhere },
          select: { updatedAt: true },
        })
      : Promise.resolve(null),
    cursors.opportunities
      ? prisma.projectTranslation.findFirst({
          where: { id: cursors.opportunities.id, ...opportunityVisibilityWhere },
          select: { updatedAt: true },
        })
      : Promise.resolve(null),
    cursors.updates
      ? prisma.projectUpdateTranslation.findFirst({
          where: { id: cursors.updates.id, ...updateVisibilityWhere },
          select: { updatedAt: true },
        })
      : Promise.resolve(null),
    cursors.calls
      ? prisma.opportunityCall.findFirst({
          where: { id: cursors.calls.id, ...callVisibilityWhere },
          select: { updatedAt: true },
        })
      : Promise.resolve(null),
    cursors.performance && performanceVisible
      ? prisma.performanceRecord.findFirst({
          where: { id: cursors.performance.id, ...performanceVisibilityWhere },
          select: { updatedAt: true },
        })
      : Promise.resolve(null),
  ]);

  if (
    (cursors.articles && articleCursorRecord?.updatedAt.toISOString() !== cursors.articles.updatedAt.toISOString()) ||
    (cursors.opportunities && opportunityCursorRecord?.updatedAt.toISOString() !== cursors.opportunities.updatedAt.toISOString()) ||
    (cursors.updates && updateCursorRecord?.updatedAt.toISOString() !== cursors.updates.updatedAt.toISOString()) ||
    (cursors.calls && callCursorRecord?.updatedAt.toISOString() !== cursors.calls.updatedAt.toISOString()) ||
    (cursors.performance && performanceCursorRecord?.updatedAt.toISOString() !== cursors.performance.updatedAt.toISOString())
  ) {
    invalidSourceUsageCursor();
  }
  const [
    articleIds, articleTotal,
    projectIds, projectTotal,
    updateIds, updateTotal,
    callIds, callTotal,
    performanceIds, performanceTotal,
  ] = await Promise.all([
    sourceUsageCursorIds(prisma, sourceReferenceId, "articles", cursors.articles, actor),
    prisma.articleTranslation.count({ where: articleVisibilityWhere }),
    sourceUsageCursorIds(prisma, sourceReferenceId, "opportunities", cursors.opportunities, actor),
    prisma.projectTranslation.count({ where: opportunityVisibilityWhere }),
    sourceUsageCursorIds(prisma, sourceReferenceId, "updates", cursors.updates, actor),
    prisma.projectUpdateTranslation.count({ where: updateVisibilityWhere }),
    sourceUsageCursorIds(prisma, sourceReferenceId, "calls", cursors.calls, actor),
    prisma.opportunityCall.count({ where: callVisibilityWhere }),
    performanceVisible
      ? sourceUsageCursorIds(prisma, sourceReferenceId, "performance", cursors.performance, actor)
      : Promise.resolve([]),
    performanceVisible
      ? prisma.performanceRecord.count({ where: performanceVisibilityWhere })
      : Promise.resolve(0),
  ]);

  const [
    articleRows,
    projectRows,
    updateRows,
    callRows,
    performanceRows,
  ] = await Promise.all([
    articleIds.length
      ? prisma.articleTranslation.findMany({
          where: { ...articleVisibilityWhere, id: { in: articleIds } },
          select: { id: true, title: true, slug: true, locale: true, status: true, updatedAt: true },
          orderBy: cursors.articles?.direction === "before"
            ? [{ updatedAt: "asc" }, { id: "desc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }],
          take: articleIds.length,
        })
      : Promise.resolve([]),
    projectIds.length
      ? prisma.projectTranslation.findMany({
          where: { ...opportunityVisibilityWhere, id: { in: projectIds } },
          select: { id: true, name: true, slug: true, locale: true, status: true, updatedAt: true },
          orderBy: cursors.opportunities?.direction === "before"
            ? [{ updatedAt: "asc" }, { id: "desc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }],
          take: projectIds.length,
        })
      : Promise.resolve([]),
    updateIds.length
      ? prisma.projectUpdateTranslation.findMany({
          where: { ...updateVisibilityWhere, id: { in: updateIds } },
          select: { id: true, title: true, locale: true, status: true, updatedAt: true },
          orderBy: cursors.updates?.direction === "before"
            ? [{ updatedAt: "asc" }, { id: "desc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }],
          take: updateIds.length,
        })
      : Promise.resolve([]),
    callIds.length
      ? prisma.opportunityCall.findMany({
          where: { ...callVisibilityWhere, id: { in: callIds } },
          select: { id: true, title: true, slug: true, status: true, visibility: true, updatedAt: true },
          orderBy: cursors.calls?.direction === "before"
            ? [{ updatedAt: "asc" }, { id: "desc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }],
          take: callIds.length,
        })
      : Promise.resolve([]),
    performanceVisible && performanceIds.length
      ? prisma.performanceRecord.findMany({
          where: { ...performanceVisibilityWhere, id: { in: performanceIds } },
          select: { id: true, instrument: true, timeframe: true, direction: true, status: true, openedAt: true, updatedAt: true },
          orderBy: cursors.performance?.direction === "before"
            ? [{ updatedAt: "asc" }, { id: "desc" }]
            : [{ updatedAt: "desc" }, { id: "asc" }],
          take: performanceIds.length,
        })
      : Promise.resolve([]),
  ]);

  const articleUsage = visibleSourceUsageItems(
    articleRows,
    cursors.articles,
    sourceReferenceId,
    "articles",
    articleTotal,
  );
  const opportunityUsage = visibleSourceUsageItems(
    projectRows,
    cursors.opportunities,
    sourceReferenceId,
    "opportunities",
    projectTotal,
  );
  const updateUsage = visibleSourceUsageItems(
    updateRows,
    cursors.updates,
    sourceReferenceId,
    "updates",
    updateTotal,
  );
  const callUsage = visibleSourceUsageItems(
    callRows,
    cursors.calls,
    sourceReferenceId,
    "calls",
    callTotal,
  );
  const performanceUsage = visibleSourceUsageItems(
    performanceRows,
    cursors.performance,
    sourceReferenceId,
    "performance",
    performanceTotal,
  );

  return {
    source: {
      ...source,
      publishedAt: source.publishedAt?.toISOString() ?? null,
      retrievedAt: source.retrievedAt.toISOString(),
      createdAt: source.createdAt.toISOString(),
      updatedAt: source.updatedAt.toISOString(),
    },
    usage: {
      articles: {
        ...articleUsage,
        items: articleUsage.items.map((row) => ({
          ...row,
          href: `/admin/articles/${row.id}`,
          label: row.title,
          detail: `${(row as { locale: string }).locale.toUpperCase()} · ${(row as { status: string }).status}`,
        })),
      },
      opportunities: {
        ...opportunityUsage,
        items: opportunityUsage.items.map((row) => ({
          ...row,
          href: `/admin/projects/${row.id}`,
          label: (row as { name: string }).name,
          detail: `${(row as { locale: string }).locale.toUpperCase()} · ${(row as { status: string }).status}`,
        })),
      },
      updates: {
        ...updateUsage,
        items: updateUsage.items.map((row) => ({
          ...row,
          href: `/admin/project-updates/${row.id}`,
          label: (row as { title: string }).title,
          detail: `${(row as { locale: string }).locale.toUpperCase()} · ${(row as { status: string }).status}`,
        })),
      },
      calls: {
        ...callUsage,
        items: callUsage.items.map((row) => ({
          ...row,
          href: `/admin/calls/${row.id}`,
          label: row.title,
          detail: `${row.visibility === "ALPHA_PLUS" ? "Alpha Plus" : "Public"} · ${row.status}`,
        })),
      },
      performance: {
        ...performanceUsage,
        items: performanceUsage.items.map((row) => ({
          ...row,
          label: (row as { instrument: string }).instrument,
          detail: `${(row as { direction: string }).direction} · ${(row as { timeframe: string }).timeframe} · ${(row as { status: string }).status}`,
        })),
      },
    },
    canSeePerformanceUsage: performanceVisible,
  };
}

export async function updateSourceReference(sourceReferenceId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "update");
  if (actor.role !== "OWNER") {
    throw new ArticleWorkflowError(
      403,
      "SOURCE_REFERENCE_OWNER_REQUIRED",
      "Only an Owner can correct shared Source metadata.",
    );
  }

  const parsed = sourceReferenceUpdateSchema.parse(input);
  const prisma = await prepareDatabase();

  const source = await prisma.$transaction(async (tx) => {
    const current = await tx.sourceReference.findUnique({
      where: { id: sourceReferenceId },
      select: {
        id: true,
        canonicalUrl: true,
        title: true,
        publisher: true,
        publishedAt: true,
        retrievedAt: true,
      },
    });
    if (!current) {
      throw new ArticleWorkflowError(404, "SOURCE_REFERENCE_NOT_FOUND", "Source reference was not found.");
    }

    if (parsed.canonicalUrl !== undefined && parsed.canonicalUrl !== current.canonicalUrl) {
      const duplicate = await tx.sourceReference.findFirst({
        where: { canonicalUrl: parsed.canonicalUrl, id: { not: sourceReferenceId } },
        select: { id: true },
      });
      if (duplicate) {
        conflict("Another Source already uses this canonical URL.");
      }
    }

    const data: Prisma.SourceReferenceUpdateInput = {};
    if (parsed.canonicalUrl !== undefined) data.canonicalUrl = parsed.canonicalUrl;
    if (parsed.title !== undefined) data.title = parsed.title;
    if (Object.hasOwn(parsed, "publisher")) data.publisher = parsed.publisher ?? null;
    if (Object.hasOwn(parsed, "publishedAt")) {
      data.publishedAt = parsed.publishedAt ? new Date(parsed.publishedAt) : null;
    }

    const updated = await tx.sourceReference.update({
      where: { id: sourceReferenceId },
      data,
      select: {
        id: true,
        canonicalUrl: true,
        title: true,
        publisher: true,
        publishedAt: true,
        retrievedAt: true,
      },
    });

    const before = {
      canonicalUrl: current.canonicalUrl,
      title: current.title,
      publisher: current.publisher,
      publishedAt: current.publishedAt?.toISOString() ?? null,
    };
    const after = {
      canonicalUrl: updated.canonicalUrl,
      title: updated.title,
      publisher: updated.publisher,
      publishedAt: updated.publishedAt?.toISOString() ?? null,
    };
    const changedFields = (Object.keys(before) as Array<keyof typeof before>)
      .filter((field) => before[field] !== after[field]);

    if (changedFields.length > 0) {
      await tx.auditEvent.create({
        data: {
          actorType: "ADMIN",
          actorAdminId: actor.id,
          action: "SOURCE_REFERENCE_UPDATED",
          targetType: "SourceReference",
          targetId: sourceReferenceId,
          metadata: snapshotJson({ changedFields, before, after }),
        },
      });
    }

    return updated;
  });

  return {
    id: source.id,
    canonicalUrl: source.canonicalUrl,
    title: source.title,
    publisher: source.publisher,
    publishedAt: source.publishedAt?.toISOString() ?? null,
    retrievedAt: source.retrievedAt.toISOString(),
  };
}

export async function createSourceReference(input: unknown) {
  const actor = await requireAdminPermission("articles", "create");
  const parsed = sourceReferenceCreateSchema.parse(input);
  const prisma = await prepareDatabase();

  const source = await prisma.$transaction(async (tx) => {
    const created = await tx.sourceReference.create({
      data: {
        canonicalUrl: parsed.canonicalUrl,
        title: parsed.title,
        publisher: parsed.publisher ?? null,
        publishedAt: parsed.publishedAt ? new Date(parsed.publishedAt) : null,
        addedBy: { connect: { id: actor.id } },
      },
      select: {
        id: true,
        canonicalUrl: true,
        title: true,
        publisher: true,
        publishedAt: true,
        retrievedAt: true,
      },
    });

    await tx.auditEvent.create({
      data: {
        actorType: "ADMIN",
        actorAdminId: actor.id,
        action: "SOURCE_REFERENCE_CREATED",
        targetType: "SourceReference",
        targetId: created.id,
        metadata: snapshotJson({
          canonicalUrl: created.canonicalUrl,
          title: created.title,
          publisher: created.publisher,
        }),
      },
    });

    return created;
  });

  return {
    id: source.id,
    canonicalUrl: source.canonicalUrl,
    title: source.title,
    publisher: source.publisher,
    publishedAt: source.publishedAt?.toISOString() ?? null,
    retrievedAt: source.retrievedAt.toISOString(),
  };
}
