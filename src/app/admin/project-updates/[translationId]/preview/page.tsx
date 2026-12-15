import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { OpportunityUpdateEntry } from "@/components/opportunity-update-entry";
import { PageFrame } from "@/components/page-frame";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getMessages } from "@/lib/i18n/messages";
import { contentLocaleSchema, richTextDocumentSchema } from "@/modules/content/contracts";
import { getAdminProject, getAdminProjectUpdate } from "@/modules/content/project-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Project update preview | MemeLand Admin",
  robots: { index: false, follow: false, noarchive: true },
};

type PageProps = { params: Promise<{ translationId: string }> };

export default async function AdminProjectUpdatePreviewPage({ params }: PageProps) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const adminLocale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(adminLocale, value);
  const { translationId } = await params;
  let update;
  try {
    update = await getAdminProjectUpdate(translationId);
  } catch {
    notFound();
  }
  if (!update.project) notFound();

  let project;
  try {
    project = await getAdminProject(update.project.id);
  } catch {
    notFound();
  }

  const locale = contentLocaleSchema.parse(update.locale);
  const body = richTextDocumentSchema.safeParse(update.body);
  if (!body.success) notFound();
  const copy = getMessages(locale).updates;
  const publicProjectHref = `/admin/projects/${project.id}`;
  const updateView = {
    id: update.id,
    locale,
    title: update.title,
    body: body.data,
    publishedAt: update.publishedAt,
    author: { displayName: update.author.displayName },
    sources: update.sources.map((source) => ({
      title: source.title,
      publisher: source.publisher,
      canonicalUrl: source.canonicalUrl,
    })),
    project: {
      slug: project.slug,
      name: project.name,
      opportunityType: project.opportunity.opportunityType,
      symbol: project.opportunity.symbol,
      chainId: project.opportunity.chainId,
    },
    projectHref: publicProjectHref,
  };

  return (
    <PageFrame locale={locale} eyebrow="PRIVATE PREVIEW" title={t("Project update preview")}
      description={copy.description} compact>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--panel)] p-4 text-xs">
        <span className="font-semibold tracking-wide text-[var(--accent)]">PRIVATE PREVIEW · {update.status}</span>
        <a href={`/admin/project-updates/${update.id}`} className="text-[var(--accent)] hover:underline">{t("Back to CMS ↗")}</a>
      </div>
      <OpportunityUpdateEntry update={updateView} locale={locale} />
    </PageFrame>
  );
}
