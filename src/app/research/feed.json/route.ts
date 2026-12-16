import { env } from "@/lib/env";
import { localizePathname } from "@/lib/i18n/locales";
import { getPublishedArticleSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const locale = params.get("lang") ?? "fa";
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if ((locale !== "fa" && locale !== "en") || params.getAll("lang").length > 1 ||
      Array.from(params.keys()).some((key) => key !== "lang")) {
    return new Response(null, { status: 400, headers });
  }

  try {
    const page = await getPublishedArticleSummaries({ locale, page: 1, pageSize: 5 });
    const origin = new URL(env.APP_URL).origin;
    return Response.json({
      version: "https://jsonfeed.org/version/1.1",
      title: "MemeLand Research",
      home_page_url: origin + localizePathname("/research", locale),
      feed_url: origin + "/research/feed.json?lang=" + locale,
      items: page.items.map(({ title, slug, locale: language, publishedAt, excerpt }) => {
        const url = origin + localizePathname("/research/" + encodeURIComponent(slug), locale);
        return { id: url, url, title, language, date_published: publishedAt, content_text: excerpt };
      }),
    }, { headers: { ...headers, "Content-Type": "application/feed+json; charset=utf-8" } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
