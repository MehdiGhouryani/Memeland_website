import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { requestCallChanges } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ callId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { callId } = await context.params;
    return requestCallChanges(callId, await readAdminJsonBody(request));
  });
}
