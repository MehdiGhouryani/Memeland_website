import "server-only";

import { cache } from "react";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { prepareDatabase } from "@/lib/prisma";
import {
  publicContentListQuerySchema,
  publicContentSlugQuerySchema,
  publicSourceUrlSchema,
  richTextDocumentSchema,
  type RichTextDocument,
} from "./contracts";

export type PublicSourceSummary = {
  title: string;
  publisher: string | null;
  canonicalUrl: string;
  publishedAt: string | null;
  retrievedAt: string;
};

export type PublicArticleSummary = {
  slug: string;
  locale: SupportedLocale;
  title: string;
  excerpt: string;
  featured: boolean;
  publishedAt: string;
  category: { label: string; slug: string } | null;
  sources: PublicSourceSummary[];
};

export type PublicArticleDetail = PublicArticleSummary & {
  body: RichTextDocument;
  seoTitle: string | null;
  seoDescription: string | null;
  author: { displayName: string };
};

export type PublicProjectSummary = {
  slug: string;
  locale: SupportedLocale;
  name: string;
  summary: string;
  publishedAt: string;
  sources: PublicSourceSummary[];
};

export type PublicContentPage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

type SourceRecord = {
  title: string;
  publisher: string | null;
  canonicalUrl: string;
  publishedAt: Date | null;
  retrievedAt: Date;
};

function toPublicSources(
  relations: ReadonlyArray<{ sourceReference: SourceRecord }>,
  locale: SupportedLocale,
): PublicSourceSummary[] {
  return relations
    .flatMap(({ sourceReference }) => {
      const url = publicSourceUrlSchema.safeParse(sourceReference.canonicalUrl);
      if (!url.success) return [];

      return [{
        title: sourceReference.title,
        publisher: sourceReference.publisher,
        canonicalUrl: url.data,
        publishedAt: sourceReference.publishedAt?.toISOString() ?? null,
        retrievedAt: sourceReference.retrievedAt.toISOString(),
      }];
    })
    .sort((a, b) => a.title.localeCompare(b.title, locale));
}

const loadPublishedArticleSummaries = cache(
  async (
    locale: SupportedLocale,
    page: number,
    pageSize: number,
  ): Promise<PublicContentPage<PublicArticleSummary>> => {
    const prisma = await prepareDatabase();
    const rows = await prisma.articleTranslation.findMany({
      where: {
        locale,
        status: "PUBLISHED",
        publishedAt: { not: null },
        category: {
          translations: { some: { locale } },
        },
      },
      select: {
        slug: true,
        locale: true,
        title: true,
        excerpt: true,
        publishedAt: true,
        article: {
          select: { featured: true },
        },
        category: {
          select: {
            translations: {
              where: { locale },
              select: { label: true, slug: true },
            },
          },
        },
        sources: {
          select: {
            sourceReference: {
              select: {
                title: true,
                publisher: true,
                canonicalUrl: true,
                publishedAt: true,
                retrievedAt: true,
              },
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
      if (!row.publishedAt) return [];

      const category = row.category.translations[0] ?? null;
      const sources = toPublicSources(row.sources, locale);

      return [{
        slug: row.slug,
        locale: row.locale as SupportedLocale,
        title: row.title,
        excerpt: row.excerpt,
        featured: row.article.featured,
        publishedAt: row.publishedAt.toISOString(),
        category: category
          ? { label: category.label, slug: category.slug }
          : null,
        sources,
      }];
    });

    return { items, page, pageSize, hasMore };
  },
);

const loadPublishedProjectSummaries = cache(
  async (
    locale: SupportedLocale,
    page: number,
    pageSize: number,
  ): Promise<PublicContentPage<PublicProjectSummary>> => {
    const prisma = await prepareDatabase();
    const rows = await prisma.projectTranslation.findMany({
      where: {
        locale,
        status: "PUBLISHED",
        publishedAt: { not: null },
        project: {
          is: { status: { not: "ARCHIVED" } },
        },
      },
      select: {
        slug: true,
        locale: true,
        name: true,
        summary: true,
        publishedAt: true,
        sources: {
          select: {
            sourceReference: {
              select: {
                title: true,
                publisher: true,
                canonicalUrl: true,
                publishedAt: true,
                retrievedAt: true,
              },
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
      if (!row.publishedAt) return [];

      const sources = toPublicSources(row.sources, locale);

      return [{
        slug: row.slug,
        locale: row.locale as SupportedLocale,
        name: row.name,
        summary: row.summary,
        publishedAt: row.publishedAt.toISOString(),
        sources,
      }];
    });

    return { items, page, pageSize, hasMore };
  },
);

export async function getPublishedArticleSummaries(
  input: unknown = {},
): Promise<PublicContentPage<PublicArticleSummary>> {
  const query = publicContentListQuerySchema.parse(input);
  return loadPublishedArticleSummaries(
    query.locale,
    query.page,
    query.pageSize,
  );
}

export async function getPublishedProjectSummaries(
  input: unknown = {},
): Promise<PublicContentPage<PublicProjectSummary>> {
  const query = publicContentListQuerySchema.parse(input);
  return loadPublishedProjectSummaries(
    query.locale,
    query.page,
    query.pageSize,
  );
}


const loadPublishedArticleDetail = cache(
  async (locale: SupportedLocale, slug: string): Promise<PublicArticleDetail | null> => {
    const prisma = await prepareDatabase();
    const row = await prisma.articleTranslation.findFirst({
      where: {
        locale,
        slug,
        status: "PUBLISHED",
        publishedAt: { not: null },
        category: {
          translations: { some: { locale } },
        },
      },
      select: {
        slug: true,
        locale: true,
        title: true,
        excerpt: true,
        body: true,
        seoTitle: true,
        seoDescription: true,
        publishedAt: true,
        article: {
          select: { featured: true },
        },
        author: {
          select: { displayName: true },
        },
        category: {
          select: {
            translations: {
              where: { locale },
              select: { label: true, slug: true },
            },
          },
        },
        sources: {
          select: {
            sourceReference: {
              select: {
                title: true,
                publisher: true,
                canonicalUrl: true,
                publishedAt: true,
                retrievedAt: true,
              },
            },
          },
        },
      },
    });

    if (!row?.publishedAt) return null;

    const body = richTextDocumentSchema.safeParse(row.body);
    if (!body.success) return null;

    const category = row.category.translations[0] ?? null;
    return {
      slug: row.slug,
      locale: row.locale as SupportedLocale,
      title: row.title,
      excerpt: row.excerpt,
      featured: row.article.featured,
      publishedAt: row.publishedAt.toISOString(),
      category: category
        ? { label: category.label, slug: category.slug }
        : null,
      sources: toPublicSources(row.sources, locale),
      body: body.data,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      author: { displayName: row.author.displayName },
    };
  },
);

export async function getPublishedArticleDetail(
  input: unknown,
): Promise<PublicArticleDetail | null> {
  const query = publicContentSlugQuerySchema.parse(input);
  return loadPublishedArticleDetail(query.locale, query.slug);
}
