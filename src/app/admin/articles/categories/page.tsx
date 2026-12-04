import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listArticleCategories } from "@/modules/content/article-service";
import { ArticleCategoryForm } from "./category-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Article categories | MEMELAND Admin",
  robots: { index: false, follow: false },
};

export default async function ArticleCategoriesPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  if (adminUser.role !== "OWNER") redirect("/admin/articles");

  const categories = await listArticleCategories("en");

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">EDITORIAL TAXONOMY</p>
            <h1 className="section-title">Article categories</h1>
            <p className="muted mt-3 max-w-xl text-sm leading-7">Create English categories for the initial publication workflow. Persian category translations will be enabled as part of the localization phase.</p>
          </div>
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">← Articles</Link>
        </div>

        <div className="mb-10">
          <h2 className="mb-4 text-lg">Existing English categories</h2>
          {categories.length === 0 ? (
            <div className="panel p-6">
              <p className="muted text-sm">No categories yet. Add one before creating the first article draft.</p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {categories.map((category) => (
                <div key={category.id} className="panel flex items-center justify-between p-5">
                  <div>
                    <p className="font-semibold">{category.label}</p>
                    <p className="muted mt-1 text-xs">{category.slug} · {category.key}</p>
                  </div>
                  <span className="text-xs text-[var(--muted)]">{category.articleCount} articles</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <h2 className="mb-4 text-lg">Add English category</h2>
        <ArticleCategoryForm />
      </section>
    </main>
  );
}
