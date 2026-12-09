import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { localizePathname, SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import {
  getPublishedArticleSummaries,
  getPublishedProjectSummaries,
  getPublishedProjectUpdateSummaries,
} from "@/modules/content/public-dal";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";

export const revalidate = 900;

function latestPublishedDate(items: readonly { publishedAt: string }[]) {
  if (items.length === 0) return undefined;
  const latest = Math.max(...items.map((item) => Date.parse(item.publishedAt)));
  return Number.isFinite(latest) ? new Date(latest) : undefined;
}

function localizedEntry(path: string, locale: (typeof SUPPORTED_LOCALES)[number], lastModified?: Date): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(localizePathname(path, locale), env.APP_URL).toString(),
    ...(lastModified ? { lastModified } : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, projects, updates, calls] = await Promise.all([
    Promise.all(SUPPORTED_LOCALES.map((locale) =>
      getPublishedArticleSummaries({ locale, page: 1, pageSize: 24 })
    )),
    Promise.all(SUPPORTED_LOCALES.map((locale) =>
      getPublishedProjectSummaries({ locale, page: 1, pageSize: 24 })
    )),
    Promise.all(SUPPORTED_LOCALES.map((locale) =>
      getPublishedProjectUpdateSummaries({ locale, page: 1, pageSize: 24 })
    )),
    getPublishedCallSummaries({ page: 1, pageSize: 24 }),
  ]);

  const entries: MetadataRoute.Sitemap = [
    ...SUPPORTED_LOCALES.map((locale) => localizedEntry("/", locale)),
    ...SUPPORTED_LOCALES.map((locale) => localizedEntry("/about", locale)),
  ];

  for (const [index, locale] of SUPPORTED_LOCALES.entries()) {
    const articleItems = articles[index].items.filter((item) => item.locale === locale);
    const articleDate = latestPublishedDate(articleItems);
    if (articleDate) entries.push(localizedEntry("/research", locale, articleDate));

    const projectItems = projects[index].items.filter((item) => item.locale === locale);
    const projectDate = latestPublishedDate(projectItems);
    if (projectDate) entries.push(localizedEntry("/projects", locale, projectDate));

    const updateItems = updates[index].items.filter((item) => item.locale === locale);
    const updateDate = latestPublishedDate(updateItems);
    if (updateDate) entries.push(localizedEntry("/updates", locale, updateDate));
  }

  const marketDate = latestPublishedDate(calls.items);
  if (marketDate) entries.push(localizedEntry("/market", "en", marketDate));

  return entries;
}
