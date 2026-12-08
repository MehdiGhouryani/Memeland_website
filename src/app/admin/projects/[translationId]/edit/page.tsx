import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listAdminSourceReferences } from "@/modules/content/article-service";
import { getAdminProject } from "@/modules/content/project-service";
import { ProjectEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit opportunity draft | MEMELAND Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function EditProjectPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const { translationId } = await params;
  let project;
  try {
    project = await getAdminProject(translationId);
  } catch {
    notFound();
  }
  if (project.status !== "DRAFT") redirect(`/admin/projects/${translationId}`);
  const sources = await listAdminSourceReferences({ page: 1, pageSize: 50 });
  const availableSources = new Map<string, { id: string; title: string; publisher: string | null }>(sources.items.map((source) => [source.id, { id: source.id, title: source.title, publisher: source.publisher }] as const));
  for (const source of project.sources) {
    availableSources.set(source.id, { id: source.id, title: source.title, publisher: source.publisher });
  }

  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/projects/${translationId}`} className="text-xs text-[var(--accent)]">← OPPORTUNITY</Link>
        <p className="eyebrow mb-3 mt-8">REVISION CONTROLLED</p>
        <h1 className="section-title mb-8">Edit opportunity draft</h1>
        <ProjectEditor
          sources={[...availableSources.values()]}
          sourcesHasMore={sources.hasMore}
          initial={{
            id: project.id,
            locale: project.locale as "en" | "fa",
            slug: project.slug,
            name: project.name,
            summary: project.summary,
            thesis: project.thesis,
            risks: project.risks,
            catalysts: project.catalysts,
            seoTitle: project.seoTitle,
            seoDescription: project.seoDescription,
            sourceReferenceIds: project.sources.map((source) => source.id),
            opportunity: project.opportunity,
          }}
        />
      </section>
    </main>
  );
}
