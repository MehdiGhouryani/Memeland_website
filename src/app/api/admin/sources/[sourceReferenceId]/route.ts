import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { updateSourceReference } from "@/modules/content/source-reference-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ sourceReferenceId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { sourceReferenceId } = await context.params;
    return updateSourceReference(sourceReferenceId, await readAdminJsonBody(request));
  });
}
