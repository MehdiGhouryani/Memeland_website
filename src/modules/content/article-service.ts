import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

import type { Prisma } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import {
  adminArticleListQuerySchema,
  articleCategoryCreateSchema,
  articleCategoryTranslationCreateSchema,
  contentTranslationCreateSchema,
  articleDraftCreateSchema,
  articleDraftUpdateSchema,
  articleReviewReasonSchema,
  articleRevisionRestoreSchema,
  articleRevisionSnapshotSchema,
  sourceReferenceCreateSchema,
  sourceReferenceListQuerySchema,
  sourceReferenceUpdateSchema,
} from "./contracts";

type AdminActor = {
  id: string;
  role: "OWNER" | "EDITOR" | "ANALYST";
};

export class ArticleWorkflowError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "ArticleWorkflowError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function notFound(): never {
  throw new ArticleWorkflowError(404, "ARTICLE_NOT_FOUND", "Article was not found.");
}

function conflict(message: string): never {
  throw new ArticleWorkflowError(409, "ARTICLE_WORKFLOW_CONFLICT", message);
}

function invalidReference(message: string): never {
  throw new ArticleWorkflowError(422, "INVALID_ARTICLE_REFERENCE", message);
}

function assertAuthorAccess(actor: AdminActor, authorId: string): void {
  if (actor.role !== "OWNER" && actor.id !== authorId) {
    notFound();
  }
}

function snapshotJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

type ArticleSnapshotInput = {
  locale: string;
  slug: string;
  categoryId: string;
  title: string;
  excerpt: string;
  body: unknown;
  seoTitle: string | null;
  seoDescription: string | null;
  sourceReferenceIds: string[];
};

function makeSnapshot(value: ArticleSnapshotInput): Prisma.InputJsonValue {
  return snapshotJson({
    schemaVersion: 1,
    locale: value.locale,
    slug: value.slug,
    categoryId: value.categoryId,
    title: value.title,
    excerpt: value.excerpt,
    body: value.body,
    seoTitle: value.seoTitle,
    seoDescription: value.seoDescription,
    sourceReferenceIds: [...value.sourceReferenceIds].sort(),
  });
}

async function assertCategoryAndSources(
  tx: Prisma.TransactionClient,
  categoryId: string,
  locale: string,
  sourceReferenceIds: string[],
): Promise<void> {
  const category = await tx.articleCategory.findFirst({
    where: {
      id: categoryId,
      translations: { some: { locale } },
    },
    select: { id: true },
  });
  if (!category) {
    invalidReference("The selected category has no translation for this article locale.");
  }

  if (sourceReferenceIds.length > 0) {
    const sourceCount = await tx.sourceReference.count({
      where: { id: { in: sourceReferenceIds } },
    });
    if (sourceCount !== sourceReferenceIds.length) {
      invalidReference("One or more selected source references do not exist.");
    }
  }
}

async function writeRevision(
  tx: Prisma.TransactionClient,
  translationId: string,
  editorId: string,
  snapshot: Prisma.InputJsonValue,
): Promise<number> {
  const latest = await tx.articleTranslationRevision.findFirst({
    where: { translationId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const revisionNumber = (latest?.revisionNumber ?? 0) + 1;

  await tx.articleTranslationRevision.create({
    data: {
      translation: { connect: { id: translationId } },
      editor: { connect: { id: editorId } },
      revisionNumber,
      schemaVersion: 1,
      snapshot,
    },
  });

  return revisionNumber;
}

async function auditArticleAction(
  tx: Prisma.TransactionClient,
  actorId: string,
  action: string,
  translationId: string,
  metadata: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  await tx.auditEvent.create({
    data: {
      actorType: "ADMIN",
      actorAdminId: actorId,
      action,
      targetType: "ArticleTranslation",
      targetId: translationId,
      metadata: snapshotJson(metadata),
    },
  });
}

function toArticleDto(row: {
  id: string;
  articleId: string;
  locale: string;
  slug: string;
  title: string;
  excerpt: string;
  body: Prisma.JsonValue;
  seoTitle: string | null;
  seoDescription: string | null;
  status: string;
  authorId: string;
  reviewerId: string | null;
  publisherId: string | null;
  submittedAt: Date | null;
  approvedAt: Date | null;
  publishedAt: Date | null;
  archivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: { id: string; displayName: string; email: string };
  reviewer: { id: string; displayName: string; email: string } | null;
  publisher: { id: string; displayName: string; email: string } | null;
  category: { id: string; translations: { locale: string; label: string; slug: string }[] };
  sources: {
    sourceReference: {
      id: string;
      title: string;
      publisher: string | null;
      canonicalUrl: string;
    };
  }[];
  revisions: { revisionNumber: number; editorId: string; createdAt: Date }[];
}) {
  const categoryTranslation = row.category.translations.find((translation) => translation.locale === row.locale) ?? null;

  return {
    id: row.id,
    articleId: row.articleId,
    locale: row.locale,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    status: row.status,
    author: row.author,
    reviewer: row.reviewer,
    publisher: row.publisher,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    category: categoryTranslation
      ? { id: row.category.id, label: categoryTranslation.label, slug: categoryTranslation.slug }
      : { id: row.category.id, label: null, slug: null },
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

const articleAdminInclude = {
  author: { select: { id: true, displayName: true, email: true } },
  reviewer: { select: { id: true, displayName: true, email: true } },
  publisher: { select: { id: true, displayName: true, email: true } },
  category: {
    select: {
      id: true,
      translations: {
        select: { locale: true, label: true, slug: true },
      },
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
} satisfies Prisma.ArticleTranslationInclude;

export async function listAdminArticles(input: unknown = {}) {
  const actor = await requireAdminPermission("articles", "readPrivate");
  const query = adminArticleListQuerySchema.parse(input);
  const prisma = await prepareDatabase();

  const where: Prisma.ArticleTranslationWhereInput = {
    ...(query.locale ? { locale: query.locale } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(actor.role === "OWNER" && query.authorId ? { authorId: query.authorId } : {}),
    ...(actor.role === "OWNER" ? {} : { authorId: actor.id }),
    ...(query.q ? {
      OR: [
        { title: { contains: query.q } },
        { slug: { contains: query.q } },
        { excerpt: { contains: query.q } },
      ],
    } : {}),
  };

  const orderBy: Prisma.ArticleTranslationOrderByWithRelationInput[] = query.sort === "updated-asc"
    ? [{ updatedAt: "asc" }, { id: "asc" }]
    : query.sort === "title-asc"
      ? [{ title: "asc" }, { id: "asc" }]
      : query.sort === "title-desc"
        ? [{ title: "desc" }, { id: "desc" }]
        : [{ updatedAt: "desc" }, { id: "desc" }];

  const rows = await prisma.articleTranslation.findMany({
    where,
    select: {
      id: true,
      articleId: true,
      locale: true,
      slug: true,
      title: true,
      excerpt: true,
      status: true,
      submittedAt: true,
      approvedAt: true,
      publishedAt: true,
      archivedAt: true,
      updatedAt: true,
      author: { select: { id: true, displayName: true, email: true } },
      reviewer: { select: { id: true, displayName: true, email: true } },
      category: {
        select: {
          id: true,
          translations: {
            select: { locale: true, label: true, slug: true },
          },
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
    items: rows.slice(0, query.pageSize).map((row) => {
      const categoryTranslation = row.category.translations.find((translation) => translation.locale === row.locale) ?? null;
      return {
        id: row.id,
        articleId: row.articleId,
        locale: row.locale,
        slug: row.slug,
        title: row.title,
        excerpt: row.excerpt,
        status: row.status,
        author: row.author,
        reviewer: row.reviewer,
        submittedAt: row.submittedAt?.toISOString() ?? null,
        approvedAt: row.approvedAt?.toISOString() ?? null,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        archivedAt: row.archivedAt?.toISOString() ?? null,
        category: categoryTranslation
          ? { id: row.category.id, label: categoryTranslation.label, slug: categoryTranslation.slug }
          : { id: row.category.id, label: null, slug: null },
        sourceCount: row._count.sources,
        revisionCount: row._count.revisions,
        updatedAt: row.updatedAt.toISOString(),
      };
    }),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
  };
}

export async function getAdminArticle(translationId: string) {
  const actor = await requireAdminPermission("articles", "readPrivate");
  const prisma = await prepareDatabase();
  const row = await prisma.articleTranslation.findUnique({
    where: { id: translationId },
    include: articleAdminInclude,
  });

  if (!row) notFound();
  assertAuthorAccess(actor, row.authorId);
  const translations = await prisma.articleTranslation.findMany({
    where: {
      articleId: row.articleId,
      ...(actor.role === "OWNER" ? {} : { OR: [{ status: "PUBLISHED" }, { authorId: actor.id }] }),
    },
    select: { id: true, locale: true, slug: true, title: true, status: true },
    orderBy: { locale: "asc" },
  });
  return { ...toArticleDto(row), translations };
}

export async function getAdminArticleRevision(translationId: string, revisionNumber: number) {
  const actor = await requireAdminPermission("articles", "readPrivate");
  if (!Number.isSafeInteger(revisionNumber) || revisionNumber < 1) notFound();

  const prisma = await prepareDatabase();
  const current = await prisma.articleTranslation.findUnique({
    where: { id: translationId },
    select: { authorId: true },
  });
  if (!current) notFound();
  assertAuthorAccess(actor, current.authorId);

  const revision = await prisma.articleTranslationRevision.findUnique({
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
  if (revision.schemaVersion !== 1) conflict("This article revision uses an unsupported snapshot format.");

  const snapshot = articleRevisionSnapshotSchema.safeParse(revision.snapshot);
  if (!snapshot.success) conflict("This article revision is not valid and cannot be compared or restored.");

  return {
    revisionNumber: revision.revisionNumber,
    editorId: revision.editorId,
    createdAt: revision.createdAt.toISOString(),
    snapshot: snapshot.data,
  };
}

export async function restoreArticleRevision(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "update");
  const parsed = articleRevisionRestoreSchema.parse(input);
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: {
        authorId: true,
        locale: true,
        status: true,
      },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") {
      conflict("Only draft articles can restore an earlier revision. Published or in-review content must go through the editorial workflow.");
    }

    const revision = await tx.articleTranslationRevision.findUnique({
      where: { translationId_revisionNumber: { translationId, revisionNumber: parsed.revisionNumber } },
      select: { schemaVersion: true, snapshot: true },
    });
    if (!revision) notFound();
    if (revision.schemaVersion !== 1) conflict("This article revision uses an unsupported snapshot format.");

    const snapshot = articleRevisionSnapshotSchema.safeParse(revision.snapshot);
    if (!snapshot.success) conflict("This article revision is not valid and cannot be restored.");
    if (snapshot.data.locale !== current.locale) {
      conflict("An article revision cannot change the translation locale.");
    }

    await assertCategoryAndSources(
      tx,
      snapshot.data.categoryId,
      snapshot.data.locale,
      snapshot.data.sourceReferenceIds,
    );

    await tx.articleTranslation.update({
      where: { id: translationId },
      data: {
        slug: snapshot.data.slug,
        category: { connect: { id: snapshot.data.categoryId } },
        title: snapshot.data.title,
        excerpt: snapshot.data.excerpt,
        body: snapshot.data.body as Prisma.InputJsonValue,
        seoTitle: snapshot.data.seoTitle,
        seoDescription: snapshot.data.seoDescription,
      },
    });

    await tx.articleTranslationSource.deleteMany({ where: { translationId } });
    if (snapshot.data.sourceReferenceIds.length > 0) {
      await tx.articleTranslationSource.createMany({
        data: snapshot.data.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId,
          sourceReferenceId,
        })),
      });
    }

    const restoredSnapshot = makeSnapshot(snapshot.data);
    const newRevisionNumber = await writeRevision(tx, translationId, actor.id, restoredSnapshot);
    await auditArticleAction(tx, actor.id, "ARTICLE_DRAFT_RESTORED", translationId, {
      revisionNumber: newRevisionNumber,
      restoredFromRevision: parsed.revisionNumber,
    });
  });

  return getAdminArticle(translationId);
}

export async function createArticleTranslationDraft(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "create");
  const parsed = contentTranslationCreateSchema.parse(input);
  const prisma = await prepareDatabase();

  const newTranslationId = await prisma.$transaction(async (tx) => {
    const source = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      include: { sources: { select: { sourceReferenceId: true } } },
    });
    if (!source) notFound();
    assertAuthorAccess(actor, source.authorId);
    if (source.status !== "PUBLISHED" && source.status !== "DRAFT") {
      conflict("Only a draft or published Article version can be used to create another language.");
    }
    if (source.locale === parsed.locale) {
      conflict("Choose a different language from the source Article.");
    }

    const existing = await tx.articleTranslation.findFirst({
      where: { articleId: source.articleId, locale: parsed.locale },
      select: { id: true },
    });
    if (existing) conflict("A translation for this Article language already exists.");

    const sourceReferenceIds = source.sources.map((item) => item.sourceReferenceId);
    await assertCategoryAndSources(tx, source.categoryId, parsed.locale, sourceReferenceIds);
    const slug = `${source.slug.slice(0, 170).replace(/-+$/u, "")}-${parsed.locale}`;

    const translation = await tx.articleTranslation.create({
      data: {
        article: { connect: { id: source.articleId } },
        category: { connect: { id: source.categoryId } },
        locale: parsed.locale,
        slug,
        title: source.title,
        excerpt: source.excerpt,
        body: source.body as Prisma.InputJsonValue,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        status: "DRAFT",
        author: { connect: { id: actor.id } },
      },
      select: { id: true },
    });

    if (sourceReferenceIds.length > 0) {
      await tx.articleTranslationSource.createMany({
        data: sourceReferenceIds.map((sourceReferenceId) => ({
          translationId: translation.id,
          sourceReferenceId,
        })),
      });
    }

    const revisionNumber = await writeRevision(
      tx,
      translation.id,
      actor.id,
      makeSnapshot({
        locale: parsed.locale,
        slug,
        categoryId: source.categoryId,
        title: source.title,
        excerpt: source.excerpt,
        body: source.body,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        sourceReferenceIds,
      }),
    );
    await auditArticleAction(tx, actor.id, "ARTICLE_TRANSLATION_DRAFT_CREATED", translation.id, {
      articleId: source.articleId,
      sourceTranslationId: source.id,
      sourceLocale: source.locale,
      targetLocale: parsed.locale,
      revisionNumber,
    });
    return translation.id;
  });

  return getAdminArticle(newTranslationId);
}

export async function createArticleDraft(input: unknown) {
  const actor = await requireAdminPermission("articles", "create");
  const parsed = articleDraftCreateSchema.parse(input);
  const prisma = await prepareDatabase();

  const translationId = await prisma.$transaction(async (tx) => {
    await assertCategoryAndSources(
      tx,
      parsed.categoryId,
      parsed.locale,
      parsed.sourceReferenceIds,
    );

    const article = await tx.article.create({ data: {}, select: { id: true } });
    const translation = await tx.articleTranslation.create({
      data: {
        article: { connect: { id: article.id } },
        category: { connect: { id: parsed.categoryId } },
        locale: parsed.locale,
        slug: parsed.slug,
        title: parsed.title,
        excerpt: parsed.excerpt,
        body: parsed.body as Prisma.InputJsonValue,
        seoTitle: parsed.seoTitle ?? null,
        seoDescription: parsed.seoDescription ?? null,
        status: "DRAFT",
        author: { connect: { id: actor.id } },
      },
      select: { id: true, articleId: true },
    });

    if (parsed.sourceReferenceIds.length > 0) {
      await tx.articleTranslationSource.createMany({
        data: parsed.sourceReferenceIds.map((sourceReferenceId) => ({
          translationId: translation.id,
          sourceReferenceId,
        })),
      });
    }

    const snapshot = makeSnapshot({
      locale: parsed.locale,
      slug: parsed.slug,
      categoryId: parsed.categoryId,
      title: parsed.title,
      excerpt: parsed.excerpt,
      body: parsed.body,
      seoTitle: parsed.seoTitle ?? null,
      seoDescription: parsed.seoDescription ?? null,
      sourceReferenceIds: parsed.sourceReferenceIds,
    });
    const revisionNumber = await writeRevision(tx, translation.id, actor.id, snapshot);
    await auditArticleAction(tx, actor.id, "ARTICLE_DRAFT_CREATED", translation.id, {
      articleId: translation.articleId,
      locale: parsed.locale,
      revisionNumber,
    });

    return translation.id;
  });

  return getAdminArticle(translationId);
}

export async function updateArticleDraft(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "update");
  const parsed = articleDraftUpdateSchema.parse(input);
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      include: {
        sources: { select: { sourceReferenceId: true } },
      },
    });

    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") {
      conflict("Only draft articles can be edited. Request changes before editing an in-review article.");
    }

    const locale = current.locale;
    const categoryId = parsed.categoryId ?? current.categoryId;
    const sourceReferenceIds =
      parsed.sourceReferenceIds ?? current.sources.map((source) => source.sourceReferenceId);

    await assertCategoryAndSources(tx, categoryId, locale, sourceReferenceIds);

    await tx.articleTranslation.update({
      where: { id: translationId },
      data: {
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.categoryId !== undefined
          ? { category: { connect: { id: parsed.categoryId } } }
          : {}),
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.excerpt !== undefined ? { excerpt: parsed.excerpt } : {}),
        ...(parsed.body !== undefined
          ? { body: parsed.body as Prisma.InputJsonValue }
          : {}),
        ...(parsed.seoTitle !== undefined ? { seoTitle: parsed.seoTitle } : {}),
        ...(parsed.seoDescription !== undefined
          ? { seoDescription: parsed.seoDescription }
          : {}),
      },
    });

    if (parsed.sourceReferenceIds !== undefined) {
      await tx.articleTranslationSource.deleteMany({
        where: { translationId },
      });
      if (sourceReferenceIds.length > 0) {
        await tx.articleTranslationSource.createMany({
          data: sourceReferenceIds.map((sourceReferenceId) => ({
            translationId,
            sourceReferenceId,
          })),
        });
      }
    }

    const updated = await tx.articleTranslation.findUniqueOrThrow({
      where: { id: translationId },
      select: {
        locale: true,
        slug: true,
        categoryId: true,
        title: true,
        excerpt: true,
        body: true,
        seoTitle: true,
        seoDescription: true,
      },
    });
    const snapshot = makeSnapshot({
      ...updated,
      body: updated.body,
      sourceReferenceIds,
    });
    const revisionNumber = await writeRevision(tx, translationId, actor.id, snapshot);
    await auditArticleAction(tx, actor.id, "ARTICLE_DRAFT_UPDATED", translationId, {
      revisionNumber,
      changedFields: Object.keys(parsed).sort().join(","),
    });
  });

  return getAdminArticle(translationId);
}


export async function submitArticleForReview(translationId: string) {
  const actor = await requireAdminPermission("articles", "submitForReview");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    assertAuthorAccess(actor, current.authorId);
    if (current.status !== "DRAFT") conflict("Only draft articles can be submitted for review.");

    await tx.articleTranslation.update({
      where: { id: translationId },
      data: { status: "IN_REVIEW", submittedAt: new Date() },
    });
    await auditArticleAction(tx, actor.id, "ARTICLE_SUBMITTED_FOR_REVIEW", translationId);
  });

  return getAdminArticle(translationId);
}

export async function requestArticleChanges(translationId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "requestChanges");
  const parsed = articleReviewReasonSchema.parse(input);
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only articles in review can be returned for changes.");

    await tx.articleTranslation.update({
      where: { id: translationId },
      data: {
        status: "DRAFT",
        submittedAt: null,
        reviewerId: null,
        approvedAt: null,
        publisherId: null,
        publishedAt: null,
        archivedAt: null,
      },
    });
    await auditArticleAction(tx, actor.id, "ARTICLE_CHANGES_REQUESTED", translationId, {
      reason: parsed.reason,
    });
  });

  return getAdminArticle(translationId);
}

export async function approveArticle(translationId: string) {
  const actor = await requireAdminPermission("articles", "approve");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only articles in review can be approved.");
    if (current.authorId === actor.id) {
      conflict("Authors cannot approve their own articles. A different OWNER must review this draft.");
    }

    const now = new Date();
    await tx.articleTranslation.update({
      where: { id: translationId },
      data: {
        status: "APPROVED",
        reviewer: { connect: { id: actor.id } },
        approvedAt: now,
      },
    });
    await auditArticleAction(tx, actor.id, "ARTICLE_APPROVED", translationId);
  });

  return getAdminArticle(translationId);
}

export async function publishArticle(translationId: string) {
  const actor = await requireAdminPermission("articles", "publish");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: { authorId: true, reviewerId: true, approvedAt: true, status: true },
    });
    if (!current) notFound();
    if (current.status !== "APPROVED" || !current.approvedAt || !current.reviewerId) {
      conflict("Only approved articles can be published.");
    }
    if (current.reviewerId === current.authorId) {
      conflict("An article cannot be published without an independent reviewer.");
    }

    const now = new Date();
    await tx.articleTranslation.update({
      where: { id: translationId },
      data: {
        status: "PUBLISHED",
        publisher: { connect: { id: actor.id } },
        publishedAt: now,
        archivedAt: null,
      },
    });
    await auditArticleAction(tx, actor.id, "ARTICLE_PUBLISHED", translationId);
  });

  return getAdminArticle(translationId);
}

export async function archiveArticle(translationId: string) {
  const actor = await requireAdminPermission("articles", "archive");
  const prisma = await prepareDatabase();

  await prisma.$transaction(async (tx) => {
    const current = await tx.articleTranslation.findUnique({
      where: { id: translationId },
      select: { status: true },
    });
    if (!current) notFound();
    if (current.status !== "PUBLISHED") conflict("Only published articles can be archived.");

    await tx.articleTranslation.update({
      where: { id: translationId },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    await auditArticleAction(tx, actor.id, "ARTICLE_ARCHIVED", translationId);
  });

  return getAdminArticle(translationId);
}


export async function listArticleCategories(locale = "en") {
  await requireAdminPermission("articles", "readPrivate");
  const prisma = await prepareDatabase();
  const categories = await prisma.articleCategory.findMany({
    orderBy: { key: "asc" },
    select: {
      id: true,
      key: true,
      translations: {
        where: { locale },
        select: { locale: true, label: true, slug: true },
      },
      _count: { select: { articles: true } },
    },
  });

  return categories.flatMap((category) => {
    const translation = category.translations[0];
    if (!translation) return [];
    return [{
      id: category.id,
      key: category.key,
      locale: translation.locale,
      label: translation.label,
      slug: translation.slug,
      articleCount: category._count.articles,
    }];
  });
}

export async function listAdminArticleCategories() {
  const actor = await requireAdminPermission("articles", "readPrivate");
  if (actor.role !== "OWNER") {
    throw new ArticleWorkflowError(403, "FORBIDDEN", "Only an OWNER can manage article categories.");
  }
  const prisma = await prepareDatabase();
  const categories = await prisma.articleCategory.findMany({
    orderBy: { key: "asc" },
    select: {
      id: true,
      key: true,
      translations: { orderBy: { locale: "asc" }, select: { locale: true, label: true, slug: true } },
      _count: { select: { articles: true } },
    },
  });
  return categories.map((category) => ({
    id: category.id, key: category.key, translations: category.translations, articleCount: category._count.articles,
  }));
}

export async function createArticleCategoryTranslation(categoryId: string, input: unknown) {
  const actor = await requireAdminPermission("articles", "create");
  if (actor.role !== "OWNER") {
    throw new ArticleWorkflowError(403, "FORBIDDEN", "Only an OWNER can manage article categories.");
  }
  const parsed = articleCategoryTranslationCreateSchema.parse(input);
  const prisma = await prepareDatabase();
  return prisma.$transaction(async (tx) => {
    const category = await tx.articleCategory.findUnique({
      where: { id: categoryId }, select: { id: true, key: true },
    });
    if (!category) {
      throw new ArticleWorkflowError(404, "ARTICLE_CATEGORY_NOT_FOUND", "Article category was not found.");
    }
    const existingLocale = await tx.articleCategoryTranslation.findFirst({
      where: { categoryId, locale: parsed.locale }, select: { id: true },
    });
    if (existingLocale) conflict("This Article category already has a translation for the selected language.");
    const existingSlug = await tx.articleCategoryTranslation.findFirst({
      where: { locale: parsed.locale, slug: parsed.slug }, select: { id: true },
    });
    if (existingSlug) conflict("Another Article category already uses this URL slug in the selected language.");

    const translation = await tx.articleCategoryTranslation.create({
      data: { category: { connect: { id: categoryId } }, locale: parsed.locale, label: parsed.label, slug: parsed.slug },
      select: { id: true, locale: true, label: true, slug: true },
    });
    await tx.auditEvent.create({
      data: {
        actorType: "ADMIN",
        actorAdminId: actor.id,
        action: "ARTICLE_CATEGORY_TRANSLATION_CREATED",
        targetType: "ArticleCategory",
        targetId: categoryId,
        metadata: snapshotJson({ key: category.key, locale: translation.locale, label: translation.label, slug: translation.slug }),
      },
    });
    return { categoryId, key: category.key, locale: translation.locale, label: translation.label, slug: translation.slug };
  });
}

export async function createArticleCategory(input: unknown) {
  const actor = await requireAdminPermission("articles", "create");
  if (actor.role !== "OWNER") {
    throw new ArticleWorkflowError(403, "FORBIDDEN", "Only an OWNER can manage article categories.");
  }

  const parsed = articleCategoryCreateSchema.parse(input);
  const prisma = await prepareDatabase();

  const categoryId = await prisma.$transaction(async (tx) => {
    const category = await tx.articleCategory.create({
      data: {
        key: parsed.key,
        translations: {
          create: {
            locale: parsed.locale,
            label: parsed.label,
            slug: parsed.slug,
          },
        },
      },
      select: { id: true },
    });

    await tx.auditEvent.create({
      data: {
        actorType: "ADMIN",
        actorAdminId: actor.id,
        action: "ARTICLE_CATEGORY_CREATED",
        targetType: "ArticleCategory",
        targetId: category.id,
        metadata: snapshotJson({
          key: parsed.key,
          locale: parsed.locale,
          label: parsed.label,
          slug: parsed.slug,
        }),
      },
    });

    return category.id;
  });

  const created = await prisma.articleCategory.findUniqueOrThrow({
    where: { id: categoryId },
    select: {
      id: true,
      key: true,
      translations: {
        where: { locale: parsed.locale },
        select: { locale: true, label: true, slug: true },
      },
    },
  });
  const translation = created.translations[0];
  return {
    id: created.id,
    key: created.key,
    locale: translation.locale,
    label: translation.label,
    slug: translation.slug,
  };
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
