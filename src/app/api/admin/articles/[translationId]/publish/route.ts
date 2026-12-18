import { z } from "zod";
import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { publishArticle } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ translationId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    const options = request.body
      ? z.object({ notify: z.boolean().optional() }).strict().parse(await readAdminJsonBody(request))
      : {};
    return publishArticle(translationId, options.notify === true);
  }, 200, request);
}
