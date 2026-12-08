import { runAdminApi } from "@/lib/admin-api";
import { listAdminAuditEvents } from "@/modules/identity/audit-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const params = new URL(request.url).searchParams;
    return listAdminAuditEvents(Object.fromEntries(params.entries()));
  });
}
