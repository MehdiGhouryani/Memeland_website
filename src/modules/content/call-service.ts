import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";
import {
  adminCallListQuerySchema,
  callDraftCreateSchema,
  callDraftUpdateSchema,
  callEventCreateSchema,
  callEventTypeSchema,
  callReviewReasonSchema,
} from "./call-contracts";
import { richTextDocumentSchema } from "./contracts";

type CallActor = {
  id: string;
  role: "OWNER" | "EDITOR" | "ANALYST";
};

export class CallWorkflowError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = "CallWorkflowError";
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function notFound(): never {
  throw new CallWorkflowError(404, "CALL_NOT_FOUND", "Call was not found.");
}

function conflict(message: string): never {
  throw new CallWorkflowError(409, "CALL_WORKFLOW_CONFLICT", message);
}

function forbidden(message: string): never {
  throw new CallWorkflowError(403, "CALL_FORBIDDEN", message);
}

function snapshotJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function assertCallAuthorAccess(actor: CallActor, authorId: string): void {
  if (actor.role !== "OWNER" && actor.id !== authorId) notFound();
}

async function assertCallProject(tx: Prisma.TransactionClient, projectId: string) {
  const project = await tx.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      status: true,
      opportunityType: true,
      symbol: true,
      chainId: true,
      contractAddress: true,
    },
  });
  if (!project || project.status === "ARCHIVED") notFound();
  if (
    project.opportunityType !== "TOKEN" ||
    !project.symbol ||
    !project.chainId ||
    !project.contractAddress
  ) {
    conflict("Trading calls can only be attached to a verified TOKEN opportunity with ticker, chain and contract identity.");
  }
  const publishedProfile = await tx.projectTranslation.findFirst({
    where: { projectId, status: "PUBLISHED", publishedAt: { not: null } },
    select: { id: true },
  });
  if (!publishedProfile) {
    conflict("A trading call can only be attached to an independently published opportunity profile.");
  }
  return project;
}

export async function listCallOpportunities() {
  await requireAdminPermission("calls", "create");
  const prisma = await prepareDatabase();
  const rows = await prisma.projectTranslation.findMany({
    where: {
      locale: "en",
      status: "PUBLISHED",
      publishedAt: { not: null },
      project: {
        is: {
          status: { not: "ARCHIVED" },
          opportunityType: "TOKEN",
        },
      },
    },
    select: {
      projectId: true,
      name: true,
      project: {
        select: {
          symbol: true,
          chainId: true,
          contractAddress: true,
        },
      },
    },
    orderBy: [{ name: "asc" }, { projectId: "asc" }],
    take: 200,
  });
  return rows.flatMap((row) => {
    const project = row.project;
    if (!project.symbol || !project.chainId || !project.contractAddress) return [];
    return [{
      projectId: row.projectId,
      name: row.name,
      symbol: project.symbol,
      chainId: project.chainId,
      contractAddress: project.contractAddress,
    }];
  });
}

async function assertCallSources(tx: Prisma.TransactionClient, ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const count = await tx.sourceReference.count({ where: { id: { in: ids } } });
  if (count !== ids.length) {
    throw new CallWorkflowError(422, "INVALID_CALL_SOURCE", "One or more selected sources do not exist.");
  }
}

const callAdminInclude = {
  project: {
    select: {
      id: true,
      status: true,
      opportunityType: true,
      symbol: true,
      chainId: true,
      contractAddress: true,
      translations: {
        where: { locale: "en" },
        select: { name: true, slug: true },
        take: 1,
      },
    },
  },
  author: { select: { id: true, displayName: true, email: true } },
  reviewer: { select: { id: true, displayName: true, email: true } },
  publisher: { select: { id: true, displayName: true, email: true } },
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
  events: {
    orderBy: { occurredAt: "desc" as const },
    take: 50,
    select: {
      id: true,
      eventType: true,
      body: true,
      occurredAt: true,
      author: { select: { id: true, displayName: true } },
    },
  },
} satisfies Prisma.OpportunityCallInclude;

async function writeCallRevision(
  tx: Prisma.TransactionClient,
  callId: string,
  editorId: string,
  snapshot: Prisma.InputJsonValue,
): Promise<number> {
  const latest = await tx.opportunityCallRevision.findFirst({
    where: { callId },
    orderBy: { revisionNumber: "desc" },
    select: { revisionNumber: true },
  });
  const revisionNumber = (latest?.revisionNumber ?? 0) + 1;
  await tx.opportunityCallRevision.create({
    data: {
      call: { connect: { id: callId } },
      editor: { connect: { id: editorId } },
      revisionNumber,
      schemaVersion: 2,
      snapshot,
    },
  });
  return revisionNumber;
}

function callSnapshot(value: {
  projectId: string;
  setupNumber: number;
  slug: string;
  deliveryType: string;
  horizon: string;
  visibility: string;
  title: string;
  thesis: string;
  entryMin: string;
  entryMax?: string | null;
  quoteSymbol: string;
  targetLevels: unknown;
  invalidationPrice?: string | null;
  invalidationRule: string;
  riskLevel: string;
  sourceReferenceIds: string[];
}): Prisma.InputJsonValue {
  return snapshotJson({
    schemaVersion: 2,
    ...value,
    entryMax: value.entryMax ?? null,
    invalidationPrice: value.invalidationPrice ?? null,
    sourceReferenceIds: [...value.sourceReferenceIds].sort(),
  });
}

async function auditCallAction(
  tx: Prisma.TransactionClient,
  actorId: string,
  action: string,
  callId: string,
  metadata: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  await tx.auditEvent.create({
    data: {
      actorType: "ADMIN",
      actorAdminId: actorId,
      action,
      targetType: "OpportunityCall",
      targetId: callId,
      metadata: snapshotJson(metadata),
    },
  });
}

function toCallDto(
  row: Prisma.OpportunityCallGetPayload<{ include: typeof callAdminInclude }>,
) {
  const opportunity = row.project.translations[0] ?? null;
  return {
    id: row.id,
    projectId: row.projectId,
    opportunity: {
      id: row.project.id,
      name: opportunity?.name ?? row.project.symbol ?? "Opportunity",
      slug: opportunity?.slug ?? null,
      symbol: row.project.symbol,
      chainId: row.project.chainId,
      contractAddress: row.project.contractAddress,
    },
    setupNumber: row.setupNumber,
    slug: row.slug,
    deliveryType: row.deliveryType,
    horizon: row.horizon,
    visibility: row.visibility,
    title: row.title,
    thesis: row.thesis,
    entryMin: row.entryMin,
    entryMax: row.entryMax,
    quoteSymbol: row.quoteSymbol,
    targetLevels: row.targetLevels,
    invalidationPrice: row.invalidationPrice,
    invalidationRule: row.invalidationRule,
    riskLevel: row.riskLevel,
    status: row.status,
    author: row.author,
    reviewer: row.reviewer,
    publisher: row.publisher,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    issuedAt: row.issuedAt?.toISOString() ?? null,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    sources: row.sources.map(({ sourceReference }) => sourceReference),
    revisions: row.revisions.map((revision) => ({
      revisionNumber: revision.revisionNumber,
      editorId: revision.editorId,
      createdAt: revision.createdAt.toISOString(),
    })),
    events: row.events
      .slice()
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())
      .flatMap((event) => {
        const eventType = callEventTypeSchema.safeParse(event.eventType);
        const body = richTextDocumentSchema.safeParse(event.body);
        if (!eventType.success || !body.success) return [];
        return [{
          id: event.id,
          eventType: eventType.data,
          body: body.data,
          occurredAt: event.occurredAt.toISOString(),
          author: event.author,
        }];
      }),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listAdminCalls(input: unknown = {}) {
  const actor = await requireAdminPermission("calls", "readPrivate");
  const query = adminCallListQuerySchema.parse(input);
  const prisma = await prepareDatabase();
  const where: Prisma.OpportunityCallWhereInput = {
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.q ? {
      OR: [
        { title: { contains: query.q } },
        { slug: { contains: query.q } },
        { thesis: { contains: query.q } },
      ],
    } : {}),
    ...(actor.role === "OWNER"
      ? {
          ...(query.visibility ? { visibility: query.visibility } : {}),
          ...(query.authorId ? { authorId: query.authorId } : {}),
        }
      : { authorId: actor.id, visibility: "PUBLIC" }),
  };
  const orderBy: Prisma.OpportunityCallOrderByWithRelationInput[] = query.sort === "updated-asc"
    ? [{ updatedAt: "asc" }, { id: "asc" }]
    : query.sort === "title-asc"
      ? [{ title: "asc" }, { id: "asc" }]
      : query.sort === "title-desc"
        ? [{ title: "desc" }, { id: "desc" }]
        : [{ updatedAt: "desc" }, { id: "desc" }];
  const rows = await prisma.opportunityCall.findMany({
    where,
    select: {
      id: true,
      projectId: true,
      setupNumber: true,
      slug: true,
      deliveryType: true,
      horizon: true,
      visibility: true,
      quoteSymbol: true,
      title: true,
      status: true,
      updatedAt: true,
      publishedAt: true,
      author: { select: { id: true, displayName: true } },
      project: {
        select: {
          symbol: true,
          chainId: true,
          translations: {
            where: { locale: "en" },
            select: { name: true, slug: true },
            take: 1,
          },
        },
      },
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
      setupNumber: row.setupNumber,
      slug: row.slug,
      deliveryType: row.deliveryType,
      horizon: row.horizon,
      visibility: row.visibility,
      quoteSymbol: row.quoteSymbol,
      title: row.title,
      status: row.status,
      opportunity: {
        name: row.project.translations[0]?.name ?? row.project.symbol ?? "Opportunity",
        symbol: row.project.symbol,
        chainId: row.project.chainId,
      },
      author: row.author,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    hasMore,
  };
}

export async function getAdminCall(callId: string) {
  const actor = await requireAdminPermission("calls", "readPrivate");
  const prisma = await prepareDatabase();
  const row = await prisma.opportunityCall.findUnique({
    where: { id: callId },
    include: callAdminInclude,
  });
  if (!row) notFound();
  if (row.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") notFound();
  assertCallAuthorAccess(actor, row.authorId);
  return toCallDto(row);
}

export async function telegramIntake(id?: string) {
  const actor = await requireAdminPermission("calls", "create");
  const prisma = await prepareDatabase();
  return prisma.telegramSubmission.findMany({
    where: { authorId: actor.id, ...(id ? { id } : { callId: null }) },
    orderBy: { createdAt: "desc" }, take: id ? 1 : 25,
    select: { id: true, title: true, thesis: true, risk: true, callId: true },
  });
}

export async function createCallDraft(input: unknown, submission?: string | null) {
  const actor = await requireAdminPermission("calls", "create");
  const parsed = callDraftCreateSchema.parse(input);
  const prisma = await prepareDatabase();
  const callId = await prisma.$transaction((tx) => insertCallDraft(tx, actor, parsed, submission));
  return getAdminCall(callId);
}

export async function insertCallDraft(
  tx: Prisma.TransactionClient, actor: CallActor, parsed: ReturnType<typeof callDraftCreateSchema.parse>,
  submission?: string | null,
) {
  if (parsed.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") {
    forbidden("Only an OWNER can create Alpha Plus calls.");
  }
  if (submission) {
    const row = await tx.telegramSubmission.findFirst({
      where: { id: submission, authorId: actor.id }, select: { callId: true },
    });
    if (!row) notFound();
    if (row.callId) return row.callId;
  }
  await assertCallProject(tx, parsed.projectId);
  await assertCallSources(tx, parsed.sourceReferenceIds);
  const call = await tx.opportunityCall.create({
    data: {
      project: { connect: { id: parsed.projectId } },
      setupNumber: parsed.setupNumber,
      slug: parsed.slug,
      deliveryType: parsed.deliveryType,
      horizon: parsed.horizon,
      visibility: parsed.visibility,
      title: parsed.title,
      thesis: parsed.thesis,
      entryMin: parsed.entryMin,
      entryMax: parsed.entryMax ?? null,
      quoteSymbol: parsed.quoteSymbol,
      targetLevels: parsed.targetLevels as Prisma.InputJsonValue,
      invalidationPrice: parsed.invalidationPrice ?? null,
      invalidationRule: parsed.invalidationRule,
      riskLevel: parsed.riskLevel,
      status: "DRAFT",
      author: { connect: { id: actor.id } },
    },
    select: { id: true },
  });
  if (submission) {
    const linked = await tx.telegramSubmission.updateMany({
      where: { id: submission, authorId: actor.id, callId: null }, data: { callId: call.id },
    });
    if (linked.count !== 1) conflict("Submission already linked.");
  }
  if (parsed.sourceReferenceIds.length > 0) {
    await tx.opportunityCallSource.createMany({
      data: parsed.sourceReferenceIds.map((sourceReferenceId) => ({
        callId: call.id,
        sourceReferenceId,
      })),
    });
  }
  const revisionNumber = await writeCallRevision(
    tx,
    call.id,
    actor.id,
    callSnapshot({
      ...parsed,
      entryMax: parsed.entryMax ?? null,
      invalidationPrice: parsed.invalidationPrice ?? null,
    }),
  );
  await auditCallAction(tx, actor.id, "CALL_DRAFT_CREATED", call.id, {
    projectId: parsed.projectId,
    setupNumber: parsed.setupNumber,
    visibility: parsed.visibility,
    revisionNumber,
  });
  return call.id;

}

export async function updateCallDraft(callId: string, input: unknown) {
  const actor = await requireAdminPermission("calls", "update");
  const parsed = callDraftUpdateSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      include: { sources: { select: { sourceReferenceId: true } } },
    });
    if (!current) notFound();
    assertCallAuthorAccess(actor, current.authorId);
    if (current.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") notFound();
    if (current.status !== "DRAFT") conflict("Only draft calls can be edited. Issued terms are immutable.");
    if (parsed.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") {
      forbidden("Only an OWNER can assign Alpha Plus visibility.");
    }
    const sourceReferenceIds = parsed.sourceReferenceIds ?? current.sources.map((item) => item.sourceReferenceId);
    await assertCallSources(tx, sourceReferenceIds);
    const updatedValues = {
      projectId: current.projectId,
      setupNumber: current.setupNumber,
      slug: parsed.slug ?? current.slug,
      deliveryType: parsed.deliveryType ?? current.deliveryType,
      horizon: parsed.horizon ?? current.horizon,
      visibility: parsed.visibility ?? current.visibility,
      title: parsed.title ?? current.title,
      thesis: parsed.thesis ?? current.thesis,
      entryMin: parsed.entryMin ?? current.entryMin,
      entryMax: parsed.entryMax === undefined ? current.entryMax : parsed.entryMax,
      quoteSymbol: parsed.quoteSymbol ?? current.quoteSymbol,
      targetLevels: parsed.targetLevels ?? current.targetLevels,
      invalidationPrice: parsed.invalidationPrice === undefined ? current.invalidationPrice : parsed.invalidationPrice,
      invalidationRule: parsed.invalidationRule ?? current.invalidationRule,
      riskLevel: parsed.riskLevel ?? current.riskLevel,
      sourceReferenceIds,
    };
    const merged = callDraftCreateSchema.parse(updatedValues);
    await tx.opportunityCall.update({
      where: { id: callId },
      data: {
        slug: merged.slug,
        deliveryType: merged.deliveryType,
        horizon: merged.horizon,
        visibility: merged.visibility,
        title: merged.title,
        thesis: merged.thesis,
        entryMin: merged.entryMin,
        entryMax: merged.entryMax ?? null,
        quoteSymbol: merged.quoteSymbol,
        targetLevels: merged.targetLevels as Prisma.InputJsonValue,
        invalidationPrice: merged.invalidationPrice ?? null,
        invalidationRule: merged.invalidationRule,
        riskLevel: merged.riskLevel,
      },
    });
    if (parsed.sourceReferenceIds !== undefined) {
      await tx.opportunityCallSource.deleteMany({ where: { callId } });
      if (sourceReferenceIds.length > 0) {
        await tx.opportunityCallSource.createMany({
          data: sourceReferenceIds.map((sourceReferenceId) => ({ callId, sourceReferenceId })),
        });
      }
    }
    const revisionNumber = await writeCallRevision(tx, callId, actor.id, callSnapshot(merged));
    await auditCallAction(tx, actor.id, "CALL_DRAFT_UPDATED", callId, {
      revisionNumber,
      changedFields: Object.keys(parsed).sort().join(","),
    });
  });
  return getAdminCall(callId);
}

export async function submitCallForReview(callId: string) {
  const actor = await requireAdminPermission("calls", "submitForReview");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      select: { authorId: true, visibility: true, status: true },
    });
    if (!current) notFound();
    assertCallAuthorAccess(actor, current.authorId);
    if (current.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") notFound();
    if (current.status !== "DRAFT") conflict("Only draft calls can be submitted for review.");
    await tx.opportunityCall.update({
      where: { id: callId },
      data: { status: "IN_REVIEW", submittedAt: new Date() },
    });
    await auditCallAction(tx, actor.id, "CALL_SUBMITTED_FOR_REVIEW", callId);
  });
  return getAdminCall(callId);
}

export async function requestCallChanges(callId: string, input: unknown) {
  const actor = await requireAdminPermission("calls", "requestChanges");
  const parsed = callReviewReasonSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      select: { status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only calls in review can be returned for changes.");
    await tx.opportunityCall.update({
      where: { id: callId },
      data: {
        status: "DRAFT",
        submittedAt: null,
        reviewerId: null,
        approvedAt: null,
        publisherId: null,
        publishedAt: null,
        issuedAt: null,
        archivedAt: null,
      },
    });
    await auditCallAction(tx, actor.id, "CALL_CHANGES_REQUESTED", callId, { reason: parsed.reason });
  });
  return getAdminCall(callId);
}

export async function approveCall(callId: string) {
  const actor = await requireAdminPermission("calls", "approve");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      select: { authorId: true, status: true },
    });
    if (!current) notFound();
    if (current.status !== "IN_REVIEW") conflict("Only calls in review can be approved.");
    if (current.authorId === actor.id) conflict("Authors cannot approve their own calls.");
    await tx.opportunityCall.update({
      where: { id: callId },
      data: { status: "APPROVED", reviewer: { connect: { id: actor.id } }, approvedAt: new Date() },
    });
    await auditCallAction(tx, actor.id, "CALL_APPROVED", callId);
  });
  return getAdminCall(callId);
}

export async function publishCall(callId: string) {
  const actor = await requireAdminPermission("calls", "publish");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      select: { authorId: true, reviewerId: true, approvedAt: true, status: true, projectId: true },
    });
    if (!current) notFound();
    if (current.status !== "APPROVED" || !current.approvedAt || !current.reviewerId) {
      conflict("Only independently reviewed and approved calls can be published.");
    }
    if (current.authorId === actor.id) conflict("Authors cannot publish their own calls.");
    if (current.authorId === current.reviewerId) {
      conflict("A call cannot be published without an independent reviewer.");
    }
    await assertCallProject(tx, current.projectId);
    const now = new Date();
    await tx.opportunityCall.update({
      where: { id: callId },
      data: {
        status: "PUBLISHED",
        publisher: { connect: { id: actor.id } },
        publishedAt: now,
        issuedAt: now,
      },
    });
    await auditCallAction(tx, actor.id, "CALL_PUBLISHED", callId);
  });
  return getAdminCall(callId);
}

export async function archiveCall(callId: string) {
  const actor = await requireAdminPermission("calls", "archive");
  const prisma = await prepareDatabase();
  await prisma.$transaction(async (tx) => {
    const current = await tx.opportunityCall.findUnique({
      where: { id: callId },
      select: { status: true },
    });
    if (!current) notFound();
    if (current.status !== "PUBLISHED") conflict("Only published calls can be archived.");
    await tx.opportunityCall.update({
      where: { id: callId },
      data: { status: "ARCHIVED", archivedAt: new Date() },
    });
    await auditCallAction(tx, actor.id, "CALL_ARCHIVED", callId);
  });
  return getAdminCall(callId);
}

export async function appendCallEvent(callId: string, input: unknown) {
  const actor = await requireAdminPermission("calls", "update");
  const parsed = callEventCreateSchema.parse(input);
  const prisma = await prepareDatabase();
  await prisma.$transaction((tx) => insertCallEvent(tx, actor, callId, parsed));
  return getAdminCall(callId);
}

export async function insertCallEvent(
  tx: Prisma.TransactionClient, actor: CallActor, callId: string,
  parsed: ReturnType<typeof callEventCreateSchema.parse>,
) {
  const current = await tx.opportunityCall.findUnique({
    where: { id: callId },
    select: { id: true, authorId: true, status: true, visibility: true },
  });
  if (!current) notFound();
  assertCallAuthorAccess(actor, current.authorId);
  if (current.visibility === "ALPHA_PLUS" && actor.role !== "OWNER") notFound();
  if (current.status !== "PUBLISHED") conflict("Live updates can be appended only to an issued call.");
  const event = await tx.opportunityCallEvent.create({
    data: {
      call: { connect: { id: callId } },
      eventType: parsed.eventType,
      body: parsed.body as Prisma.InputJsonValue,
      schemaVersion: 1,
      author: { connect: { id: actor.id } },
    },
    select: { id: true },
  });
  await auditCallAction(tx, actor.id, "CALL_EVENT_APPENDED", callId, {
    eventId: event.id,
    eventType: parsed.eventType,
  });
  return event.id;
}
