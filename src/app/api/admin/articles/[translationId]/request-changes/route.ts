import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { requestArticleChanges } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ translationId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return requestArticleChanges(translationId, await readAdminJsonBody(request));
  });
}
