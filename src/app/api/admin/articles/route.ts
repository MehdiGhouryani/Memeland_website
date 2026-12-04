import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { createArticleDraft, listAdminArticles } from "@/modules/content/article-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const query = Object.fromEntries(new URL(request.url).searchParams.entries());
    return listAdminArticles(query);
  });
}

export async function POST(request: Request) {
  return runAdminApi(
    async () => createArticleDraft(await readAdminJsonBody(request)),
    201,
  );
}
