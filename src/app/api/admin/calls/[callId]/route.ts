import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { getAdminCall, updateCallDraft } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ callId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  return runAdminApi(async () => getAdminCall((await context.params).callId));
}

export async function PATCH(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { callId } = await context.params;
    return updateCallDraft(callId, await readAdminJsonBody(request));
  });
}
