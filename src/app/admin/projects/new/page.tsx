import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { listAdminSourceReferences } from "@/modules/content/article-service";
import { ProjectEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New opportunity | MemeLand Admin",
  robots: { index: false, follow: false },
};

export default async function NewProjectPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  await requireAdminPermission("projects", "create");
  const sources = await listAdminSourceReferences({ page: 1, pageSize: 50 });

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-4xl py-14">
        <Link href="/admin/projects" className="text-xs text-[var(--accent)]">← OPPORTUNITIES</Link>
        <p className="eyebrow mb-3 mt-8">PRIVATE OPPORTUNITY DRAFT</p>
        <h1 className="section-title mb-8">New opportunity</h1>
        <ProjectEditor sources={sources.items} sourcesHasMore={sources.hasMore} />
      </section>
    </main>
  );
}
