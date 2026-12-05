import { runAdminApi } from "@/lib/admin-api";
import { publishCall } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ callId: string }> };

export async function POST(_request: Request, context: RouteContext) {
  return runAdminApi(async () => publishCall((await context.params).callId));
}
