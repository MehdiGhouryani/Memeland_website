import { runAdminApi, readAdminJsonBody } from "@/lib/admin-api";
import { createArticleCategory, listArticleCategories } from "@/modules/content/article-service";
import { contentLocaleSchema } from "@/modules/content/contracts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return runAdminApi(async () => {
    const requested = new URL(request.url).searchParams.get("locale") ?? "en";
    return listArticleCategories(contentLocaleSchema.parse(requested));
  });
}

export async function POST(request: Request) {
  return runAdminApi(async () => createArticleCategory(await readAdminJsonBody(request)), 201);
}
