import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { createCallDraft, listAdminCalls } from "@/modules/content/call-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const query = Object.fromEntries(new URL(request.url).searchParams.entries());
    return listAdminCalls(query);
  });
}

export async function POST(request: Request) {
  return runAdminApi(async () => createCallDraft(await readAdminJsonBody(request), request.headers.get("x-telegram-submission")), 201);
}
