import { runAdminApi } from "@/lib/admin-api";
import { approveArticle } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ translationId: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return approveArticle(translationId);
  });
}
