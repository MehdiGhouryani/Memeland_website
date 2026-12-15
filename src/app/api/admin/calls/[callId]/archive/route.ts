import { runAdminApi } from "@/lib/admin-api";
import { archiveCall } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ callId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => archiveCall((await context.params).callId), 200, request);
}
