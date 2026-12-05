import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { appendCallEvent } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ callId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => {
    const { callId } = await context.params;
    return appendCallEvent(callId, await readAdminJsonBody(request));
  }, 201);
}
