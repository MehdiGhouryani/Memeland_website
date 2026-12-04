import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import {
  getAdminArticle,
  updateArticleDraft,
} from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ translationId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return getAdminArticle(translationId);
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return updateArticleDraft(translationId, await readAdminJsonBody(request));
  });
}
