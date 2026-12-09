import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { grantAlphaPlusAccess, listMemberAccounts } from "@/modules/identity/member-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return runAdminApi(() => listMemberAccounts({
    page: url.searchParams.get("page") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    alphaPlus: url.searchParams.get("alphaPlus") ?? undefined,
  }));
}

export async function POST(request: Request) {
  return runAdminApi(async () => grantAlphaPlusAccess(await readAdminJsonBody(request)), 201);
}
