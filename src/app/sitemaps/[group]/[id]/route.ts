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
  const rawId = id.endsWith(".xml") ? id.slice(0, -4) : "";
  if (!isSitemapPartitionGroup(group) || !/^(0|[1-9][0-9]*)$/.test(rawId)) return new Response("Not Found", { status: 404 });

  const partitionId = Number(rawId);
  if (!Number.isSafeInteger(partitionId)) return new Response("Not Found", { status: 404 });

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
