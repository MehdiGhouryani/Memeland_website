import { runAdminApi } from "@/lib/admin-api";
import { submitProjectUpdateForReview } from "@/modules/content/project-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ translationId: string }> };

export async function POST(_request: Request, context: RouteContext) {
  return runAdminApi(async () => submitProjectUpdateForReview((await context.params).translationId));
}
