import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { createProjectUpdateDraft, listAdminProjectUpdates } from "@/modules/content/project-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const query = Object.fromEntries(new URL(request.url).searchParams.entries());
    return listAdminProjectUpdates(query);
  });
}

export async function POST(request: Request) {
  return runAdminApi(async () => createProjectUpdateDraft(await readAdminJsonBody(request)), 201);
}
