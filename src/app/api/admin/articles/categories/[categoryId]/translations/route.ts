import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { createArticleCategoryTranslation } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ categoryId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { categoryId } = await context.params;
    return createArticleCategoryTranslation(categoryId, await readAdminJsonBody(request));
  }, 201);
}
