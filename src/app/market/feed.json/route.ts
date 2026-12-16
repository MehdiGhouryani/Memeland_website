import { env } from "@/lib/env";
import { localizePathname } from "@/lib/i18n/locales";
import { getPublishedCallSummaries } from "@/modules/content/public-call-dal";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const locale = params.get("lang") ?? "fa";
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if ((locale !== "fa" && locale !== "en") || params.getAll("lang").length > 1 ||
      Array.from(params.keys()).some(key => key !== "lang")) {
    return new Response(null, { status: 400, headers });
  }

  try {
    // The public reader pins PUBLIC independently of session and request parameters.
    const page = await getPublishedCallSummaries({ page: 1, pageSize: 5 });
    const origin = new URL(env.APP_URL).origin;
    return Response.json({
      version: "https://jsonfeed.org/version/1.1",
      title: "MemeLand Market",
      home_page_url: origin + localizePathname("/market", locale),
      feed_url: origin + "/market/feed.json?lang=" + locale,
      items: page.items.map(({ title, slug, publishedAt, opportunity, setupNumber }) => {
        const url = origin + localizePathname("/calls/" + encodeURIComponent(slug), locale);
        return {
          id: url, url, title, date_published: publishedAt,
          content_text: opportunity.symbol + " #" + setupNumber,
        };
      }),
    }, { headers: { ...headers, "Content-Type": "application/feed+json; charset=utf-8" } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
