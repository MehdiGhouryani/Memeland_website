import "server-only";

import { cache } from "react";
import type { PublishedLocaleSlug, SupportedLocale } from "@/lib/i18n/locales";
import { prepareDatabase } from "@/lib/prisma";
import {
  contentLocaleSchema,
  publicContentListQuerySchema,
  publicContentSlugQuerySchema,
  publicSourceUrlSchema,
  richTextDocumentSchema,
  type RichTextDocument,
} from "./contracts";
import { projectCatalystsSchema, projectOpportunitySchema, projectRisksSchema, publicOpportunityListQuerySchema, publicProjectUpdateListQuerySchema, type OpportunityType, type ProjectOpportunity } from "./project-contracts";

type PublicSourceSummary = {
  title: string;
  publisher: string | null;
  canonicalUrl: string;
  publishedAt: string | null;
  retrievedAt: string;
};

type PublicArticleSummary = {
  slug: string;
  locale: SupportedLocale;
  title: string;
  excerpt: string;
  featured: boolean;
  publishedAt: string;
  category: { label: string; slug: string } | null;
  sources: PublicSourceSummary[];
};

type PublicArticleDetail = PublicArticleSummary & {
  body: RichTextDocument;
  seoTitle: string | null;
  seoDescription: string | null;
  author: { displayName: string };
  publishedTranslations: PublishedLocaleSlug[];
};

type PublicProjectSummary = {
  slug: string;
  locale: SupportedLocale;
  name: string;
  summary: string;
  publishedAt: string;
  sources: PublicSourceSummary[];
  opportunity: Pick<ProjectOpportunity, "opportunityType" | "symbol" | "chainId" | "contractAddress">;
};

type PublicContentPage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

type PublicProjectUpdate = {
  id: string;
  locale: SupportedLocale;
  title: string;
  body: RichTextDocument;
  publishedAt: string;
  author: { displayName: string };
  sources: PublicSourceSummary[];
};

type PublicProjectUpdateSummary = PublicProjectUpdate & {
  project: {
    slug: string;
    name: string;
    opportunityType: OpportunityType;
    symbol: string | null;
    chainId: string | null;
  };
};

type PublicProjectDetail = PublicProjectSummary & {
  projectId: string;
  opportunity: ProjectOpportunity;
  thesis: string;
  risks: string[];
  catalysts: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  author: { displayName: string };
  updates: PublicProjectUpdate[];
  publishedTranslations: PublishedLocaleSlug[];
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
          select: {
            featured: true,
            translations: {
              where: { status: "PUBLISHED", publishedAt: { not: null } },
              select: {
                locale: true,
                slug: true,
                body: true,
                category: {
                  select: {
                    translations: { select: { locale: true } },
                  },
                },
              },
            },
          },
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
    opportunityType: OpportunityType | null,
    symbol: string | null,
  ): Promise<PublicContentPage<PublicProjectSummary>> => {
    const prisma = await prepareDatabase();
    const rows = await prisma.projectTranslation.findMany({
      where: {
        locale,
        status: "PUBLISHED",
        publishedAt: { not: null },
        project: {
          is: {
            status: { not: "ARCHIVED" },
            ...(opportunityType ? { opportunityType } : {}),
            ...(symbol ? { symbol } : {}),
          },
        },
      },
      select: {
        slug: true,
        locale: true,
        name: true,
        summary: true,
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
      const opportunity = projectOpportunitySchema.safeParse(row.project);
      if (!opportunity.success) return [];

      const sources = toPublicSources(row.sources, locale);

      return [{
        slug: row.slug,
        locale: row.locale as SupportedLocale,
        name: row.name,
        summary: row.summary,
        publishedAt: row.publishedAt.toISOString(),
        sources,
        opportunity: {
          opportunityType: opportunity.data.opportunityType,
          symbol: opportunity.data.symbol,
          chainId: opportunity.data.chainId,
          contractAddress: opportunity.data.contractAddress,
        },
      }];
    });

    return { items, page, pageSize, hasMore };
  },
);

export async function getPublishedArticleSummaries(
  input: unknown = {},
): Promise<PublicContentPage<PublicArticleSummary>> {
  const query = publicContentListQuerySchema.parse(input);
  const page = await loadPublishedArticleSummaries(query.locale, query.page, query.pageSize);
  if (page.items.length === 0 && query.locale !== "en") {
    return loadPublishedArticleSummaries("en", query.page, query.pageSize);
  }
  return page;
}

export async function getPublishedProjectSummaries(
  input: unknown = {},
): Promise<PublicContentPage<PublicProjectSummary>> {
  const query = publicOpportunityListQuerySchema.parse(input);
  const page = await loadPublishedProjectSummaries(
    query.locale,
    query.page,
    query.pageSize,
    query.opportunityType ?? null,
    query.symbol ?? null,
  );
  if (page.items.length === 0 && query.locale !== "en") {
    return loadPublishedProjectSummaries(
      "en",
      query.page,
      query.pageSize,
      query.opportunityType ?? null,
      query.symbol ?? null,
    );
  }
  return page;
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
          select: {
            featured: true,
            translations: {
              where: { status: "PUBLISHED", publishedAt: { not: null } },
              select: {
                locale: true,
                slug: true,
                body: true,
                category: {
                  select: {
                    translations: { select: { locale: true } },
                  },
                },
              },
            },
          },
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
      publishedTranslations: row.article.translations.flatMap((translation) => {
        const locale = contentLocaleSchema.safeParse(translation.locale);
        if (!locale.success) return [];
        const categoryIsLocalized = translation.category.translations.some(
          (categoryTranslation) => categoryTranslation.locale === locale.data,
        );
        if (!categoryIsLocalized || !richTextDocumentSchema.safeParse(translation.body).success) return [];
        return [{ locale: locale.data, slug: translation.slug }];
      }),
    };
  },
);

export async function getPublishedArticleDetail(
  input: unknown,
): Promise<PublicArticleDetail | null> {
  const query = publicContentSlugQuerySchema.parse(input);
  const article = await loadPublishedArticleDetail(query.locale, query.slug);
  if (!article && query.locale !== "en") return loadPublishedArticleDetail("en", query.slug);
  return article;
}


const loadPublishedProjectDetail = cache(
  async (locale: SupportedLocale, slug: string): Promise<PublicProjectDetail | null> => {
    const prisma = await prepareDatabase();
    const updateLocales: SupportedLocale[] = locale === "fa" ? ["fa", "en"] : ["en"];
    const row = await prisma.projectTranslation.findFirst({
      where: {
        locale,
        slug,
        status: "PUBLISHED",
        publishedAt: { not: null },
        project: { is: { status: { not: "ARCHIVED" } } },
      },
      select: {
        projectId: true,
        slug: true,
        locale: true,
        name: true,
        summary: true,
        thesis: true,
        risks: true,
        catalysts: true,
        seoTitle: true,
        seoDescription: true,
        publishedAt: true,
        author: { select: { displayName: true } },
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
            translations: {
              where: { status: "PUBLISHED", publishedAt: { not: null } },
              select: { locale: true, slug: true },
            },
            updates: {
              where: {
                translations: {
                  some: { locale: { in: updateLocales }, status: "PUBLISHED", publishedAt: { not: null } },
                },
              },
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
              select: {
                translations: {
                  where: { locale: { in: updateLocales }, status: "PUBLISHED", publishedAt: { not: null } },
                  select: {
                    id: true,
                    locale: true,
                    title: true,
                    body: true,
                    publishedAt: true,
                    author: { select: { displayName: true } },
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
                },
              },
            },
          },
        },
      },
    });

    if (!row?.publishedAt) return null;
    const risks = projectRisksSchema.safeParse(row.risks);
    const catalysts = projectCatalystsSchema.safeParse(row.catalysts ?? []);
    const opportunity = projectOpportunitySchema.safeParse({
      opportunityType: row.project.opportunityType,
      symbol: row.project.symbol,
      chainId: row.project.chainId,
      contractAddress: row.project.contractAddress,
      dexUrl: row.project.dexUrl,
      websiteUrl: row.project.websiteUrl,
      twitterUrl: row.project.twitterUrl,
      telegramUrl: row.project.telegramUrl,
    });
    if (!risks.success || !catalysts.success || !opportunity.success) return null;

    const updates = row.project.updates.flatMap((update) => {
      const translation = update.translations.find((item) => item.locale === locale)
        ?? update.translations.find((item) => item.locale === "en");
      if (!translation?.publishedAt) return [];
      const body = richTextDocumentSchema.safeParse(translation.body);
      if (!body.success) return [];
      return [{
        id: translation.id,
        locale: translation.locale as SupportedLocale,
        title: translation.title,
        body: body.data,
        publishedAt: translation.publishedAt.toISOString(),
        author: translation.author,
        sources: toPublicSources(translation.sources, translation.locale as SupportedLocale),
      }];
    });

    return {
      projectId: row.projectId,
      slug: row.slug,
      locale: row.locale as SupportedLocale,
      name: row.name,
      summary: row.summary,
      publishedAt: row.publishedAt.toISOString(),
      sources: toPublicSources(row.sources, locale),
      opportunity: opportunity.data,
      thesis: row.thesis,
      risks: risks.data,
      catalysts: catalysts.data,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      author: row.author,
      updates,
      publishedTranslations: row.project.translations.flatMap((translation) => {
        const locale = contentLocaleSchema.safeParse(translation.locale);
        return locale.success ? [{ locale: locale.data, slug: translation.slug }] : [];
      }),
    };
  },
);

export async function getPublishedProjectDetail(
  input: unknown,
): Promise<PublicProjectDetail | null> {
  const query = publicContentSlugQuerySchema.parse(input);
  const project = await loadPublishedProjectDetail(query.locale, query.slug);
  if (!project && query.locale !== "en") return loadPublishedProjectDetail("en", query.slug);
  return project;
}


const loadPublishedProjectUpdateSummaries = cache(
  async (
    locale: SupportedLocale,
    page: number,
    pageSize: number,
    search: string | null,
  ): Promise<PublicContentPage<PublicProjectUpdateSummary>> => {
    const prisma = await prepareDatabase();
    const rows = await prisma.projectUpdateTranslation.findMany({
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
                ...(search ? {
                  OR: [
                    { symbol: { contains: search.toUpperCase() } },
                    {
                      translations: {
                        some: {
                          locale,
                          status: "PUBLISHED",
                          publishedAt: { not: null },
                          OR: [
                            { name: { contains: search } },
                            { slug: { contains: search } },
                          ],
                        },
                      },
                    },
                  ],
                } : {}),
              },
            },
          },
        },
      },
      select: {
        id: true,
        title: true,
        body: true,
        publishedAt: true,
        author: { select: { displayName: true } },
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
        projectUpdate: {
          select: {
            project: {
              select: {
                opportunityType: true,
                symbol: true,
                chainId: true,
                translations: {
                  where: { locale, status: "PUBLISHED", publishedAt: { not: null } },
                  select: { slug: true, name: true },
                  take: 1,
                },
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
      const body = richTextDocumentSchema.safeParse(row.body);
      const projectTranslation = row.projectUpdate.project.translations[0] ?? null;
      if (!body.success || !projectTranslation) return [];

      return [{
        id: row.id,
        locale: locale,
        title: row.title,
        body: body.data,
        publishedAt: row.publishedAt.toISOString(),
        author: row.author,
        sources: toPublicSources(row.sources, locale),
        project: {
          slug: projectTranslation.slug,
          name: projectTranslation.name,
          opportunityType: row.projectUpdate.project.opportunityType as OpportunityType,
          symbol: row.projectUpdate.project.symbol,
          chainId: row.projectUpdate.project.chainId,
        },
      }];
    });

    return { items, page, pageSize, hasMore };
  },
);

export async function getPublishedProjectUpdateSummaries(
  input: unknown = {},
): Promise<PublicContentPage<PublicProjectUpdateSummary>> {
  const query = publicProjectUpdateListQuerySchema.parse(input);
  const page = await loadPublishedProjectUpdateSummaries(
    query.locale,
    query.page,
    query.pageSize,
    query.search ?? null,
  );
  if (page.items.length === 0 && query.locale !== "en") {
    return loadPublishedProjectUpdateSummaries(
      "en",
      query.page,
      query.pageSize,
      query.search ?? null,
    );
  }
  return page;
}
