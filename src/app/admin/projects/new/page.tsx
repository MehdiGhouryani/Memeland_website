import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin, requireAdminPermission } from "@/lib/admin-session";
import { listSourceOptions } from "@/modules/content/source-reference-service";
import { ProjectEditor } from "@/modules/content/project-editor";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "New project | MemeLand Admin",
  robots: { index: false, follow: false },
};

export default async function NewProjectPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  await requireAdminPermission("projects", "create");
  const sources = await listSourceOptions({ page: 1, pageSize: 50 });

  return (
    <main className="min-h-screen">
      <section className="container max-w-4xl py-14">
        <Link href="/admin/projects" className="text-xs text-[var(--accent)]">← PROJECTS</Link>
        <p className="eyebrow mb-3 mt-8">{t("PRIVATE PROJECT DRAFT")}</p>
        <h1 className="section-title mb-8">{t("New project")}</h1>
        <ProjectEditor sources={sources.items} sourcesHasMore={sources.hasMore} />
      </section>
    </main>
  );
}
