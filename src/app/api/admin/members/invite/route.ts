import { readAdminJsonBody, runAdminApi } from "@/lib/admin-api";
import { provisionMemberAccount } from "@/modules/identity/member-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return runAdminApi(async () => provisionMemberAccount(await readAdminJsonBody(request)), 201);
}
