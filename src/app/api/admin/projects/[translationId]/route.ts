import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { getAdminProject, updateProjectDraft } from "@/modules/content/project-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ translationId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  return runAdminApi(async () => getAdminProject((await context.params).translationId));
}

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return updateProjectDraft(translationId, await readAdminJsonBody(request));
  });
}
