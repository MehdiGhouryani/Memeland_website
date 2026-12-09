import { env } from "@/lib/env";
import { getSitemapPartitions } from "@/modules/content/sitemap-service";
import { renderSitemapIndex, sitemapXmlHeaders } from "@/lib/sitemap-xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const partitions = await getSitemapPartitions();
  const locations = [
    new URL("/sitemap.xml", env.APP_URL).toString(),
    ...partitions.map((partition) => partition.url),
  ];
  return new Response(renderSitemapIndex(locations), {
    headers: sitemapXmlHeaders({
      "X-Sitemap-Partitions": String(partitions.length + 1),
    }),
  });
}
