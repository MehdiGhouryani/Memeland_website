import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminArticle, listAdminSourceReferences, listArticleCategories } from "@/modules/content/article-service";
import { ArticleEditor } from "@/modules/content/article-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit article draft | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = {
  params: Promise<{ translationId: string }>;
};

export default async function EditArticlePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");

  const { translationId } = await params;
  let article;
  try {
    article = await getAdminArticle(translationId);
  } catch {
    notFound();
  }
  if (article.status !== "DRAFT") redirect(`/admin/articles/${translationId}`);

  const [categories, sourcePage] = await Promise.all([
    listArticleCategories(article.locale),
    listAdminSourceReferences({ page: 1, pageSize: 50 }),
  ]);
  const availableSources = new Map<string, { id: string; title: string; publisher: string | null }>(
    sourcePage.items.map((source) => [source.id, { id: source.id, title: source.title, publisher: source.publisher }] as const),
  );
  for (const source of article.sources) {
    availableSources.set(source.id, { id: source.id, title: source.title, publisher: source.publisher });
  }

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/articles/${translationId}`} className="text-xs text-[var(--accent)]">← ARTICLE</Link>
        <p className="eyebrow mb-3 mt-8">REVISION CONTROLLED</p>
        <h1 className="section-title mb-8">Edit draft</h1>
        <ArticleEditor
          categories={categories}
          sources={[...availableSources.values()]}
          sourcesHasMore={sourcePage.hasMore}
          initial={{
            id: article.id,
            locale: article.locale as "en" | "fa",
            slug: article.slug,
            categoryId: article.category.id,
            title: article.title,
            excerpt: article.excerpt,
            body: article.body,
            seoTitle: article.seoTitle,
            seoDescription: article.seoDescription,
            sourceReferenceIds: article.sources.map((source) => source.id),
          }}
        />
      </section>
    </main>
  );
}
