import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { restoreArticleRevision } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ translationId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return restoreArticleRevision(translationId, await readAdminJsonBody(request));
  });
}
