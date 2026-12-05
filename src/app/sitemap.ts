import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getPublishedArticleSummaries, getPublishedProjectSummaries, getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";

export const dynamic = "force-dynamic";

const indexablePaths = ["/", "/about"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = indexablePaths.map((path) => ({
    url: new URL(path, env.APP_URL).toString(),
  }));

  const articleEntries: MetadataRoute.Sitemap = [];
  let page = 1;

  while (page <= 10_000) {
    const result = await getPublishedArticleSummaries({
      locale: "en",
      page,
      pageSize: 30,
    });

    if (result.items.length > 0) {
      if (page === 1) {
        articleEntries.push({
          url: new URL("/research", env.APP_URL).toString(),
          lastModified: new Date(Math.max(...result.items.map((item) => Date.parse(item.publishedAt)))),
        });
      }

      articleEntries.push(
        ...result.items.map((article) => ({
          url: new URL(`/research/${article.slug}`, env.APP_URL).toString(),
          lastModified: new Date(article.publishedAt),
        })),
      );
    }

    if (!result.hasMore) break;
    page += 1;
  }

  const callEntries: MetadataRoute.Sitemap = [];
  page = 1;

  while (page <= 10_000) {
    const result = await getPublishedCallSummaries({ page, pageSize: 30 });
    if (result.items.length > 0) {
      if (page === 1) {
        callEntries.push({
          url: new URL("/calls", env.APP_URL).toString(),
          lastModified: new Date(Math.max(...result.items.map((item) => Date.parse(item.publishedAt)))),
        });
      }
      callEntries.push(
        ...result.items.map((call) => ({
          url: new URL(`/calls/${call.slug}`, env.APP_URL).toString(),
          lastModified: new Date(call.publishedAt),
        })),
      );
    }
    if (!result.hasMore) break;
    page += 1;
  }

  const projectEntries: MetadataRoute.Sitemap = [];
  page = 1;

  while (page <= 10_000) {
    const result = await getPublishedProjectSummaries({
      locale: "en",
      page,
      pageSize: 30,
    });

    if (result.items.length > 0) {
      if (page === 1) {
        projectEntries.push({
          url: new URL("/projects", env.APP_URL).toString(),
          lastModified: new Date(Math.max(...result.items.map((item) => Date.parse(item.publishedAt)))),
        });
      }

      projectEntries.push(
        ...result.items.map((project) => ({
          url: new URL(`/projects/${project.slug}`, env.APP_URL).toString(),
          lastModified: new Date(project.publishedAt),
        })),
      );
    }

    if (!result.hasMore) break;
    page += 1;
  }

  const latestUpdates = await getPublishedProjectUpdateSummaries({
    locale: "en",
    page: 1,
    pageSize: 30,
  });
  const updateEntries: MetadataRoute.Sitemap = latestUpdates.items.length > 0
    ? [{
        url: new URL("/updates", env.APP_URL).toString(),
        lastModified: new Date(Math.max(...latestUpdates.items.map((item) => Date.parse(item.publishedAt)))),
      }]
    : [];

  return [...staticEntries, ...articleEntries, ...projectEntries, ...callEntries, ...updateEntries];
}
