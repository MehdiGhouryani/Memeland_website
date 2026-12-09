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


const INBOX_ITEM_LIMIT = 8;

type AdminInboxItem = {
  key: string;
  kind: string;
  title: string;
  locale: string | null;
  authorName: string;
  status: string;
  href: string;
  activityAt: string;
  ageDays: number;
};

type AdminInboxQueue = {
  key: string;
  label: string;
  description: string;
  totalCount: number;
  orderingNote: string;
  items: AdminInboxItem[];
};

function toInboxItem(input: {
  id: string;
  kind: string;
  title: string;
  locale?: string | null;
  authorName: string;
  status: string;
  href: string;
  activityAt: Date | null;
  updatedAt: Date;
}): AdminInboxItem {
  const activityAt = input.activityAt ?? input.updatedAt;
  const ageDays = Math.max(0, Math.floor((Date.now() - activityAt.getTime()) / 86_400_000));
  return {
    key: `${input.kind}:${input.id}`,
    kind: input.kind,
    title: input.title,
    locale: input.locale ?? null,
    authorName: input.authorName,
    status: input.status,
    href: input.href,
    activityAt: activityAt.toISOString(),
    ageDays,
  };
}

function toInboxQueue(
  input: Omit<AdminInboxQueue, "items"> & { items: AdminInboxItem[]; oldestFirst: boolean },
): AdminInboxQueue {
  const items = input.items
    .slice()
    .sort((left, right) => {
      const difference = Date.parse(left.activityAt) - Date.parse(right.activityAt);
      return (input.oldestFirst ? difference : -difference) || left.key.localeCompare(right.key);
    })
    .slice(0, INBOX_ITEM_LIMIT);

  return {
    key: input.key,
    label: input.label,
    description: input.description,
    totalCount: input.totalCount,
    orderingNote: input.orderingNote,
    items,
  };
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


  const queues: AdminInboxQueue[] = [];

  if (actor.role === "OWNER") {
    const reviewWhere = { status: "IN_REVIEW" as const, authorId: { not: actor.id } };
    const publishWhere = {
      status: "APPROVED" as const,
      reviewerId: { not: null },
      approvedAt: { not: null },
    };

    const [
      articleReviewRows, articleReviewCount,
      projectReviewRows, projectReviewCount,
      updateReviewRows, updateReviewCount,
      callReviewRows, callReviewCount,
    ] = await Promise.all([
      prisma.articleTranslation.findMany({
        where: reviewWhere,
        select: { id: true, locale: true, title: true, status: true, submittedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.articleTranslation.count({ where: reviewWhere }),
      prisma.projectTranslation.findMany({
        where: reviewWhere,
        select: { id: true, locale: true, name: true, status: true, submittedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectTranslation.count({ where: reviewWhere }),
      prisma.projectUpdateTranslation.findMany({
        where: reviewWhere,
        select: { id: true, locale: true, title: true, status: true, submittedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectUpdateTranslation.count({ where: reviewWhere }),
      prisma.opportunityCall.findMany({
        where: reviewWhere,
        select: { id: true, title: true, status: true, submittedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.opportunityCall.count({ where: reviewWhere }),
    ]);

    const reviewItems = [
      ...articleReviewRows.map((row) => toInboxItem({
        id: row.id, kind: "Research article", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/articles/${row.id}`,
        activityAt: row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...projectReviewRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity", title: row.name, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/projects/${row.id}`,
        activityAt: row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...updateReviewRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity update", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/project-updates/${row.id}`,
        activityAt: row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...callReviewRows.map((row) => toInboxItem({
        id: row.id, kind: "Call / setup", title: row.title, authorName: row.author.displayName,
        status: row.status, href: `/admin/calls/${row.id}`, activityAt: row.submittedAt, updatedAt: row.updatedAt,
      })),
    ];

    queues.push(toInboxQueue({
      key: "independent-review",
      label: "Awaiting independent review",
      description: "Submissions from other administrators. Authors are excluded so nobody is prompted to approve their own work.",
      totalCount: articleReviewCount + projectReviewCount + updateReviewCount + callReviewCount,
      orderingNote: "Oldest submissions first · showing up to eight",
      items: reviewItems,
      oldestFirst: true,
    }));

    const [
      articlePublishRows, articlePublishCount,
      projectPublishRows, projectPublishCount,
      updatePublishRows, updatePublishCount,
      callPublishRows, callPublishCount,
    ] = await Promise.all([
      prisma.articleTranslation.findMany({
        where: publishWhere,
        select: { id: true, locale: true, title: true, status: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ approvedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.articleTranslation.count({ where: publishWhere }),
      prisma.projectTranslation.findMany({
        where: publishWhere,
        select: { id: true, locale: true, name: true, status: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ approvedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectTranslation.count({ where: publishWhere }),
      prisma.projectUpdateTranslation.findMany({
        where: publishWhere,
        select: { id: true, locale: true, title: true, status: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ approvedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectUpdateTranslation.count({ where: publishWhere }),
      prisma.opportunityCall.findMany({
        where: publishWhere,
        select: { id: true, title: true, status: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ approvedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.opportunityCall.count({ where: publishWhere }),
    ]);

    const publishItems = [
      ...articlePublishRows.map((row) => toInboxItem({
        id: row.id, kind: "Research article", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/articles/${row.id}`,
        activityAt: row.approvedAt, updatedAt: row.updatedAt,
      })),
      ...projectPublishRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity", title: row.name, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/projects/${row.id}`,
        activityAt: row.approvedAt, updatedAt: row.updatedAt,
      })),
      ...updatePublishRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity update", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/project-updates/${row.id}`,
        activityAt: row.approvedAt, updatedAt: row.updatedAt,
      })),
      ...callPublishRows.map((row) => toInboxItem({
        id: row.id, kind: "Call / setup", title: row.title, authorName: row.author.displayName,
        status: row.status, href: `/admin/calls/${row.id}`, activityAt: row.approvedAt, updatedAt: row.updatedAt,
      })),
    ];

    queues.push(toInboxQueue({
      key: "ready-to-publish",
      label: "Approved · ready to publish",
      description: "Content with a recorded independent reviewer and approval, ready for an OWNER publication decision.",
      totalCount: articlePublishCount + projectPublishCount + updatePublishCount + callPublishCount,
      orderingNote: "Longest-waiting approvals first · showing up to eight",
      items: publishItems,
      oldestFirst: true,
    }));
  } else {
    const draftWhere = { status: "DRAFT" as const, authorId: actor.id };
    const waitingStatuses: Array<"IN_REVIEW" | "APPROVED"> = ["IN_REVIEW", "APPROVED"];
    const waitingWhere = { status: { in: waitingStatuses }, authorId: actor.id };
    const publicDraftWhere = { ...draftWhere, visibility: "PUBLIC" as const };
    const publicWaitingWhere = { ...waitingWhere, visibility: "PUBLIC" as const };

    const [
      articleDraftRows, articleDraftCount,
      projectDraftRows, projectDraftCount,
      updateDraftRows, updateDraftCount,
      callDraftRows, callDraftCount,
    ] = await Promise.all([
      prisma.articleTranslation.findMany({
        where: draftWhere,
        select: { id: true, locale: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.articleTranslation.count({ where: draftWhere }),
      prisma.projectTranslation.findMany({
        where: draftWhere,
        select: { id: true, locale: true, name: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectTranslation.count({ where: draftWhere }),
      prisma.projectUpdateTranslation.findMany({
        where: draftWhere,
        select: { id: true, locale: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectUpdateTranslation.count({ where: draftWhere }),
      prisma.opportunityCall.findMany({
        where: publicDraftWhere,
        select: { id: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.opportunityCall.count({ where: publicDraftWhere }),
    ]);

    const draftItems = [
      ...articleDraftRows.map((row) => toInboxItem({
        id: row.id, kind: "Research article", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/articles/${row.id}`,
        activityAt: row.updatedAt, updatedAt: row.updatedAt,
      })),
      ...projectDraftRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity", title: row.name, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/projects/${row.id}`,
        activityAt: row.updatedAt, updatedAt: row.updatedAt,
      })),
      ...updateDraftRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity update", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/project-updates/${row.id}`,
        activityAt: row.updatedAt, updatedAt: row.updatedAt,
      })),
      ...callDraftRows.map((row) => toInboxItem({
        id: row.id, kind: "Call / setup", title: row.title, authorName: row.author.displayName,
        status: row.status, href: `/admin/calls/${row.id}`, activityAt: row.updatedAt, updatedAt: row.updatedAt,
      })),
    ];

    queues.push(toInboxQueue({
      key: "your-drafts",
      label: "Your drafts",
      description: "Drafts you own and can continue editing or submit for review.",
      totalCount: articleDraftCount + projectDraftCount + updateDraftCount + callDraftCount,
      orderingNote: "Recently updated first · showing up to eight",
      items: draftItems,
      oldestFirst: false,
    }));

    const [
      articleWaitingRows, articleWaitingCount,
      projectWaitingRows, projectWaitingCount,
      updateWaitingRows, updateWaitingCount,
      callWaitingRows, callWaitingCount,
    ] = await Promise.all([
      prisma.articleTranslation.findMany({
        where: waitingWhere,
        select: { id: true, locale: true, title: true, status: true, submittedAt: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.articleTranslation.count({ where: waitingWhere }),
      prisma.projectTranslation.findMany({
        where: waitingWhere,
        select: { id: true, locale: true, name: true, status: true, submittedAt: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectTranslation.count({ where: waitingWhere }),
      prisma.projectUpdateTranslation.findMany({
        where: waitingWhere,
        select: { id: true, locale: true, title: true, status: true, submittedAt: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.projectUpdateTranslation.count({ where: waitingWhere }),
      prisma.opportunityCall.findMany({
        where: publicWaitingWhere,
        select: { id: true, title: true, status: true, submittedAt: true, approvedAt: true, updatedAt: true, author: { select: { displayName: true } } },
        orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
        take: INBOX_ITEM_LIMIT,
      }),
      prisma.opportunityCall.count({ where: publicWaitingWhere }),
    ]);

    const waitingItems = [
      ...articleWaitingRows.map((row) => toInboxItem({
        id: row.id, kind: "Research article", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/articles/${row.id}`,
        activityAt: row.status === "APPROVED" ? row.approvedAt : row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...projectWaitingRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity", title: row.name, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/projects/${row.id}`,
        activityAt: row.status === "APPROVED" ? row.approvedAt : row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...updateWaitingRows.map((row) => toInboxItem({
        id: row.id, kind: "Opportunity update", title: row.title, locale: row.locale,
        authorName: row.author.displayName, status: row.status, href: `/admin/project-updates/${row.id}`,
        activityAt: row.status === "APPROVED" ? row.approvedAt : row.submittedAt, updatedAt: row.updatedAt,
      })),
      ...callWaitingRows.map((row) => toInboxItem({
        id: row.id, kind: "Call / setup", title: row.title, authorName: row.author.displayName,
        status: row.status, href: `/admin/calls/${row.id}`,
        activityAt: row.status === "APPROVED" ? row.approvedAt : row.submittedAt, updatedAt: row.updatedAt,
      })),
    ];

    queues.push(toInboxQueue({
      key: "submitted-work",
      label: "Submitted · awaiting review or publication",
      description: "Your own submissions. IN REVIEW is awaiting an independent OWNER; APPROVED is awaiting publication.",
      totalCount: articleWaitingCount + projectWaitingCount + updateWaitingCount + callWaitingCount,
      orderingNote: "Longest-waiting submissions first · showing up to eight",
      items: waitingItems,
      oldestFirst: true,
    }));
  }

  const [
    recentArticleRows, recentArticleCount,
    recentProjectRows, recentProjectCount,
    recentUpdateRows, recentUpdateCount,
    recentCallRows, recentCallCount,
  ] = await Promise.all([
    prisma.articleTranslation.findMany({
      where: scope,
      select: { id: true, locale: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: INBOX_ITEM_LIMIT,
    }),
    prisma.articleTranslation.count({ where: scope }),
    prisma.projectTranslation.findMany({
      where: scope,
      select: { id: true, locale: true, name: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: INBOX_ITEM_LIMIT,
    }),
    prisma.projectTranslation.count({ where: scope }),
    prisma.projectUpdateTranslation.findMany({
      where: scope,
      select: { id: true, locale: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: INBOX_ITEM_LIMIT,
    }),
    prisma.projectUpdateTranslation.count({ where: scope }),
    prisma.opportunityCall.findMany({
      where: callScope,
      select: { id: true, title: true, status: true, updatedAt: true, author: { select: { displayName: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: INBOX_ITEM_LIMIT,
    }),
    prisma.opportunityCall.count({ where: callScope }),
  ]);

  const recentItems = [
    ...recentArticleRows.map((row) => toInboxItem({
      id: row.id, kind: "Research article", title: row.title, locale: row.locale,
      authorName: row.author.displayName, status: row.status, href: `/admin/articles/${row.id}`,
      activityAt: row.updatedAt, updatedAt: row.updatedAt,
    })),
    ...recentProjectRows.map((row) => toInboxItem({
      id: row.id, kind: "Opportunity", title: row.name, locale: row.locale,
      authorName: row.author.displayName, status: row.status, href: `/admin/projects/${row.id}`,
      activityAt: row.updatedAt, updatedAt: row.updatedAt,
    })),
    ...recentUpdateRows.map((row) => toInboxItem({
      id: row.id, kind: "Opportunity update", title: row.title, locale: row.locale,
      authorName: row.author.displayName, status: row.status, href: `/admin/project-updates/${row.id}`,
      activityAt: row.updatedAt, updatedAt: row.updatedAt,
    })),
    ...recentCallRows.map((row) => toInboxItem({
      id: row.id, kind: "Call / setup", title: row.title,
      authorName: row.author.displayName, status: row.status, href: `/admin/calls/${row.id}`,
      activityAt: row.updatedAt, updatedAt: row.updatedAt,
    })),
  ];

  queues.push(toInboxQueue({
    key: "recent-activity",
    label: actor.role === "OWNER" ? "Recent workspace activity" : "Your recent activity",
    description: actor.role === "OWNER"
      ? "The latest changes across the editorial workspace."
      : "Only content authored by your account is included. Non-OWNER Call activity remains Public-only.",
    totalCount: recentArticleCount + recentProjectCount + recentUpdateCount + recentCallCount,
    orderingNote: "Most recently updated first · showing up to eight",
    items: recentItems,
    oldestFirst: false,
  }));

  return {
    scope: actor.role === "OWNER" ? "workspace" as const : "personal" as const,
    sections,
    queues,
    totals,
  };
}
