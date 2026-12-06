import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { localizePathname, SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  getPublishedArticleSummaries,
  getPublishedProjectSummaries,
  getPublishedProjectUpdateSummaries,
} from "@/modules/content/public-dal";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";

export const dynamic = "force-dynamic";

function localizedEntry(path: string, locale: (typeof SUPPORTED_LOCALES)[number], lastModified?: Date) {
  return {
    url: new URL(localizePathname(path, locale), env.APP_URL).toString(),
    ...(lastModified ? { lastModified } : {}),
  };
}

function localizedEntries(path: string, lastModified?: Date): MetadataRoute.Sitemap {
  return SUPPORTED_LOCALES.map((locale) => localizedEntry(path, locale, lastModified));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    ...localizedEntries("/"),
    localizedEntry("/about", "en"),
  ];

  const articleEntries: MetadataRoute.Sitemap = [];
  for (const locale of SUPPORTED_LOCALES) {
    let page = 1;
    while (page <= 10_000) {
      const result = await getPublishedArticleSummaries({ locale, page, pageSize: 30 });
      const localizedItems = result.items.filter((article) => article.locale === locale);
      if (localizedItems.length > 0) {
        if (page === 1) {
          articleEntries.push(localizedEntry(
            "/research",
            locale,
            new Date(Math.max(...localizedItems.map((item) => Date.parse(item.publishedAt)))),
          ));
        }
        articleEntries.push(...localizedItems.map((article) => ({
          ...localizedEntry("/research/" + article.slug, locale, new Date(article.publishedAt)),
        })));
      }
      if (!result.hasMore) break;
      page += 1;
    }
  }

  const callEntries: MetadataRoute.Sitemap = [];
  let page = 1;
  while (page <= 10_000) {
    const result = await getPublishedCallSummaries({ page, pageSize: 30 });
    if (result.items.length > 0) {
      if (page === 1) {
        callEntries.push(localizedEntry(
          "/market",
          "en",
          new Date(Math.max(...result.items.map((item) => Date.parse(item.publishedAt)))),
        ));
      }
      for (const call of result.items) {
        callEntries.push(localizedEntry("/calls/" + call.slug, "en", new Date(call.publishedAt)));
      }
    }
    if (!result.hasMore) break;
    page += 1;
  }

  const projectEntries: MetadataRoute.Sitemap = [];
  for (const locale of SUPPORTED_LOCALES) {
    let projectPage = 1;
    while (projectPage <= 10_000) {
      const result = await getPublishedProjectSummaries({ locale, page: projectPage, pageSize: 30 });
      const localizedItems = result.items.filter((project) => project.locale === locale);
      if (localizedItems.length > 0) {
        if (projectPage === 1) {
          projectEntries.push(localizedEntry(
            "/projects",
            locale,
            new Date(Math.max(...localizedItems.map((item) => Date.parse(item.publishedAt)))),
          ));
        }
        projectEntries.push(...localizedItems.map((project) => ({
          ...localizedEntry("/projects/" + project.slug, locale, new Date(project.publishedAt)),
        })));
      }
      if (!result.hasMore) break;
      projectPage += 1;
    }
  }

  const updateEntries: MetadataRoute.Sitemap = [];
  for (const locale of SUPPORTED_LOCALES) {
    const updates = await getPublishedProjectUpdateSummaries({ locale, page: 1, pageSize: 30 });
    const localizedItems = updates.items.filter((item) => item.locale === locale);
    if (localizedItems.length > 0) {
      updateEntries.push(localizedEntry(
        "/updates",
        locale,
        new Date(Math.max(...localizedItems.map((item) => Date.parse(item.publishedAt)))),
      ));
    }
  }

  return [...staticEntries, ...articleEntries, ...projectEntries, ...callEntries, ...updateEntries];
}
