import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import {
  createSourceReference,
  listAdminSourceReferences,
  listSourceOptions,
} from "@/modules/content/source-reference-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const params = new URL(request.url).searchParams;
    const query = {
      q: params.get("q") ?? undefined,
      page: params.get("page") ?? "1",
      pageSize: params.get("pageSize") ?? "30",
    };
    return params.get("view") === "picker" ? listSourceOptions(query) : listAdminSourceReferences(query);
  });
}

export async function POST(request: Request) {
  return runAdminApi(async () => createSourceReference(await readAdminJsonBody(request)), 201);
}
