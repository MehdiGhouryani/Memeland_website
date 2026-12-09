import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import {
  createSourceReference,
  listAdminSourceReferences,
} from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const params = new URL(request.url).searchParams;
    return listAdminSourceReferences({
      q: params.get("q") ?? undefined,
      page: params.get("page") ?? "1",
      pageSize: params.get("pageSize") ?? "30",
    });
  });
}

export async function POST(request: Request) {
  return runAdminApi(async () => createSourceReference(await readAdminJsonBody(request)), 201);
}
