import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { PageFrame } from "@/components/page-frame";
import { OpportunityDetailContent } from "@/components/opportunity-detail-content";
import { getCurrentAdmin } from "@/lib/admin-session";
import { contentLocaleSchema } from "@/modules/content/contracts";
import { getAdminProject } from "@/modules/content/project-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project preview | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function AdminProjectPreviewPage({ params }: PageProps) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { translationId } = await params;
  let draft;
  try {
    draft = await getAdminProject(translationId);
  } catch {
    notFound();
  }

  if (draft.status !== "DRAFT") notFound();
  const locale = contentLocaleSchema.parse(draft.locale);

  const previewProject = {
    projectId: draft.projectId,
    slug: draft.slug,
    locale,
    name: draft.name,
    summary: draft.summary,
    publishedAt: draft.publishedAt,
    sources: draft.sources.map(({ title, publisher, canonicalUrl }) => ({ title, publisher, canonicalUrl })),
    opportunity: draft.opportunity,
    thesis: draft.thesis,
    risks: Array.isArray(draft.risks) ? draft.risks.filter((item): item is string => typeof item === "string") : [],
    catalysts: Array.isArray(draft.catalysts) ? draft.catalysts.filter((item): item is string => typeof item === "string") : [],
    seoTitle: draft.seoTitle,
    seoDescription: draft.seoDescription,
    author: { displayName: draft.author.displayName },
    updates: [],
  };

  return (
    <PageFrame locale={locale} eyebrow="PRIVATE PREVIEW" title={draft.name}
      description="This is an unpublished editorial preview. It is visible only to an authenticated administrator and is not publicly indexed."
      compact>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--panel)] p-4 text-xs">
        <span className="font-semibold tracking-wide text-[var(--accent)]">PRIVATE PREVIEW · {draft.status}</span>
        <a href={`/admin/projects/${draft.id}`} className="text-[var(--accent)] hover:underline">{t("Back to CMS ↗")}</a>
      </div>
      <OpportunityDetailContent project={previewProject} calls={[]} locale={locale} />
    </PageFrame>
  );
}
