import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { localizePathname, SUPPORTED_LOCALES } from "@/lib/i18n/locales";
import { getSitemapDirectoryLastModified } from "@/modules/content/sitemap-service";

export const revalidate = 900;

function localizedEntry(path: string, locale: (typeof SUPPORTED_LOCALES)[number], lastModified?: Date): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(localizePathname(path, locale), env.APP_URL).toString(),
    ...(lastModified ? { lastModified } : {}),
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = await getSitemapDirectoryLastModified();
  const entries: MetadataRoute.Sitemap = [
    ...SUPPORTED_LOCALES.map((locale) => localizedEntry("/", locale)),
    ...SUPPORTED_LOCALES.map((locale) => localizedEntry("/about", locale)),
  ];

  for (const locale of SUPPORTED_LOCALES) {
    const articleDate = lastModified.articles[locale];
    if (articleDate) entries.push(localizedEntry("/research", locale, articleDate));

    const projectDate = lastModified.projects[locale];
    if (projectDate) entries.push(localizedEntry("/projects", locale, projectDate));

    const updatesDate = lastModified.updates[locale];
    if (updatesDate) entries.push(localizedEntry("/updates", locale, updatesDate));
  }

  if (lastModified.market) {
    entries.push(localizedEntry("/market", "en", lastModified.market));
  }

  return entries;
}
