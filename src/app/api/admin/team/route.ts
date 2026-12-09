import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { createAdminUser, listAdminUsers } from "@/modules/identity/admin-team-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return runAdminApi(() => listAdminUsers({
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    role: url.searchParams.get("role") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  }));
}

export async function POST(request: Request) {
  return runAdminApi(async () => createAdminUser(await readAdminJsonBody(request)), 201);
}
