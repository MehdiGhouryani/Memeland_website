import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminSourceReferences } from "@/modules/content/article-service";
import { SourceReferenceForm } from "./source-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Source library | MEMELAND Admin",
  robots: { index: false, follow: false },
};

export default async function AdminSourcesPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const sources = await listAdminSourceReferences({ page: 1, pageSize: 50 });

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="eyebrow mb-3">EVIDENCE LIBRARY</p>
            <h1 className="section-title">Sources</h1>
            <p className="muted mt-3 max-w-xl text-sm leading-7">Register primary documents and credible publications once, then attach them to research drafts. Only validated public HTTP(S) links can be stored.</p>
          </div>
          <Link href="/admin/articles" className="text-xs text-[var(--accent)]">← Articles</Link>
        </div>

        <div className="mb-12">
          <h2 className="mb-4 text-lg">Add a source</h2>
          <SourceReferenceForm />
        </div>

        <h2 className="mb-4 text-lg">Registered references</h2>
        {sources.items.length === 0 ? (
          <div className="panel p-6"><p className="muted text-sm">No sources have been registered.</p></div>
        ) : (
          <div className="space-y-3">
            {sources.items.map((source) => (
              <article key={source.id} className="panel p-5">
                <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--accent)] hover:underline">{source.title}</a>
                <div className="muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {source.publisher ? <span>{source.publisher}</span> : null}
                  {source.publishedAt ? <time dateTime={source.publishedAt}>{new Date(source.publishedAt).toLocaleDateString("en")}</time> : null}
                  <span>Added by {source.addedBy?.displayName ?? "Former admin"}</span>
                </div>
                <p className="muted mt-2 break-all text-[10px]">{source.canonicalUrl}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
