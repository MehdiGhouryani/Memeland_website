import { notFound } from "next/navigation";
import {
  getSitemapEntries,
  isSitemapPartitionGroup,
  type SitemapPartitionGroup,
} from "@/modules/content/sitemap-service";
import { renderSitemapUrlset, sitemapXmlHeaders } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ group: string; id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { group, id } = await context.params;
  if (!isSitemapPartitionGroup(group) || !/^(0|[1-9][0-9]*)\\.xml$/.test(id)) notFound();

  const partitionId = Number(id.slice(0, -4));
  if (!Number.isSafeInteger(partitionId)) notFound();

  const startedAt = Date.now();
  const entries = await getSitemapEntries(group as SitemapPartitionGroup, partitionId);
  const durationMs = Date.now() - startedAt;
  if (durationMs > 3_000) {
    console.warn("[sitemap] slow partition", { group, partitionId, durationMs, entryCount: entries.length });
  }

  return new Response(renderSitemapUrlset(entries), {
    headers: sitemapXmlHeaders({
      "X-Sitemap-Group": group,
      "X-Sitemap-Partition": String(partitionId),
      "X-Sitemap-Entries": String(entries.length),
      "Server-Timing": `sitemap;dur=${durationMs}`,
    }),
  });
}
