import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { getAdminProject } from "@/modules/content/project-service";
import { ProjectEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit project draft | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function EditProjectPage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const { translationId } = await params;
  let project;
  try {
    project = await getAdminProject(translationId);
  } catch {
    notFound();
  }
  if (project.status !== "DRAFT") redirect(`/admin/projects/${translationId}`);
  const sources = await listSourceOptions({ page: 1, pageSize: 50 });
  const availableSources = new Map<string, { id: string; title: string; publisher: string | null }>(sources.items.map((source) => [source.id, { id: source.id, title: source.title, publisher: source.publisher }] as const));
  for (const source of project.sources) {
    availableSources.set(source.id, { id: source.id, title: source.title, publisher: source.publisher });
  }

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/projects/${translationId}`} className="text-xs text-[var(--accent)]">← PROJECT</Link>
        <p className="eyebrow mb-3 mt-8">{t("REVISION CONTROLLED")}</p>
        <h1 className="section-title mb-8">{t("Edit project draft")}</h1>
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
