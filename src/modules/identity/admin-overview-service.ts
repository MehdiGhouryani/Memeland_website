import "server-only";

import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";

const CONTENT_STATUSES = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"] as const;
type ContentStatus = (typeof CONTENT_STATUSES)[number];
type StatusCounts = Record<ContentStatus, number>;
type StatusCountRow = { status: string; _count: { _all: number } };

function toStatusCounts(rows: readonly StatusCountRow[]): StatusCounts {
  const counts: StatusCounts = {
    DRAFT: 0,
    IN_REVIEW: 0,
    APPROVED: 0,
    PUBLISHED: 0,
    ARCHIVED: 0,
  };

  for (const row of rows) {
    if (Object.hasOwn(counts, row.status)) {
      counts[row.status as ContentStatus] = row._count._all;
    }
  }

  return counts;
}

function total(counts: StatusCounts): number {
  return CONTENT_STATUSES.reduce((sum, status) => sum + counts[status], 0);
}

export async function getAdminWorkspaceOverview() {
  const [actor] = await Promise.all([
    requireAdminPermission("articles", "readPrivate"),
    requireAdminPermission("projects", "readPrivate"),
    requireAdminPermission("calls", "readPrivate"),
  ]);

  const prisma = await prepareDatabase();
  const scope = actor.role === "OWNER" ? {} : { authorId: actor.id };
  const callScope = actor.role === "OWNER"
    ? {}
    : { authorId: actor.id, visibility: "PUBLIC" as const };

  const [articleRows, projectRows, callRows, updateRows] = await Promise.all([
    prisma.articleTranslation.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
    prisma.projectTranslation.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
    prisma.opportunityCall.groupBy({ by: ["status"], where: callScope, _count: { _all: true } }),
    prisma.projectUpdateTranslation.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
  ]);

  const sections = [
    { key: "articles", label: "Research articles", href: "/admin/articles", statuses: toStatusCounts(articleRows) },
    { key: "projects", label: "Opportunities", href: "/admin/projects", statuses: toStatusCounts(projectRows) },
    { key: "updates", label: "Project updates", href: "/admin/project-updates", statuses: toStatusCounts(updateRows) },
    { key: "calls", label: "Calls & setups", href: "/admin/calls", statuses: toStatusCounts(callRows) },
  ].map((section) => ({ ...section, total: total(section.statuses) }));

  const totals = CONTENT_STATUSES.reduce((result, status) => {
    result[status] = sections.reduce((sum, section) => sum + section.statuses[status], 0);
    return result;
  }, {
    DRAFT: 0,
    IN_REVIEW: 0,
    APPROVED: 0,
    PUBLISHED: 0,
    ARCHIVED: 0,
  } satisfies StatusCounts);

  return {
    scope: actor.role === "OWNER" ? "workspace" as const : "personal" as const,
    sections,
    totals,
  };
}
