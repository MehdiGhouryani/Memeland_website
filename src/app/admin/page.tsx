import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminArticles } from "@/modules/content/article-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin workspace | MEMELAND",
  robots: { index: false, follow: false },
};

export default async function AdminHomePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");

  const articles = await listAdminArticles({ page: 1, pageSize: 50 });
  const counts = articles.items.reduce<Record<string, number>>((accumulator, article) => {
    accumulator[article.status] = (accumulator[article.status] ?? 0) + 1;
    return accumulator;
  }, {});

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container py-14">
        <p className="eyebrow mb-4">EDITORIAL WORKSPACE · OPERATIONS</p>
        <h1 className="display max-w-3xl">Welcome, {adminUser.displayName}.</h1>
        <p className="muted mt-5 max-w-xl text-sm leading-7">
          Manage opportunity profiles and editorial research through controlled drafting, independent review and publication. Public pages only receive approved content after the review and publication gates pass.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Drafts", counts.DRAFT ?? 0],
            ["In review", counts.IN_REVIEW ?? 0],
            ["Published", counts.PUBLISHED ?? 0],
            ["Archived", counts.ARCHIVED ?? 0],
          ].map(([label, count]) => (
            <div key={label} className="panel p-6">
              <p className="muted text-xs">{label}</p>
              <p className="display mt-3 text-4xl">{count}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/admin/articles" className="rounded-full bg-[var(--accent)] px-6 py-3 text-xs font-bold tracking-wider text-[#0b1713]">OPEN RESEARCH</Link>
          <Link href="/admin/articles/new" className="rounded-full border border-[var(--line)] px-6 py-3 text-xs font-semibold">CREATE ARTICLE DRAFT</Link>
          <Link href="/admin/calls" className="rounded-full border border-[var(--line)] px-6 py-3 text-xs font-semibold">MANAGE CALLS</Link>
        </div>
        <p className="muted mt-5 text-xs">Counts show the first 50 items visible to your account.</p>
      </section>
    </main>
  );
}
