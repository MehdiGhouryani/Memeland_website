import { runAdminApi } from "@/lib/admin-api";
import { revokeAlphaPlusAccess } from "@/modules/identity/member-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ memberId: string }> };

export async function POST(request: Request, context: RouteContext) {
  return runAdminApi(async () => revokeAlphaPlusAccess((await context.params).memberId), 200, request);
}
