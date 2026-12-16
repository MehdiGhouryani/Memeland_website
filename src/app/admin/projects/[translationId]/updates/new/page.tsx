import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { getAdminProject } from "@/modules/content/project-service";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { ProjectUpdateEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New project update | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function NewProjectUpdatePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  await requireAdminPermission("projects", "create");
  const { translationId } = await params;
  let project;
  try {
    project = await getAdminProject(translationId);
  } catch {
    notFound();
  }
  if (project.status === "ARCHIVED" || project.projectStatus === "ARCHIVED") notFound();
  const sources = await listSourceOptions({ page: 1, pageSize: 50 });

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/projects/${translationId}`} className="text-xs text-[var(--accent)]">← PROJECT</Link>
        <p className="eyebrow mb-3 mt-8">{t("PROJECT UPDATE HISTORY")}</p>
        <h1 className="section-title mb-3">{t("New project update")}</h1>
        <p className="muted mb-8 text-sm">{project.name} · {project.locale.toUpperCase()}</p>
        <ProjectUpdateEditor projectTranslationId={translationId} sources={sources.items} sourcesHasMore={sources.hasMore} />
      </section>
    </main>
  );
}
