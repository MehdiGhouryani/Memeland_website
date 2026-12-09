import "server-only";

import { prepareDatabase } from "@/lib/prisma";
import { env } from "@/lib/env";
import { localizePathname, SUPPORTED_LOCALES, type SupportedLocale } from "@/lib/i18n/locales";
import {
  contentLocaleSchema,
  richTextDocumentSchema,
} from "./contracts";
import {
  projectCatalystsSchema,
  projectOpportunitySchema,
  projectRisksSchema,
} from "./project-contracts";
import {
  callEventTypeSchema,
  callInvalidationRuleSchema,
  callQuoteSymbolSchema,
  callTargetLevelSchema,
} from "./call-contracts";
import { positivePerformanceDecimalSchema } from "./performance-contracts";

export const SITEMAP_CHUNK_SIZE = 10_000;

export type SitemapPartitionGroup =
  | "articles-en"
  | "articles-fa"
  | "opportunities-en"
  | "opportunities-fa"
  | "calls";

export type SitemapPartition = {
  group: SitemapPartitionGroup;
  id: number;
  url: string;
};

export type SitemapEntry = {
  url: string;
  lastModified?: Date;
};

export function isSitemapPartitionGroup(value: string): value is SitemapPartitionGroup {
  return value === "articles-en" ||
    value === "articles-fa" ||
    value === "opportunities-en" ||
    value === "opportunities-fa" ||
    value === "calls";
}

const PUBLIC_CALL_WHERE = {
  status: "PUBLISHED" as const,
  visibility: "PUBLIC" as const,
  quoteSymbol: { not: "UNSPECIFIED" },
  invalidationRule: { not: "REVIEW REQUIRED: document the condition that invalidates this setup." },
  publishedAt: { not: null },
  issuedAt: { not: null },
  project: {
    is: {
      status: { not: "ARCHIVED" as const },
      opportunityType: "TOKEN" as const,
      translations: {
        some: { locale: "en", status: "PUBLISHED" as const, publishedAt: { not: null } },
      },
    },
  },
};

function absoluteLocalizedUrl(path: string, locale: SupportedLocale) {
  return new URL(localizePathname(path, locale), env.APP_URL).toString();
}

function maxDate(current: Date, candidate: Date | null | undefined) {
  return candidate && candidate.getTime() > current.getTime() ? candidate : current;
}

function isValidCallSummary(row: {
  entryMin: string;
  entryMax: string | null;
  quoteSymbol: string;
  invalidationRule: string;
  project: { symbol: string | null; chainId: string | null; contractAddress: string | null };
}) {
  const quoteSymbol = callQuoteSymbolSchema.safeParse(row.quoteSymbol);
  const invalidationRule = callInvalidationRuleSchema.safeParse(row.invalidationRule);
  const entryMin = positivePerformanceDecimalSchema.safeParse(row.entryMin);
  const entryMax = row.entryMax === null
    ? { success: true as const, data: null }
    : positivePerformanceDecimalSchema.safeParse(row.entryMax);
  return Boolean(
    quoteSymbol.success &&
    invalidationRule.success &&
    entryMin.success &&
    entryMax.success &&
    row.project.symbol &&
    row.project.chainId &&
    row.project.contractAddress,
  );
}

function isValidCallDetail(row: {
  entryMin: string;
  entryMax: string | null;
  invalidationPrice: string | null;
  quoteSymbol: string;
  invalidationRule: string;
  targetLevels: unknown;
  project: { symbol: string | null; chainId: string | null; contractAddress: string | null };
}) {
  if (!isValidCallSummary(row)) return false;
  const invalidation = row.invalidationPrice === null
    ? { success: true as const, data: null }
    : positivePerformanceDecimalSchema.safeParse(row.invalidationPrice);
  if (!invalidation.success || !Array.isArray(row.targetLevels) || row.targetLevels.length === 0) return false;
  return row.targetLevels.every((target) => callTargetLevelSchema.safeParse(target).success);
}

function pageCount(count: number) {
  return Math.ceil(count / SITEMAP_CHUNK_SIZE);
}

export async function getSitemapPartitions(): Promise<SitemapPartition[]> {
  const prisma = await prepareDatabase();
  const counts = await Promise.all([
    ...SUPPORTED_LOCALES.map((locale) => prisma.articleTranslation.count({
      where: {
        locale,
        status: "PUBLISHED",
        publishedAt: { not: null },
        category: { translations: { some: { locale } } },
      },
    })),
    ...SUPPORTED_LOCALES.map((locale) => prisma.projectTranslation.count({
      where: {
        locale,
        status: "PUBLISHED",
        publishedAt: { not: null },
        project: { is: { status: { not: "ARCHIVED" } } },
      },
    })),
    prisma.opportunityCall.count({ where: PUBLIC_CALL_WHERE }),
  ]);

  const groups: Array<{ group: SitemapPartitionGroup; count: number }> = [
    { group: "articles-en", count: counts[0] },
    { group: "articles-fa", count: counts[1] },
    { group: "opportunities-en", count: counts[2] },
    { group: "opportunities-fa", count: counts[3] },
    { group: "calls", count: counts[4] },
  ];

  return groups.flatMap(({ group, count }) =>
    Array.from({ length: pageCount(count) }, (_, id) => ({
      group,
      id,
      url: new URL(`/sitemaps/${group}/${id}.xml`, env.APP_URL).toString(),
    })),
  );
}

export async function getSitemapEntries(
  group: SitemapPartitionGroup,
  id: number,
): Promise<SitemapEntry[]> {
  if (!Number.isSafeInteger(id) || id < 0) return [];
  const prisma = await prepareDatabase();
  const skip = id * SITEMAP_CHUNK_SIZE;
  if (!Number.isSafeInteger(skip)) return [];

  if (group.startsWith("articles-")) {
    const locale = group.slice("articles-".length);
    const parsedLocale = contentLocaleSchema.safeParse(locale);
    if (!parsedLocale.success) return [];
    const rows = await prisma.articleTranslation.findMany({
      where: {
        locale: parsedLocale.data,
        status: "PUBLISHED",
        publishedAt: { not: null },
        category: { translations: { some: { locale: parsedLocale.data } } },
      },
      select: {
        slug: true,
        body: true,
        publishedAt: true,
        category: { select: { translations: { where: { locale: parsedLocale.data }, select: { label: true, slug: true } } } },
      },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip,
      take: SITEMAP_CHUNK_SIZE,
    });
    return rows.flatMap((row) => {
      if (!row.publishedAt || !row.category.translations[0] || !richTextDocumentSchema.safeParse(row.body).success) return [];
      return [{
        url: absoluteLocalizedUrl("/research/" + row.slug, parsedLocale.data),
        lastModified: row.publishedAt,
      }];
    });
  }

  if (group.startsWith("opportunities-")) {
    const locale = group.slice("opportunities-".length);
    const parsedLocale = contentLocaleSchema.safeParse(locale);
    if (!parsedLocale.success) return [];
    const rows = await prisma.projectTranslation.findMany({
      where: {
        locale: parsedLocale.data,
        status: "PUBLISHED",
        publishedAt: { not: null },
        project: { is: { status: { not: "ARCHIVED" } } },
      },
      select: {
        id: true,
        projectId: true,
        slug: true,
        publishedAt: true,
        risks: true,
        catalysts: true,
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
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip,
      take: SITEMAP_CHUNK_SIZE,
    });

    const eligible = rows.flatMap((row) => {
      if (!row.publishedAt) return [];
      const opportunity = projectOpportunitySchema.safeParse(row.project);
      const risks = projectRisksSchema.safeParse(row.risks);
      const catalysts = projectCatalystsSchema.safeParse(row.catalysts ?? []);
      if (!opportunity.success || !risks.success || !catalysts.success) return [];
      return [{
        id: row.id,
        projectId: row.projectId,
        slug: row.slug,
        publishedAt: row.publishedAt,
        isToken: opportunity.data.opportunityType === "TOKEN",
      }];
    });
    if (eligible.length === 0) return [];

    const projectIds = [...new Set(eligible.map((row) => row.projectId))];
    const updateLocales: SupportedLocale[] = parsedLocale.data === "fa" ? ["fa", "en"] : ["en"];
    const tokenProjectIds = [...new Set(eligible.filter((row) => row.isToken).map((row) => row.projectId))];

    const [updates, calls] = await Promise.all([
      projectIds.length === 0 ? Promise.resolve([]) : prisma.projectUpdateTranslation.findMany({
        where: {
          status: "PUBLISHED",
          publishedAt: { not: null },
          locale: { in: updateLocales },
          projectUpdate: {
            is: {
              projectId: { in: projectIds },
              project: { is: { status: { not: "ARCHIVED" } } },
            },
          },
        },
        select: {
          projectUpdateId: true,
          locale: true,
          body: true,
          publishedAt: true,
          projectUpdate: { select: { projectId: true } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      }),
      tokenProjectIds.length === 0 ? Promise.resolve([]) : prisma.opportunityCall.findMany({
        where: {
          projectId: { in: tokenProjectIds },
          ...PUBLIC_CALL_WHERE,
        },
        select: {
          projectId: true,
          publishedAt: true,
          entryMin: true,
          entryMax: true,
          quoteSymbol: true,
          invalidationRule: true,
          project: { select: { symbol: true, chainId: true, contractAddress: true } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      }),
    ]);

    const updateTranslations = new Map<string, typeof updates>();
    for (const update of updates) {
      const current = updateTranslations.get(update.projectUpdateId) ?? [];
      current.push(update);
      updateTranslations.set(update.projectUpdateId, current);
    }

    const latestUpdateByProject = new Map<string, Date>();
    for (const translations of updateTranslations.values()) {
      const selected = translations.find((translation) => translation.locale === parsedLocale.data)
        ?? (parsedLocale.data === "fa" ? translations.find((translation) => translation.locale === "en") : undefined);
      if (!selected?.publishedAt || !richTextDocumentSchema.safeParse(selected.body).success) continue;
      const projectId = selected.projectUpdate.projectId;
      latestUpdateByProject.set(projectId, maxDate(
        latestUpdateByProject.get(projectId) ?? new Date(0),
        selected.publishedAt,
      ));
    }

    const latestCallsByProject = new Map<string, Date>();
    const displayedCallCount = new Map<string, number>();
    for (const call of calls) {
      const count = displayedCallCount.get(call.projectId) ?? 0;
      if (count >= 6) continue;
      displayedCallCount.set(call.projectId, count + 1);
      if (!call.publishedAt || !isValidCallSummary(call)) continue;
      latestCallsByProject.set(call.projectId, maxDate(
        latestCallsByProject.get(call.projectId) ?? new Date(0),
        call.publishedAt,
      ));
    }

    return eligible.map((row) => {
      let lastModified = row.publishedAt;
      lastModified = maxDate(lastModified, latestUpdateByProject.get(row.projectId));
      lastModified = maxDate(lastModified, latestCallsByProject.get(row.projectId));
      return {
        url: absoluteLocalizedUrl("/projects/" + row.slug, parsedLocale.data),
        lastModified,
      };
    });
  }

  if (group === "calls") {
    const rows = await prisma.opportunityCall.findMany({
      where: PUBLIC_CALL_WHERE,
      select: {
        slug: true,
        publishedAt: true,
        entryMin: true,
        entryMax: true,
        invalidationPrice: true,
        quoteSymbol: true,
        invalidationRule: true,
        targetLevels: true,
        project: { select: { symbol: true, chainId: true, contractAddress: true } },
        events: {
          orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
          take: 10,
          select: { eventType: true, body: true, occurredAt: true },
        },
      },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip,
      take: SITEMAP_CHUNK_SIZE,
    });
    return rows.flatMap((row) => {
      if (!row.publishedAt || !isValidCallDetail(row)) return [];
      let lastModified = row.publishedAt;
      for (const event of row.events) {
        if (!event.occurredAt || !callEventTypeSchema.safeParse(event.eventType).success || !richTextDocumentSchema.safeParse(event.body).success) continue;
        lastModified = maxDate(lastModified, event.occurredAt);
        break;
      }
      return [{
        url: absoluteLocalizedUrl("/calls/" + row.slug, "en"),
        lastModified,
      }];
    });
  }

  return [];
}

export async function getSitemapDirectoryLastModified() {
  const prisma = await prepareDatabase();

  const [articleLocales, projectLocales, updateLocales, latestCalls] = await Promise.all([
    Promise.all(SUPPORTED_LOCALES.map(async (locale) => {
      const latest = await prisma.articleTranslation.findFirst({
        where: {
          locale,
          status: "PUBLISHED",
          publishedAt: { not: null },
          category: { translations: { some: { locale } } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        select: { publishedAt: true },
      });
      return [locale, latest?.publishedAt ?? undefined] as const;
    })),
    Promise.all(SUPPORTED_LOCALES.map(async (locale) => {
      const candidates = await prisma.projectTranslation.findMany({
        where: {
          locale,
          status: "PUBLISHED",
          publishedAt: { not: null },
          project: { is: { status: { not: "ARCHIVED" } } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take: 100,
        select: {
          publishedAt: true,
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
      const latest = candidates.find((row) =>
        row.publishedAt && projectOpportunitySchema.safeParse(row.project).success
      );
      return [locale, latest?.publishedAt ?? undefined] as const;
    })),
    Promise.all(SUPPORTED_LOCALES.map(async (locale) => {
      const candidates = await prisma.projectUpdateTranslation.findMany({
        where: {
          locale,
          status: "PUBLISHED",
          publishedAt: { not: null },
          projectUpdate: {
            is: {
              project: {
                is: {
                  status: { not: "ARCHIVED" },
                  translations: {
                    some: { locale, status: "PUBLISHED", publishedAt: { not: null } },
                  },
                },
              },
            },
          },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take: 100,
        select: { publishedAt: true, body: true },
      });
      const latest = candidates.find((row) =>
        row.publishedAt && richTextDocumentSchema.safeParse(row.body).success
      );
      return [locale, latest?.publishedAt ?? undefined] as const;
    })),
    prisma.opportunityCall.findMany({
      where: PUBLIC_CALL_WHERE,
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      take: 100,
      select: {
        publishedAt: true,
        entryMin: true,
        entryMax: true,
        quoteSymbol: true,
        invalidationRule: true,
        project: { select: { symbol: true, chainId: true, contractAddress: true } },
      },
    }),
  ]);

  const latestCall = latestCalls.find((row) =>
    row.publishedAt && isValidCallSummary(row)
  );

  return {
    articles: Object.fromEntries(articleLocales) as Partial<Record<SupportedLocale, Date>>,
    projects: Object.fromEntries(projectLocales) as Partial<Record<SupportedLocale, Date>>,
    updates: Object.fromEntries(updateLocales) as Partial<Record<SupportedLocale, Date>>,
    market: latestCall?.publishedAt ?? undefined,
  };
}

