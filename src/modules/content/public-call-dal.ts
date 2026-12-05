import "server-only";

import { cache } from "react";
import { prepareDatabase } from "@/lib/prisma";
import { requireAlphaPlusMember } from "@/lib/member-session";
import {
  publicSourceUrlSchema,
  richTextDocumentSchema,
  type RichTextDocument,
} from "./contracts";
import {
  callEventTypeSchema,
  callInvalidationRuleSchema,
  callQuoteSymbolSchema,
  callTargetLevelSchema,
  publicCallListQuerySchema,
  publicCallSlugQuerySchema,
  publicCallsForOpportunityQuerySchema,
  type CallTargetLevel,
} from "./call-contracts";
import { positivePerformanceDecimalSchema } from "./performance-contracts";

export type PublicCallSource = {
  title: string;
  publisher: string | null;
  canonicalUrl: string;
  publishedAt: string | null;
};

export type PublicCallEvent = {
  eventType: string;
  body: RichTextDocument;
  occurredAt: string;
  author: { displayName: string };
};

export type PublicCallSummary = {
  slug: string;
  setupNumber: number;
  title: string;
  deliveryType: "COMMUNITY_CALL" | "PERSONAL_ANALYSIS";
  horizon: "SHORT_TERM" | "MID_TERM";
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "EXTREME";
  entryMin: string;
  entryMax: string | null;
  quoteSymbol: string;
  publishedAt: string;
  issuedAt: string;
  opportunity: {
    name: string;
    slug: string | null;
    symbol: string;
    chainId: string;
    contractAddress: string;
  };
};

export type PublicCallDetail = PublicCallSummary & {
  thesis: string;
  targetLevels: CallTargetLevel[];
  invalidationPrice: string | null;
  invalidationRule: string;
  sources: PublicCallSource[];
  events: PublicCallEvent[];
  author: { displayName: string };
};

export type PublicCallPage = {
  items: PublicCallSummary[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

function toPublicCallSources(relations: Array<{
  sourceReference: {
    title: string;
    publisher: string | null;
    canonicalUrl: string;
    publishedAt: Date | null;
  };
}>): PublicCallSource[] {
  return relations.flatMap(({ sourceReference }) => {
    const url = publicSourceUrlSchema.safeParse(sourceReference.canonicalUrl);
    if (!url.success) return [];
    return [{
      title: sourceReference.title,
      publisher: sourceReference.publisher,
      canonicalUrl: url.data,
      publishedAt: sourceReference.publishedAt?.toISOString() ?? null,
    }];
  }).sort((a, b) => a.title.localeCompare(b.title, "en"));
}

const loadPublishedCallSummaries = cache(async (
  visibility: "PUBLIC" | "ALPHA_PLUS",
  page: number,
  pageSize: number,
  symbol: string | null,
  horizon: "SHORT_TERM" | "MID_TERM" | null,
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "EXTREME" | null,
): Promise<PublicCallPage> => {
  const prisma = await prepareDatabase();
  const rows = await prisma.opportunityCall.findMany({
    where: {
      status: "PUBLISHED",
      visibility,
      ...(horizon ? { horizon } : {}),
      ...(riskLevel ? { riskLevel } : {}),
      quoteSymbol: { not: "UNSPECIFIED" },
      invalidationRule: { not: "REVIEW REQUIRED: document the condition that invalidates this setup." },
      publishedAt: { not: null },
      issuedAt: { not: null },
      project: {
        is: {
          status: { not: "ARCHIVED" },
          opportunityType: "TOKEN",
          ...(symbol ? { symbol } : {}),
          translations: {
            some: { locale: "en", status: "PUBLISHED", publishedAt: { not: null } },
          },
        },
      },
    },
    select: {
      slug: true,
      setupNumber: true,
      title: true,
      deliveryType: true,
      horizon: true,
      riskLevel: true,
      entryMin: true,
      entryMax: true,
      quoteSymbol: true,
      invalidationRule: true,
      publishedAt: true,
      issuedAt: true,
      project: {
        select: {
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
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize + 1,
  });

  const hasMore = rows.length > pageSize;
  const items = rows.slice(0, pageSize).flatMap((row) => {
    if (!row.publishedAt || !row.issuedAt) return [];
    const quoteSymbol = callQuoteSymbolSchema.safeParse(row.quoteSymbol);
    const invalidationRule = callInvalidationRuleSchema.safeParse(row.invalidationRule);
    const entryMin = positivePerformanceDecimalSchema.safeParse(row.entryMin);
    const entryMax = row.entryMax === null
      ? { success: true as const, data: null }
      : positivePerformanceDecimalSchema.safeParse(row.entryMax);
    const project = row.project;
    if (!quoteSymbol.success || !invalidationRule.success ||
      !entryMin.success || !entryMax.success ||
      !project.symbol || !project.chainId || !project.contractAddress) return [];
    const translation = project.translations[0] ?? null;

    return [{
      slug: row.slug,
      setupNumber: row.setupNumber,
      title: row.title,
      deliveryType: row.deliveryType,
      horizon: row.horizon,
      riskLevel: row.riskLevel,
      entryMin: entryMin.data,
      entryMax: entryMax.data,
      quoteSymbol: quoteSymbol.data,
      publishedAt: row.publishedAt.toISOString(),
      issuedAt: row.issuedAt.toISOString(),
      opportunity: {
        name: translation?.name ?? project.symbol,
        slug: translation?.slug ?? null,
        symbol: project.symbol,
        chainId: project.chainId,
        contractAddress: project.contractAddress,
      },
    }];
  });
  return { items, page, pageSize, hasMore };
});

export async function getPublishedCallSummaries(input: unknown = {}): Promise<PublicCallPage> {
  const query = publicCallListQuerySchema.parse(input);
  return loadPublishedCallSummaries(
    "PUBLIC",
    query.page,
    query.pageSize,
    query.symbol ?? null,
    query.horizon ?? null,
    query.riskLevel ?? null,
  );
}

export async function getAlphaPlusCallSummaries(input: unknown = {}): Promise<PublicCallPage> {
  await requireAlphaPlusMember();
  const query = publicCallListQuerySchema.parse(input);
  return loadPublishedCallSummaries(
    "ALPHA_PLUS",
    query.page,
    query.pageSize,
    query.symbol ?? null,
    query.horizon ?? null,
    query.riskLevel ?? null,
  );
}

const loadPublishedCallsForOpportunity = cache(async (
  projectId: string,
  limit: number,
): Promise<PublicCallSummary[]> => {
  const prisma = await prepareDatabase();
  const rows = await prisma.opportunityCall.findMany({
    where: {
      projectId,
      status: "PUBLISHED",
      visibility: "PUBLIC",
      quoteSymbol: { not: "UNSPECIFIED" },
      invalidationRule: { not: "REVIEW REQUIRED: document the condition that invalidates this setup." },
      publishedAt: { not: null },
      issuedAt: { not: null },
      project: {
        is: {
          status: { not: "ARCHIVED" },
          opportunityType: "TOKEN",
          translations: {
            some: { locale: "en", status: "PUBLISHED", publishedAt: { not: null } },
          },
        },
      },
    },
    select: {
      slug: true,
      setupNumber: true,
      title: true,
      deliveryType: true,
      horizon: true,
      riskLevel: true,
      entryMin: true,
      entryMax: true,
      quoteSymbol: true,
      invalidationRule: true,
      publishedAt: true,
      issuedAt: true,
      project: {
        select: {
          symbol: true,
          chainId: true,
          contractAddress: true,
          translations: {
            where: { locale: "en", status: "PUBLISHED", publishedAt: { not: null } },
            select: { name: true, slug: true },
            take: 1,
          },
        },
      },
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: limit,
  });

  return rows.flatMap((row) => {
    if (!row.publishedAt || !row.issuedAt) return [];
    const quoteSymbol = callQuoteSymbolSchema.safeParse(row.quoteSymbol);
    const invalidationRule = callInvalidationRuleSchema.safeParse(row.invalidationRule);
    const entryMin = positivePerformanceDecimalSchema.safeParse(row.entryMin);
    const entryMax = row.entryMax === null
      ? { success: true as const, data: null }
      : positivePerformanceDecimalSchema.safeParse(row.entryMax);
    const project = row.project;
    if (!quoteSymbol.success || !invalidationRule.success ||
      !entryMin.success || !entryMax.success ||
      !project.symbol || !project.chainId || !project.contractAddress) return [];
    const translation = project.translations[0] ?? null;
    return [{
      slug: row.slug,
      setupNumber: row.setupNumber,
      title: row.title,
      deliveryType: row.deliveryType,
      horizon: row.horizon,
      riskLevel: row.riskLevel,
      entryMin: entryMin.data,
      entryMax: entryMax.data,
      quoteSymbol: quoteSymbol.data,
      publishedAt: row.publishedAt.toISOString(),
      issuedAt: row.issuedAt.toISOString(),
      opportunity: {
        name: translation?.name ?? project.symbol,
        slug: translation?.slug ?? null,
        symbol: project.symbol,
        chainId: project.chainId,
        contractAddress: project.contractAddress,
      },
    }];
  });
});

export async function getPublishedCallsForOpportunity(input: unknown): Promise<PublicCallSummary[]> {
  const query = publicCallsForOpportunityQuerySchema.parse(input);
  return loadPublishedCallsForOpportunity(query.projectId, query.limit);
}

const loadPublishedCallDetail = cache(async (slug: string, visibility: "PUBLIC" | "ALPHA_PLUS"): Promise<PublicCallDetail | null> => {
  const prisma = await prepareDatabase();
  const row = await prisma.opportunityCall.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      visibility,
      quoteSymbol: { not: "UNSPECIFIED" },
      invalidationRule: { not: "REVIEW REQUIRED: document the condition that invalidates this setup." },
      publishedAt: { not: null },
      issuedAt: { not: null },
      project: {
        is: {
          status: { not: "ARCHIVED" },
          opportunityType: "TOKEN",
          translations: {
            some: { locale: "en", status: "PUBLISHED", publishedAt: { not: null } },
          },
        },
      },
    },
    select: {
      slug: true,
      setupNumber: true,
      title: true,
      thesis: true,
      deliveryType: true,
      horizon: true,
      riskLevel: true,
      entryMin: true,
      entryMax: true,
      quoteSymbol: true,
      targetLevels: true,
      invalidationPrice: true,
      invalidationRule: true,
      publishedAt: true,
      issuedAt: true,
      author: { select: { displayName: true } },
      project: {
        select: {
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
      sources: {
        select: {
          sourceReference: {
            select: { title: true, publisher: true, canonicalUrl: true, publishedAt: true },
          },
        },
      },
      events: {
        orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
        select: {
          eventType: true,
          body: true,
          occurredAt: true,
          author: { select: { displayName: true } },
        },
      },
    },
  });
  if (!row?.publishedAt || !row.issuedAt) return null;
  const project = row.project;
  if (!project.symbol || !project.chainId || !project.contractAddress) return null;
  const quoteSymbol = callQuoteSymbolSchema.safeParse(row.quoteSymbol);
  const invalidationRule = callInvalidationRuleSchema.safeParse(row.invalidationRule);
  const entryMin = positivePerformanceDecimalSchema.safeParse(row.entryMin);
  const entryMax = row.entryMax === null
    ? { success: true as const, data: null }
    : positivePerformanceDecimalSchema.safeParse(row.entryMax);
  const invalidation = row.invalidationPrice === null
    ? { success: true as const, data: null }
    : positivePerformanceDecimalSchema.safeParse(row.invalidationPrice);
  const targetLevels: CallTargetLevel[] = [];
  if (Array.isArray(row.targetLevels)) {
    for (const target of row.targetLevels) {
      const parsedTarget = callTargetLevelSchema.safeParse(target);
      if (!parsedTarget.success) return null;
      targetLevels.push(parsedTarget.data);
    }
  }
  if (!quoteSymbol.success || !invalidationRule.success || !entryMin.success || !entryMax.success || !invalidation.success || targetLevels.length === 0) return null;

  const events = row.events.flatMap((event) => {
    const eventType = callEventTypeSchema.safeParse(event.eventType);
    const body = richTextDocumentSchema.safeParse(event.body);
    if (!eventType.success || !body.success) return [];
    return [{
      eventType: eventType.data,
      body: body.data,
      occurredAt: event.occurredAt.toISOString(),
      author: event.author,
    }];
  });
  const translation = project.translations[0] ?? null;

  return {
    slug: row.slug,
    setupNumber: row.setupNumber,
    title: row.title,
    thesis: row.thesis,
    deliveryType: row.deliveryType,
    horizon: row.horizon,
    riskLevel: row.riskLevel,
    entryMin: entryMin.data,
    entryMax: entryMax.data,
    quoteSymbol: quoteSymbol.data,
    targetLevels,
    invalidationPrice: invalidation.data,
    invalidationRule: invalidationRule.data,
    publishedAt: row.publishedAt.toISOString(),
    issuedAt: row.issuedAt.toISOString(),
    opportunity: {
      name: translation?.name ?? project.symbol,
      slug: translation?.slug ?? null,
      symbol: project.symbol,
      chainId: project.chainId,
      contractAddress: project.contractAddress,
    },
    sources: toPublicCallSources(row.sources),
    events,
    author: row.author,
  };
});

export async function getPublishedCallDetail(input: unknown): Promise<PublicCallDetail | null> {
  const query = publicCallSlugQuerySchema.parse(input);
  return loadPublishedCallDetail(query.slug, "PUBLIC");
}

export async function getAlphaPlusCallDetail(input: unknown): Promise<PublicCallDetail | null> {
  await requireAlphaPlusMember();
  const query = publicCallSlugQuerySchema.parse(input);
  return loadPublishedCallDetail(query.slug, "ALPHA_PLUS");
}
