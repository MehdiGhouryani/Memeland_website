import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { getAdminProjectUpdate, updateProjectUpdateDraft } from "@/modules/content/project-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ translationId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  return runAdminApi(async () => getAdminProjectUpdate((await context.params).translationId));
}

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { translationId } = await context.params;
    return updateProjectUpdateDraft(translationId, await readAdminJsonBody(request));
  });
}
