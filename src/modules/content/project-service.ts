import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import { contentTranslationCreateSchema } from "./contracts";
import {
  adminProjectListQuerySchema,
  adminProjectUpdateListQuerySchema,
  projectDraftCreateSchema,
  projectDraftUpdateSchema,
  projectOpportunitySchema,
  projectReviewReasonSchema,
  projectRevisionRestoreSchema,
  projectRevisionSnapshotSchema,
  projectUpdateDraftCreateSchema,
  projectUpdateDraftUpdateSchema,
  projectUpdateRevisionRestoreSchema,
  projectUpdateRevisionSnapshotSchema,
} from "./project-contracts";

type AdminActor = {
  id: string;
  role: "OWNER" | "EDITOR" | "ANALYST";
};

export class ProjectWorkflowError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "ProjectWorkflowError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function notFound(): never {
  throw new ProjectWorkflowError(404, "PROJECT_NOT_FOUND", "Project content was not found.");
}

function conflict(message: string): never {
  throw new ProjectWorkflowError(409, "PROJECT_WORKFLOW_CONFLICT", message);
}

function invalidReference(message: string): never {
  throw new ProjectWorkflowError(422, "INVALID_PROJECT_REFERENCE", message);
}

function assertAuthorAccess(actor: AdminActor, authorId: string): void {
  if (actor.role !== "OWNER" && actor.id !== authorId) notFound();
}

function snapshotJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

const projectAdminInclude = {
  author: { select: { id: true, displayName: true, email: true } },
  reviewer: { select: { id: true, displayName: true, email: true } },
  publisher: { select: { id: true, displayName: true, email: true } },
  project: {
    select: {
      id: true,
      status: true,
      createdById: true,
      opportunityType: true,
      symbol: true,
      chainId: true,
      contractAddress: true,
      dexUrl: true,
      websiteUrl: true,
      twitterUrl: true,
      telegramUrl: true,
    },
  },
  sources: {
    select: {
      sourceReference: {
        select: { id: true, title: true, publisher: true, canonicalUrl: true },
      },
    },
  },
  revisions: {
    orderBy: { revisionNumber: "desc" as const },
    take: 20,
    select: { revisionNumber: true, editorId: true, createdAt: true },
  },
} satisfies Prisma.ProjectTranslationInclude;

const projectUpdateAdminInclude = {
  author: { select: { id: true, displayName: true, email: true } },
  reviewer: { select: { id: true, displayName: true, email: true } },
  publisher: { select: { id: true, displayName: true, email: true } },
  sources: {
    select: {
      sourceReference: {
        select: { id: true, title: true, publisher: true, canonicalUrl: true, publishedAt: true },
      },
    },
  },
  projectUpdate: {
    select: {
      id: true,
      projectId: true,
      project: {
        select: {
          translations: {
            select: { id: true, locale: true, name: true, slug: true, status: true },
          },
        },
      },
    },
  },
  revisions: {
    orderBy: { revisionNumber: "desc" as const },
    take: 20,
    select: { revisionNumber: true, editorId: true, createdAt: true },
  },
} satisfies Prisma.ProjectUpdateTranslationInclude;

async function assertSources(
  tx: Prisma.TransactionClient,
  sourceReferenceIds: string[],
): Promise<void> {
  if (sourceReferenceIds.length === 0) return;
  const count = await tx.sourceReference.count({
    where: { id: { in: sourceReferenceIds } },
  });
  if (count !== sourceReferenceIds.length) {
    invalidReference("One or more selected source references do not exist.");
  }
}

async function assertProjectParentAccess(
  tx: Prisma.TransactionClient,
  projectTranslationId: string,
  actor: AdminActor,
) {
  const parent = await tx.projectTranslation.findUnique({
    where: { id: projectTranslationId },
    select: {
      id: true,
      projectId: true,
      locale: true,
      authorId: true,
      status: true,
      project: {
        select: {
          status: true,
          opportunityType: true,
          symbol: true,
          chainId: true,
          contractAddress: true,
        },
      },
    },
  });
  if (!parent || parent.status === "ARCHIVED" || parent.project.status === "ARCHIVED") notFound();
  assertAuthorAccess(actor, parent.authorId);
  return parent;
}

async function writeProjectRevision(
  tx: Prisma.TransactionClient,
  translationId: string,
  editorId: string,
  snapshot: Prisma.InputJsonValue,
): Promise<number> {
  const latest = await tx.projectTranslationRevision.findFirst({
    where: { translationId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const revisionNumber = (latest?.revisionNumber ?? 0) + 1;
  await tx.projectTranslationRevision.create({
    data: {
      translation: { connect: { id: translationId } },
      editor: { connect: { id: editorId } },
      revisionNumber,
      schemaVersion: 2,
      snapshot,
    },
  });
  return revisionNumber;
}

async function writeProjectUpdateRevision(
  tx: Prisma.TransactionClient,
  translationId: string,
  editorId: string,
  snapshot: Prisma.InputJsonValue,
): Promise<number> {
  const latest = await tx.projectUpdateTranslationRevision.findFirst({
    where: { translationId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const revisionNumber = (latest?.revisionNumber ?? 0) + 1;
  await tx.projectUpdateTranslationRevision.create({
    data: {
      translation: { connect: { id: translationId } },
      editor: { connect: { id: editorId } },
      revisionNumber,
      schemaVersion: 2,
      snapshot,
    },
  });
  return revisionNumber;
}

async function auditProjectAction(
  tx: Prisma.TransactionClient,
  actorId: string,
  action: string,
  targetType: "ProjectTranslation" | "ProjectUpdateTranslation",
  targetId: string,
  metadata: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  await tx.auditEvent.create({
    data: {
      actorType: "ADMIN",
      actorAdminId: actorId,
      action,
      targetType,
      targetId,
      metadata: snapshotJson(metadata),
    },
  });
}

type LatestReviewFeedback = {
  reason: string;
  requestedBy: string;
  requestedAt: string;
};

function readAuditReason(metadata: Prisma.JsonValue | null): string | null {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return null;
  const reason = metadata["reason"];
  return typeof reason === "string" ? reason : null;
}

async function getLatestReviewFeedback(
  prisma: Awaited<ReturnType<typeof prepareDatabase>>,
  targetType: "ProjectTranslation" | "ProjectUpdateTranslation",
  targetId: string,
  action: "PROJECT_CHANGES_REQUESTED" | "PROJECT_UPDATE_CHANGES_REQUESTED",
): Promise<LatestReviewFeedback | null> {
  const event = await prisma.auditEvent.findFirst({
    where: { targetType, targetId, action },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    select: { metadata: true, actorAdminId: true, occurredAt: true },
  });
  const reason = readAuditReason(event?.metadata ?? null);
  if (!event || !reason) return null;

  const actor = event.actorAdminId
    ? await prisma.adminUser.findUnique({
        where: { id: event.actorAdminId },
        select: { displayName: true },
      })
    : null;

  return {
    reason,
    requestedBy: actor?.displayName ?? "Former admin",
    requestedAt: event.occurredAt.toISOString(),
  };
}

function projectSnapshot(value: {
  locale: string;
  slug: string;
  name: string;
  summary: string;
  thesis: string;
  risks: unknown;
  catalysts: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceReferenceIds: string[];
  opportunity: {
    opportunityType: string;
    symbol: string | null;
    chainId: string | null;
    contractAddress: string | null;
    dexUrl: string | null;
    websiteUrl: string | null;
    twitterUrl: string | null;
    telegramUrl: string | null;
  };
}): Prisma.InputJsonValue {
  return snapshotJson({
    schemaVersion: 2,
    ...value,
    opportunity: { ...value.opportunity },
    sourceReferenceIds: [...value.sourceReferenceIds].sort(),
  });
}

function projectUpdateSnapshot(value: {
  locale: string;
  title: string;
  body: unknown;
  sourceReferenceIds: string[];
}): Prisma.InputJsonValue {
  return snapshotJson({
    schemaVersion: 2,
    ...value,
    sourceReferenceIds: [...value.sourceReferenceIds].sort(),
  });
}

function toProjectDto(
  row: Prisma.ProjectTranslationGetPayload<{ include: typeof projectAdminInclude }>,
) {
  return {
    id: row.id,
    projectId: row.projectId,
    locale: row.locale,
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    thesis: row.thesis,
    risks: row.risks,
    catalysts: row.catalysts,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    status: row.status,
    projectStatus: row.project.status,
    opportunity: {
      opportunityType: row.project.opportunityType,
      symbol: row.project.symbol,
      chainId: row.project.chainId,
      contractAddress: row.project.contractAddress,
      dexUrl: row.project.dexUrl,
      websiteUrl: row.project.websiteUrl,
      twitterUrl: row.project.twitterUrl,
      telegramUrl: row.project.telegramUrl,
    },
    author: row.author,
    reviewer: row.reviewer,
    publisher: row.publisher,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    sources: row.sources.map(({ sourceReference }) => sourceReference),
    revisions: row.revisions.map((revision) => ({
      revisionNumber: revision.revisionNumber,
      editorId: revision.editorId,
      createdAt: revision.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toProjectUpdateDto(
  row: Prisma.ProjectUpdateTranslationGetPayload<{ include: typeof projectUpdateAdminInclude }>,
) {
  const parent = row.projectUpdate.project.translations.find(
    (translation) => translation.locale === row.locale,
  ) ?? null;
  return {
    id: row.id,
    projectUpdateId: row.projectUpdateId,
    projectId: row.projectUpdate.projectId,
    project: parent ? { id: parent.id, name: parent.name, slug: parent.slug, status: parent.status } : null,
    locale: row.locale,
    title: row.title,
    body: row.body,
    status: row.status,
    sources: row.sources.map(({ sourceReference }) => sourceReference),
    sourceReferenceIds: row.sources.map(({ sourceReference }) => sourceReference.id),
    author: row.author,
    reviewer: row.reviewer,
    publisher: row.publisher,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    revisions: row.revisions.map((revision) => ({
      revisionNumber: revision.revisionNumber,
      editorId: revision.editorId,
      createdAt: revision.createdAt.toISOString(),
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminProjects(input: unknown = {}) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  const query = adminProjectListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const where: Prisma.ProjectTranslationWhereInput = {
    ...(query.locale ? { locale: query.locale } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(actor.role === "OWNER" && query.authorId ? { authorId: query.authorId } : {}),
    ...(query.q ? {
      OR: [
        { name: { contains: query.q } },
        { slug: { contains: query.q } },
        { summary: { contains: query.q } },
      ],
    } : {}),
    ...(actor.role === "OWNER" ? {} : { authorId: actor.id }),
  };
  const orderBy: Prisma.ProjectTranslationOrderByWithRelationInput[] = query.sort === "updated-asc"
    ? [{ updatedAt: "asc" }, { id: "asc" }]
    : query.sort === "title-asc"
      ? [{ name: "asc" }, { id: "asc" }]
      : query.sort === "title-desc"
        ? [{ name: "desc" }, { id: "desc" }]
        : [{ updatedAt: "desc" }, { id: "desc" }];
  const rows = await prisma.projectTranslation.findMany({
    where,
    select: {
      id: true,
      projectId: true,
      locale: true,
      slug: true,
      name: true,
      summary: true,
      status: true,
      updatedAt: true,
      publishedAt: true,
      author: { select: { id: true, displayName: true } },
      project: {
        select: {
          status: true,
          opportunityType: true,
          symbol: true,
          chainId: true,
          contractAddress: true,
        },
      },
      _count: { select: { sources: true, revisions: true } },
    },
    orderBy,
    skip: (query.page - 1) * query.pageSize,
    take: query.pageSize + 1,
  });
  const hasMore = rows.length > query.pageSize;
  return {
    items: rows.slice(0, query.pageSize).map((row) => ({
      id: row.id,
      projectId: row.projectId,
      locale: row.locale,
      slug: row.slug,
      name: row.name,
      summary: row.summary,
      status: row.status,
      projectStatus: row.project.status,
      opportunityType: row.project.opportunityType,
      symbol: row.project.symbol,
      chainId: row.project.chainId,
      contractAddress: row.project.contractAddress,
      author: row.author,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      sourceCount: row._count.sources,
      revisionCount: row._count.revisions,
      updatedAt: row.updatedAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
  };
}

export async function getAdminProject(translationId: string) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  const prisma = await prepareDatabase();
  const row = await prisma.projectTranslation.findUnique({
    where: { id: translationId },
    include: projectAdminInclude,
  });
  if (!row) notFound();
  assertAuthorAccess(actor, row.authorId);
  const latestReviewFeedback = await getLatestReviewFeedback(
    prisma,
    "ProjectTranslation",
    translationId,
    "PROJECT_CHANGES_REQUESTED",
  );
  const translations = await prisma.projectTranslation.findMany({
    where: {
      projectId: row.projectId,
      ...(actor.role === "OWNER" ? {} : { OR: [{ status: "PUBLISHED" }, { authorId: actor.id }] }),
    },
    select: { id: true, locale: true, slug: true, name: true, status: true },
    orderBy: { locale: "asc" },
  });
  return { ...toProjectDto(row), latestReviewFeedback, translations };
}

export async function getAdminProjectRevision(translationId: string, revisionNumber: number) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  const prisma = await prepareDatabase();
  return prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      select: { locale: true },
    });
    if (!current) notFound();
    await assertProjectParentAccess(tx, translationId, actor);

    const revision = await tx.projectTranslationRevision.findUnique({
      where: { translationId_revisionNumber: { translationId, revisionNumber } },
      select: {
        revisionNumber: true,
        editorId: true,
        createdAt: true,
        schemaVersion: true,
        snapshot: true,
      },
    });
    if (!revision) notFound();
    if (revision.schemaVersion !== 2) {
      conflict("This Opportunity revision uses an unsupported snapshot format.");
    }
    const snapshot = projectRevisionSnapshotSchema.safeParse(revision.snapshot);
    if (!snapshot.success) {
      conflict("This Opportunity revision is invalid and cannot be compared or restored.");
    }
    if (snapshot.data.locale !== current.locale) {
      conflict("An Opportunity revision cannot change its translation locale.");
    }

    return {
      revisionNumber: revision.revisionNumber,
      editorId: revision.editorId,
      createdAt: revision.createdAt.toISOString(),
      snapshot: snapshot.data,
    };
  });
}

export async function restoreProjectRevision(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "update");
  const parsed = projectRevisionRestoreSchema.parse(input);
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      include: {
        sources: { select: { sourceReferenceId: true } },
        project: {
          select: {
            opportunityType: true,
            symbol: true,
            chainId: true,
            contractAddress: true,
            dexUrl: true,
            websiteUrl: true,
            twitterUrl: true,
            telegramUrl: true,
          },
        },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") {
      conflict("Only draft Opportunities can restore an earlier revision. Published or in-review content must use the editorial workflow.");
    }
    await assertProjectParentAccess(tx, translationId, actor);

    const revision = await tx.projectTranslationRevision.findUnique({
      where: {
        translationId_revisionNumber: {
          translationId,
          revisionNumber: parsed.revisionNumber,
        },
      },
      select: { schemaVersion: true, snapshot: true },
    });
    if (!revision) notFound();
    if (revision.schemaVersion !== 2) {
      conflict("This Opportunity revision uses an unsupported snapshot format.");
    }

    const snapshot = projectRevisionSnapshotSchema.safeParse(revision.snapshot);
    if (!snapshot.success) {
      conflict("This Opportunity revision is invalid and cannot be restored.");
    }
    if (snapshot.data.locale !== current.locale) {
      conflict("An Opportunity revision cannot change its translation locale.");
    }

    await assertSources(tx, snapshot.data.sourceReferenceIds);

    const opportunityChanged = Object.keys(snapshot.data.opportunity).some(
      (key) => snapshot.data.opportunity[key as keyof typeof snapshot.data.opportunity] !== current.project[key as keyof typeof current.project],
    );
    if (opportunityChanged) {
      const publishedTranslations = await tx.projectTranslation.count({
        where: { projectId: current.projectId, status: "PUBLISHED" },
      });
      if (publishedTranslations > 0) {
        conflict("Opportunity identity is locked after publication. Use a reviewed correction workflow before changing public token details.");
      }
      await tx.project.update({
        where: { id: current.projectId },
        data: snapshot.data.opportunity,
      });
    }

    await tx.projectTranslation.update({
      where: { id: translationId },
      data: {
        slug: snapshot.data.slug,
        name: snapshot.data.name,
        summary: snapshot.data.summary,
        thesis: snapshot.data.thesis,
        risks: snapshot.data.risks as Prisma.InputJsonValue,
        catalysts: snapshot.data.catalysts === null
          ? Prisma.JsonNull
          : snapshot.data.catalysts as Prisma.InputJsonValue,
        seoTitle: snapshot.data.seoTitle,
        seoDescription: snapshot.data.seoDescription,
      },
    });

    await tx.projectTranslationSource.deleteMany({ where: { translationId } });
    if (snapshot.data.sourceReferenceIds.length > 0) {
      await tx.projectTranslationSource.createMany({
        data: snapshot.data.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId,
          sourceReferenceId,
        })),
      });
    }

    const newRevisionNumber = await writeProjectRevision(
      tx,
      translationId,
      actor.id,
      projectSnapshot(snapshot.data),
    );
    await auditProjectAction(
      tx,
      actor.id,
      "PROJECT_DRAFT_RESTORED",
      "ProjectTranslation",
      translationId,
      {
        revisionNumber: newRevisionNumber,
        restoredFromRevision: parsed.revisionNumber,
      },
    );
  });

  return getAdminProject(translationId);
}

export async function createProjectTranslationDraft(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "create");
  const parsed = contentTranslationCreateSchema.parse(input);
  const prisma = await prepareDatabase();

  const newTranslationId = await prisma.$transaction(async (tx) => {
    const source = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      include: {
        sources: { select: { sourceReferenceId: true } },
        project: {
          select: {
            status: true,
            opportunityType: true,
            symbol: true,
            chainId: true,
            contractAddress: true,
            dexUrl: true,
            websiteUrl: true,
            twitterUrl: true,
            telegramUrl: true,
          },
        },
      },
    });
    if (!source) notFound();
    assertAuthorAccess(actor, source.authorId);
    await assertProjectParentAccess(tx, translationId, actor);
    if (source.status !== "PUBLISHED") {
      conflict("Only a published Opportunity translation can be used as the source for another language.");
    }
    if (source.locale === parsed.locale) {
      conflict("Choose a different language from the source Opportunity.");
    }

    const existing = await tx.projectTranslation.findFirst({
      where: { projectId: source.projectId, locale: parsed.locale },
      select: { id: true },
    });
    if (existing) conflict("A translation for this Opportunity language already exists.");

    const sourceReferenceIds = source.sources.map((item) => item.sourceReferenceId);
    await assertSources(tx, sourceReferenceIds);
    const slug = `${source.slug.slice(0, 170).replace(/-+$/u, "")}-${parsed.locale}`;

    const translation = await tx.projectTranslation.create({
      data: {
        project: { connect: { id: source.projectId } },
        locale: parsed.locale,
        slug,
        name: source.name,
        summary: source.summary,
        thesis: source.thesis,
        risks: source.risks as Prisma.InputJsonValue,
        catalysts: source.catalysts === null
          ? Prisma.JsonNull
          : source.catalysts as Prisma.InputJsonValue,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        status: "DRAFT",
        author: { connect: { id: actor.id } },
      },
      select: { id: true },
    });

    if (sourceReferenceIds.length > 0) {
      await tx.projectTranslationSource.createMany({
        data: sourceReferenceIds.map((sourceReferenceId) => ({
          translationId: translation.id,
          sourceReferenceId,
        })),
      });
    }

    const revisionNumber = await writeProjectRevision(
      tx,
      translation.id,
      actor.id,
      projectSnapshot({
        locale: parsed.locale,
        slug,
        name: source.name,
        summary: source.summary,
        thesis: source.thesis,
        risks: source.risks,
        catalysts: source.catalysts,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        sourceReferenceIds,
        opportunity: {
          opportunityType: source.project.opportunityType,
          symbol: source.project.symbol,
          chainId: source.project.chainId,
          contractAddress: source.project.contractAddress,
          dexUrl: source.project.dexUrl,
          websiteUrl: source.project.websiteUrl,
          twitterUrl: source.project.twitterUrl,
          telegramUrl: source.project.telegramUrl,
        },
      }),
    );
    await auditProjectAction(
      tx,
      actor.id,
      "PROJECT_TRANSLATION_DRAFT_CREATED",
      "ProjectTranslation",
      translation.id,
      {
        projectId: source.projectId,
        sourceTranslationId: source.id,
        sourceLocale: source.locale,
        targetLocale: parsed.locale,
        revisionNumber,
      },
    );
    return translation.id;
  });

  return getAdminProject(newTranslationId);
}

export async function createProjectDraft(input: unknown) {
  const actor = await requireAdminPermission("projects", "create");
  const parsed = projectDraftCreateSchema.parse(input);
  const prisma = await prepareDatabase();
  const translationId = await prisma.$transaction(async (tx) => {
    await assertSources(tx, parsed.sourceReferenceIds);
    const project = await tx.project.create({
      data: {
        status: "RESEARCHING",
        ...parsed.opportunity,
        createdBy: { connect: { id: actor.id } },
      },
      select: { id: true },
    });
    const translation = await tx.projectTranslation.create({
      data: {
        project: { connect: { id: project.id } },
        locale: parsed.locale,
        slug: parsed.slug,
        name: parsed.name,
        summary: parsed.summary,
        thesis: parsed.thesis,
        risks: parsed.risks as Prisma.InputJsonValue,
        catalysts: parsed.catalysts === null ? Prisma.JsonNull : parsed.catalysts as Prisma.InputJsonValue,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
        status: "DRAFT",
        author: { connect: { id: actor.id } },
      },
      select: { id: true, projectId: true },
    });
    if (parsed.sourceReferenceIds.length > 0) {
      await tx.projectTranslationSource.createMany({
        data: parsed.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId: translation.id,
          sourceReferenceId,
        })),
      });
    }
    const revisionNumber = await writeProjectRevision(
      tx,
      translation.id,
      actor.id,
      projectSnapshot({
        locale: parsed.locale,
        slug: parsed.slug,
        name: parsed.name,
        summary: parsed.summary,
        thesis: parsed.thesis,
        risks: parsed.risks,
        catalysts: parsed.catalysts ?? null,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
        sourceReferenceIds: parsed.sourceReferenceIds,
        opportunity: parsed.opportunity,
      }),
    );
    await auditProjectAction(tx, actor.id, "PROJECT_DRAFT_CREATED", "ProjectTranslation", translation.id, {
      projectId: translation.projectId,
      locale: parsed.locale,
      revisionNumber,
    });
    return translation.id;
  });
  return getAdminProject(translationId);
}

export async function updateProjectDraft(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "update");
  const parsed = projectDraftUpdateSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      include: {
        sources: { select: { sourceReferenceId: true } },
        project: {
          select: {
            opportunityType: true,
            symbol: true,
            chainId: true,
            contractAddress: true,
            dexUrl: true,
            websiteUrl: true,
            twitterUrl: true,
            telegramUrl: true,
          },
        },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") conflict("Only draft projects can be edited. Request changes before editing an in-review project.");
    const sourceReferenceIds = parsed.sourceReferenceIds ?? current.sources.map((source) => source.sourceReferenceId);
    await assertSources(tx, sourceReferenceIds);
    const opportunity = projectOpportunitySchema.parse({
      ...current.project,
      ...(parsed.opportunity ?? {}),
    });
    const opportunityChanged = Object.keys(opportunity).some(
      (key) => opportunity[key as keyof typeof opportunity] !== current.project[key as keyof typeof current.project],
    );
    if (opportunityChanged) {
      const publishedTranslations = await tx.projectTranslation.count({
        where: { projectId: current.projectId, status: "PUBLISHED" },
      });
      if (publishedTranslations > 0) {
        conflict("Opportunity identity is locked after publication. Use a reviewed correction workflow before changing public token details.");
      }
      await tx.project.update({
        where: { id: current.projectId },
        data: opportunity,
      });
    }
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: {
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.summary !== undefined ? { summary: parsed.summary } : {}),
        ...(parsed.thesis !== undefined ? { thesis: parsed.thesis } : {}),
        ...(parsed.risks !== undefined ? { risks: parsed.risks as Prisma.InputJsonValue } : {}),
        ...(parsed.catalysts !== undefined
          ? { catalysts: parsed.catalysts === null ? Prisma.JsonNull : parsed.catalysts as Prisma.InputJsonValue }
          : {}),
        ...(parsed.seoTitle !== undefined ? { seoTitle: parsed.seoTitle } : {}),
        ...(parsed.seoDescription !== undefined ? { seoDescription: parsed.seoDescription } : {}),
      },
    });
    if (parsed.sourceReferenceIds !== undefined) {
      await tx.projectTranslationSource.deleteMany({ where: { translationId } });
      if (sourceReferenceIds.length > 0) {
        await tx.projectTranslationSource.createMany({
          data: sourceReferenceIds.map((sourceReferenceId) => ({ translationId, sourceReferenceId })),
        });
      }
    }
    const updated = await tx.projectTranslation.findUniqueOrThrow({
      where: { id: translationId },
      select: {
        locale: true, slug: true, name: true, summary: true, thesis: true,
        risks: true, catalysts: true, seoTitle: true, seoDescription: true,
        project: {
          select: {
            opportunityType: true,
            symbol: true,
            chainId: true,
            contractAddress: true,
            dexUrl: true,
            websiteUrl: true,
            twitterUrl: true,
            telegramUrl: true,
          },
        },
      },
    });
    const revisionNumber = await writeProjectRevision(
      tx,
      translationId,
      actor.id,
      projectSnapshot({
        ...updated,
        risks: updated.risks,
        catalysts: updated.catalysts,
        sourceReferenceIds,
        opportunity: updated.project,
      }),
    );
    await auditProjectAction(tx, actor.id, "PROJECT_DRAFT_UPDATED", "ProjectTranslation", translationId, {
      revisionNumber,
      changedFields: Object.keys(parsed).sort().join(","),
    });
  });
  return getAdminProject(translationId);
}

export async function submitProjectForReview(translationId: string) {
  const actor = await requireAdminPermission("projects", "submitForReview");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") conflict("Only draft projects can be submitted for review.");
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: { status: "IN_REVIEW", submittedAt: new Date() },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_SUBMITTED_FOR_REVIEW", "ProjectTranslation", translationId);
  });
  return getAdminProject(translationId);
}

export async function requestProjectChanges(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "requestChanges");
  const parsed = projectReviewReasonSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      select: { status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only projects in review can be returned for changes.");
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: {
        status: "DRAFT", submittedAt: null, reviewerId: null, approvedAt: null,
        publisherId: null, publishedAt: null, archivedAt: null,
      },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_CHANGES_REQUESTED", "ProjectTranslation", translationId, {
      reason: parsed.reason,
    });
  });
  return getAdminProject(translationId);
}

export async function approveProject(translationId: string) {
  const actor = await requireAdminPermission("projects", "approve");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only projects in review can be approved.");
    if (current.authorId === actor.id) conflict("Authors cannot approve their own projects. A different OWNER must review this draft.");
    const now = new Date();
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: { status: "APPROVED", reviewer: { connect: { id: actor.id } }, approvedAt: now },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_APPROVED", "ProjectTranslation", translationId);
  });
  return getAdminProject(translationId);
}

export async function publishProject(translationId: string) {
  const actor = await requireAdminPermission("projects", "publish");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, reviewerId: true, approvedAt: true, status: true, projectId: true },
    });
    if (!current) notFound();
    if (current.status !== "APPROVED" || !current.approvedAt || !current.reviewerId) {
      conflict("Only independently approved projects can be published.");
    }
    if (current.reviewerId === current.authorId) conflict("A project cannot be published without an independent reviewer.");
    const now = new Date();
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: { status: "PUBLISHED", publisher: { connect: { id: actor.id } }, publishedAt: now, archivedAt: null },
    });
    await tx.project.update({
      where: { id: current.projectId },
      data: { status: "COVERED" },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_PUBLISHED", "ProjectTranslation", translationId);
  });
  return getAdminProject(translationId);
}

export async function archiveProject(translationId: string) {
  const actor = await requireAdminPermission("projects", "archive");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectTranslation.findUnique({ where: { id: translationId }, select: { status: true } });
    if (!current) notFound();
    if (current.status !== "PUBLISHED") conflict("Only published projects can be archived.");
    await tx.projectTranslation.update({
      where: { id: translationId },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_ARCHIVED", "ProjectTranslation", translationId);
  });
  return getAdminProject(translationId);
}

export async function listAdminProjectUpdateOpportunities() {
  const actor = await requireAdminPermission("projects", "readPrivate");
  const prisma = await prepareDatabase();
  const visibleParentTranslation = actor.role === "OWNER"
    ? {}
    : {
        OR: [
          { status: "PUBLISHED" as const, publishedAt: { not: null } },
          { authorId: actor.id },
        ],
      };

  const projects = await prisma.project.findMany({
    where: {
      updates: {
        some: {
          translations: {
            some: actor.role === "OWNER" ? {} : { authorId: actor.id },
          },
        },
      },
    },
    select: {
      id: true,
      translations: {
        where: visibleParentTranslation,
        orderBy: [{ locale: "asc" }, { updatedAt: "desc" }],
        select: { locale: true, name: true },
      },
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: 200,
  });

  return projects.map((project) => {
    const preferredTranslation = project.translations.find((translation) => translation.locale === "en")
      ?? project.translations[0]
      ?? null;
    return {
      value: project.id,
      label: preferredTranslation?.name ?? "Opportunity",
    };
  });
}

export async function listAdminProjectUpdates(input: unknown = {}) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  const query = adminProjectUpdateListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const visibleParentTranslation = actor.role === "OWNER"
    ? {}
    : {
        OR: [
          { status: "PUBLISHED" as const, publishedAt: { not: null } },
          { authorId: actor.id },
        ],
      };
  const orderBy: Prisma.ProjectUpdateTranslationOrderByWithRelationInput[] = query.sort === "updated-asc"
    ? [{ updatedAt: "asc" }, { id: "asc" }]
    : query.sort === "title-asc"
      ? [{ title: "asc" }, { id: "asc" }]
      : query.sort === "title-desc"
        ? [{ title: "desc" }, { id: "desc" }]
        : [{ updatedAt: "desc" }, { id: "desc" }];
  const rows = await prisma.projectUpdateTranslation.findMany({
    where: {
      ...(query.locale ? { locale: query.locale } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(actor.role === "OWNER" && query.authorId ? { authorId: query.authorId } : {}),
      ...(query.q ? { title: { contains: query.q } } : {}),
      ...(query.projectId ? { projectUpdate: { projectId: query.projectId } } : {}),
      ...(actor.role === "OWNER" ? {} : { authorId: actor.id }),
    },
    select: {
      id: true, projectUpdateId: true, locale: true, title: true, status: true,
      updatedAt: true, publishedAt: true,
      author: { select: { id: true, displayName: true } },
      projectUpdate: {
        select: {
          projectId: true,
          project: {
            select: {
              translations: {
                where: visibleParentTranslation,
                select: { locale: true, name: true, slug: true },
              },
            },
          },
        },
      },
      _count: { select: { revisions: true, sources: true } },
    },
    orderBy,
    skip: (query.page - 1) * query.pageSize,
    take: query.pageSize + 1,
  });
  const hasMore = rows.length > query.pageSize;
  return {
    items: rows.slice(0, query.pageSize).map((row) => ({
      id: row.id,
      projectUpdateId: row.projectUpdateId,
      projectId: row.projectUpdate.projectId,
      project: row.projectUpdate.project.translations.find((translation) => translation.locale === row.locale) ?? null,
      locale: row.locale,
      title: row.title,
      status: row.status,
      author: row.author,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      revisionCount: row._count.revisions,
      updatedAt: row.updatedAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
  };
}

export async function getAdminProjectUpdate(translationId: string) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  const prisma = await prepareDatabase();
  const row = await prisma.projectUpdateTranslation.findUnique({
    where: { id: translationId },
    include: projectUpdateAdminInclude,
  });
  if (!row) notFound();
  assertAuthorAccess(actor, row.authorId);
  const latestReviewFeedback = await getLatestReviewFeedback(
    prisma,
    "ProjectUpdateTranslation",
    translationId,
    "PROJECT_UPDATE_CHANGES_REQUESTED",
  );
  return { ...toProjectUpdateDto(row), latestReviewFeedback };
}

export async function getAdminProjectUpdateRevision(translationId: string, revisionNumber: number) {
  const actor = await requireAdminPermission("projects", "readPrivate");
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  const prisma = await prepareDatabase();
  return prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      select: {
        authorId: true,
        locale: true,
        projectUpdate: { select: { projectId: true } },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);

    const parentTranslation = await tx.projectTranslation.findFirst({
      where: { projectId: current.projectUpdate.projectId, locale: current.locale },
      select: { id: true },
    });
    if (!parentTranslation) notFound();
    await assertProjectParentAccess(tx, parentTranslation.id, actor);

    const revision = await tx.projectUpdateTranslationRevision.findUnique({
      where: { translationId_revisionNumber: { translationId, revisionNumber } },
      select: {
        revisionNumber: true,
        editorId: true,
        createdAt: true,
        schemaVersion: true,
        snapshot: true,
      },
    });
    if (!revision) notFound();
    if (revision.schemaVersion !== 2) {
      conflict("This Opportunity Update revision uses an unsupported snapshot format.");
    }
    const snapshot = projectUpdateRevisionSnapshotSchema.safeParse(revision.snapshot);
    if (!snapshot.success) {
      conflict("This Opportunity Update revision is invalid and cannot be compared or restored.");
    }

    return {
      revisionNumber: revision.revisionNumber,
      editorId: revision.editorId,
      createdAt: revision.createdAt.toISOString(),
      snapshot: snapshot.data,
    };
  });
}

export async function restoreProjectUpdateRevision(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "update");
  const parsed = projectUpdateRevisionRestoreSchema.parse(input);
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      include: {
        projectUpdate: { select: { projectId: true } },
        sources: { select: { sourceReferenceId: true } },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") {
      conflict("Only draft Opportunity Updates can restore an earlier revision. Published or in-review updates must use the editorial workflow.");
    }

    const parentTranslation = await tx.projectTranslation.findFirst({
      where: { projectId: current.projectUpdate.projectId, locale: current.locale },
      select: { id: true },
    });
    if (!parentTranslation) notFound();
    await assertProjectParentAccess(tx, parentTranslation.id, actor);

    const revision = await tx.projectUpdateTranslationRevision.findUnique({
      where: { translationId_revisionNumber: { translationId, revisionNumber: parsed.revisionNumber } },
      select: { schemaVersion: true, snapshot: true },
    });
    if (!revision) notFound();
    if (revision.schemaVersion !== 2) {
      conflict("This Opportunity Update revision uses an unsupported snapshot format.");
    }

    const snapshot = projectUpdateRevisionSnapshotSchema.safeParse(revision.snapshot);
    if (!snapshot.success) {
      conflict("This Opportunity Update revision is invalid and cannot be restored.");
    }
    if (snapshot.data.locale !== current.locale) {
      conflict("An Opportunity Update revision cannot change its translation locale.");
    }

    await assertSources(tx, snapshot.data.sourceReferenceIds);

    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: {
        title: snapshot.data.title,
        body: snapshot.data.body as Prisma.InputJsonValue,
      },
    });

    await tx.projectUpdateTranslationSource.deleteMany({ where: { translationId } });
    if (snapshot.data.sourceReferenceIds.length > 0) {
      await tx.projectUpdateTranslationSource.createMany({
        data: snapshot.data.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId,
          sourceReferenceId,
        })),
      });
    }

    const newRevisionNumber = await writeProjectUpdateRevision(
      tx,
      translationId,
      actor.id,
      projectUpdateSnapshot(snapshot.data),
    );
    await auditProjectAction(
      tx,
      actor.id,
      "PROJECT_UPDATE_DRAFT_RESTORED",
      "ProjectUpdateTranslation",
      translationId,
      {
        revisionNumber: newRevisionNumber,
        restoredFromRevision: parsed.revisionNumber,
      },
    );
  });

  return getAdminProjectUpdate(translationId);
}

export async function createProjectUpdateDraft(input: unknown) {
  const actor = await requireAdminPermission("projects", "create");
  const parsed = projectUpdateDraftCreateSchema.parse(input);
  const prisma = await prepareDatabase();
  const translationId = await prisma.$transaction(async (tx) => {
    const parent = await assertProjectParentAccess(tx, parsed.projectTranslationId, actor);
    await assertSources(tx, parsed.sourceReferenceIds);
    const update = await tx.projectUpdate.create({
      data: {
        project: { connect: { id: parent.projectId } },
        author: { connect: { id: actor.id } },
      },
      select: { id: true },
    });
    const translation = await tx.projectUpdateTranslation.create({
      data: {
        projectUpdate: { connect: { id: update.id } },
        locale: parent.locale,
        title: parsed.title,
        body: parsed.body as Prisma.InputJsonValue,
        status: "DRAFT",
        author: { connect: { id: actor.id } },
      },
      select: { id: true },
    });
    if (parsed.sourceReferenceIds.length > 0) {
      await tx.projectUpdateTranslationSource.createMany({
        data: parsed.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId: translation.id,
          sourceReferenceId,
        })),
      });
    }
    const revisionNumber = await writeProjectUpdateRevision(
      tx,
      translation.id,
      actor.id,
      projectUpdateSnapshot({
        locale: parent.locale,
        title: parsed.title,
        body: parsed.body,
        sourceReferenceIds: parsed.sourceReferenceIds,
      }),
    );
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_DRAFT_CREATED", "ProjectUpdateTranslation", translation.id, {
      projectId: parent.projectId,
      projectTranslationId: parent.id,
      revisionNumber,
    });
    return translation.id;
  });
  return getAdminProjectUpdate(translationId);
}

export async function updateProjectUpdateDraft(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "update");
  const parsed = projectUpdateDraftUpdateSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      include: {
        projectUpdate: { select: { projectId: true } },
        sources: { select: { sourceReferenceId: true } },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") conflict("Only draft project updates can be edited.");
    const parentTranslation = await tx.projectTranslation.findFirst({
      where: { projectId: current.projectUpdate.projectId, locale: current.locale },
      select: { id: true },
    });
    if (!parentTranslation) notFound();
    await assertProjectParentAccess(tx, parentTranslation.id, actor);
    const sourceReferenceIds = parsed.sourceReferenceIds ?? current.sources.map((source) => source.sourceReferenceId);
    await assertSources(tx, sourceReferenceIds);
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: {
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.body !== undefined ? { body: parsed.body as Prisma.InputJsonValue } : {}),
      },
    });
    if (parsed.sourceReferenceIds !== undefined) {
      await tx.projectUpdateTranslationSource.deleteMany({ where: { translationId } });
      if (sourceReferenceIds.length > 0) {
        await tx.projectUpdateTranslationSource.createMany({
          data: sourceReferenceIds.map((sourceReferenceId) => ({ translationId, sourceReferenceId })),
        });
      }
    }
    const updated = await tx.projectUpdateTranslation.findUniqueOrThrow({
      where: { id: translationId },
      select: { locale: true, title: true, body: true },
    });
    const revisionNumber = await writeProjectUpdateRevision(
      tx,
      translationId,
      actor.id,
      projectUpdateSnapshot({ ...updated, sourceReferenceIds }),
    );
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_DRAFT_UPDATED", "ProjectUpdateTranslation", translationId, {
      revisionNumber,
      changedFields: Object.keys(parsed).sort().join(","),
    });
  });
  return getAdminProjectUpdate(translationId);
}

export async function submitProjectUpdateForReview(translationId: string) {
  const actor = await requireAdminPermission("projects", "submitForReview");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      select: {
        authorId: true,
        status: true,
        _count: { select: { sources: true } },
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") conflict("Only draft project updates can be submitted for review.");
    if (current._count.sources < 1) {
      conflict("Attach at least one source reference before submitting an update for review.");
    }
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: { status: "IN_REVIEW", submittedAt: new Date() },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_SUBMITTED_FOR_REVIEW", "ProjectUpdateTranslation", translationId);
  });
  return getAdminProjectUpdate(translationId);
}

export async function requestProjectUpdateChanges(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("projects", "requestChanges");
  const parsed = projectReviewReasonSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      select: { status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only project updates in review can be returned for changes.");
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: {
        status: "DRAFT", submittedAt: null, reviewerId: null, approvedAt: null,
        publisherId: null, publishedAt: null, archivedAt: null,
      },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_CHANGES_REQUESTED", "ProjectUpdateTranslation", translationId, {
      reason: parsed.reason,
    });
  });
  return getAdminProjectUpdate(translationId);
}

export async function approveProjectUpdate(translationId: string) {
  const actor = await requireAdminPermission("projects", "approve");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      select: {
        authorId: true,
        status: true,
        _count: { select: { sources: true } },
      },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only project updates in review can be approved.");
    if (current._count.sources < 1) conflict("Add an evidence source before approving this update.");
    if (current.authorId === actor.id) conflict("Authors cannot approve their own project updates. A different OWNER must review this draft.");
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: { status: "APPROVED", reviewer: { connect: { id: actor.id } }, approvedAt: new Date() },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_APPROVED", "ProjectUpdateTranslation", translationId);
  });
  return getAdminProjectUpdate(translationId);
}

export async function publishProjectUpdate(translationId: string) {
  const actor = await requireAdminPermission("projects", "publish");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({
      where: { id: translationId },
      select: {
        authorId: true, reviewerId: true, approvedAt: true, status: true, locale: true,
        _count: { select: { sources: true } },
        projectUpdate: { select: { projectId: true } },
      },
    });
    if (!current) notFound();
    if (current.status !== "APPROVED" || !current.approvedAt || !current.reviewerId) {
      conflict("Only independently approved project updates can be published.");
    }
    if (current.reviewerId === current.authorId) {
      conflict("A project update cannot be published without an independent reviewer.");
    }
    if (current._count.sources < 1) conflict("An update must have at least one source reference before publication.");
    const parent = await tx.projectTranslation.findFirst({
      where: { projectId: current.projectUpdate.projectId, locale: current.locale },
      select: { status: true, project: { select: { status: true } } },
    });
    if (!parent || parent.status !== "PUBLISHED" || parent.project.status === "ARCHIVED") {
      conflict("A project update can only be published after its project is published.");
    }
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: { status: "PUBLISHED", publisher: { connect: { id: actor.id } }, publishedAt: new Date(), archivedAt: null },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_PUBLISHED", "ProjectUpdateTranslation", translationId);
  });
  return getAdminProjectUpdate(translationId);
}

export async function archiveProjectUpdate(translationId: string) {
  const actor = await requireAdminPermission("projects", "archive");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.projectUpdateTranslation.findUnique({ where: { id: translationId }, select: { status: true } });
    if (!current) notFound();
    if (current.status !== "PUBLISHED") conflict("Only published project updates can be archived.");
    await tx.projectUpdateTranslation.update({
      where: { id: translationId },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    await auditProjectAction(tx, actor.id, "PROJECT_UPDATE_ARCHIVED", "ProjectUpdateTranslation", translationId);
  });
  return getAdminProjectUpdate(translationId);
}
