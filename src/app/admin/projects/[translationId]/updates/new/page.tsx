import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { getAdminProject } from "@/modules/content/project-service";
import { listAdminSourceReferences } from "@/modules/content/article-service";
import { ProjectUpdateEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New opportunity update | MEMELAND Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function NewProjectUpdatePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  await requireAdminPermission("projects", "create");
  const { translationId } = await params;
  let project;
  try {
    project = await getAdminProject(translationId);
  } catch {
    notFound();
  }
  if (project.status === "ARCHIVED" || project.projectStatus === "ARCHIVED") notFound();
  const sources = await listAdminSourceReferences({ page: 1, pageSize: 50 });

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/projects/${translationId}`} className="text-xs text-[var(--accent)]">← OPPORTUNITY</Link>
        <p className="eyebrow mb-3 mt-8">OPPORTUNITY UPDATE HISTORY</p>
        <h1 className="section-title mb-3">New opportunity update</h1>
        <p className="muted mb-8 text-sm">{project.name} · {project.locale.toUpperCase()}</p>
        <ProjectUpdateEditor projectTranslationId={translationId} sources={sources.items} sourcesHasMore={sources.hasMore} />
      </section>
    </main>
  );
}
