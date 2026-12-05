import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { grantAlphaPlusAccess, listMemberAccounts } from "@/modules/identity/member-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return runAdminApi(() => listMemberAccounts());
}

export async function POST(request: Request) {
  return runAdminApi(async () => grantAlphaPlusAccess(await readAdminJsonBody(request)), 201);
}
