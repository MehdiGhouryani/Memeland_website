import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { listAdminSourceReferences, listArticleCategories } from "@/modules/content/article-service";
import { ArticleEditor } from "@/modules/content/article-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New article | MEMELAND Admin",
  robots: { index: false, follow: false },
};

export default async function NewArticlePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  await requireAdminPermission("articles", "create");
  const [categories, sourcePage] = await Promise.all([
    listArticleCategories("en"),
    listAdminSourceReferences({ page: 1, pageSize: 50 }),
  ]);

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-4xl py-14">
        <Link href="/admin/articles" className="text-xs text-[var(--accent)]">← ARTICLES</Link>
        <p className="eyebrow mb-3 mt-8">PRIVATE EDITORIAL DRAFT</p>
        <h1 className="section-title mb-8">New research article</h1>
        {categories.length === 0 ? (
          <div className="panel p-7">
            <h2 className="text-lg">A category is needed first.</h2>
            <p className="muted mt-2 text-sm leading-6">Ask an OWNER to create an English category before drafting the first article.</p>
            {adminUser.role === "OWNER" ? (
              <Link href="/admin/articles/categories" className="mt-5 inline-flex rounded-full bg-[var(--accent)] px-5 py-3 text-xs font-bold text-[#0b1713]">CREATE CATEGORY</Link>
            ) : null}
          </div>
        ) : (
          <ArticleEditor categories={categories} sources={sourcePage.items} />
        )}
      </section>
    </main>
  );
}
