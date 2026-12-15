import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { listSourceOptions, listArticleCategories } from "@/modules/content/article-service";
import { ArticleEditor } from "@/modules/content/article-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New article | MemeLand Admin",
  robots: { index: false, follow: false },
};

export default async function NewArticlePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  await requireAdminPermission("articles", "create");
  const [categories, sourcePage] = await Promise.all([
    listArticleCategories("en"),
    listSourceOptions({ page: 1, pageSize: 50 }),
  ]);

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href="/admin/articles" className="text-xs text-[var(--accent)]">← ARTICLES</Link>
        <p className="eyebrow mb-3 mt-8">{t("PRIVATE EDITORIAL DRAFT")}</p>
        <h1 className="section-title mb-8">{t("New research article")}</h1>
        {categories.length === 0 ? (
          <div className="panel p-7">
            <h2 className="text-lg">{t("A category is needed first.")}</h2>
            <p className="muted mt-2 text-sm leading-6">{t("Ask an OWNER to create an English category before drafting the first article.")}</p>
            {adminUser.role === "OWNER" ? (
              <Link href="/admin/articles/categories" className="mt-5 inline-flex rounded-full action-primary px-5 py-3 text-xs font-bold text-[var(--accent-foreground)]">{t("CREATE CATEGORY")}</Link>
            ) : null}
          </div>
        ) : (
          <ArticleEditor categories={categories} sources={sourcePage.items} sourcesHasMore={sourcePage.hasMore} />
        )}
      </section>
    </main>
  );
}
