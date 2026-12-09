export type SitemapUrlEntry = {
  url: string;
  lastModified?: Date | string;
};

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function renderSitemapUrlset(entries: readonly SitemapUrlEntry[]) {
  const urls = entries.map((entry) => {
    const lastModified = entry.lastModified
      ? `<lastmod>${escapeXml(entry.lastModified instanceof Date ? entry.lastModified.toISOString() : entry.lastModified)}</lastmod>`
      : "";
    return `<url><loc>${escapeXml(entry.url)}</loc>${lastModified}</url>`;
  }).join("");

  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

export function renderSitemapIndex(locations: readonly string[]) {
  const sitemaps = locations.map((location) =>
    `<sitemap><loc>${escapeXml(location)}</loc></sitemap>`
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemaps}</sitemapindex>`;
}

export function sitemapXmlHeaders(extra: Record<string, string> = {}) {
  return {
    "Content-Type": "application/xml; charset=utf-8",
    "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=3600",
    ...extra,
  };
}
