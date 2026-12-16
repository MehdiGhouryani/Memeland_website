import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminProjectUpdate } from "@/modules/content/project-service";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { ProjectUpdateEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Edit project update | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function EditProjectUpdatePage({ params }: PageProps) {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  const { translationId } = await params;
  let update;
  try {
    update = await getAdminProjectUpdate(translationId);
  } catch {
    notFound();
  }
  if (update.status !== "DRAFT") redirect(`/admin/project-updates/${translationId}`);
  if (!update.project) notFound();
  const sources = await listSourceOptions({ page: 1, pageSize: 50 });
  const availableSources = new Map<string, { id: string; title: string; publisher: string | null }>(sources.items.map((source) => [source.id, { id: source.id, title: source.title, publisher: source.publisher }] as const));
  for (const source of update.sources) {
    availableSources.set(source.id, { id: source.id, title: source.title, publisher: source.publisher });
  }

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href={`/admin/project-updates/${translationId}`} className="text-xs text-[var(--accent)]">← PROJECT UPDATE</Link>
        <p className="eyebrow mb-3 mt-8">{t("REVISION CONTROLLED")}</p>
        <h1 className="section-title mb-3">{t("Edit project update")}</h1>
        <p className="muted mb-8 text-sm">{update.project.name}</p>
        <ProjectUpdateEditor
          projectTranslationId={update.project.id}
          sources={[...availableSources.values()]}
          sourcesHasMore={sources.hasMore}
          initial={{
            id: update.id,
            title: update.title,
            body: update.body,
            sourceReferenceIds: update.sourceReferenceIds,
          }}
        />
      </section>
    </main>
  );
}
