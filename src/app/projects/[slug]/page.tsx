import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { OpportunityDetailContent } from "@/components/opportunity-detail-content";
import { PageFrame } from "@/components/page-frame";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { env } from "@/lib/env";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { getPublishedLocaleAlternates, getPublishedLocaleSwitchLinks, localizePathname } from "@/lib/i18n/locales";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedProjectDetail } from "@/modules/content/public-dal";
import { getPublishedCallsForOpportunity } from "@/modules/content/public-call-dal";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };

async function loadProject(slug: string, locale: Awaited<ReturnType<typeof getRequestLocale>>) {
  return getPublishedProjectDetail({ locale, slug });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const project = await loadProject(slug, locale);
  const copy = getMessages(locale).projectDetail;

  if (!project) {
    return { title: copy.notFound + " | MemeLand", robots: { index: false, follow: false } };
  }

  const isMatchingLocale = project.locale === locale;
  return createPageMetadata({
    title: project.seoTitle ?? project.name,
    description: project.seoDescription ?? project.summary,
    path: localizePathname("/projects/" + project.slug, project.locale),
    indexable: isMatchingLocale,
    languages: isMatchingLocale
      ? getPublishedLocaleAlternates(project.publishedTranslations, (translationSlug) => "/projects/" + translationSlug)
      : undefined,
  });
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const project = await loadProject(slug, locale);
  if (!project) notFound();

  const calls = project.opportunity.opportunityType === "TOKEN"
    ? await getPublishedCallsForOpportunity({ projectId: project.projectId, limit: 6 })
    : [];
  const copy = getMessages(locale).projectDetail;
  const canonicalPath = localizePathname("/projects/" + project.slug, project.locale);
  const canonicalUrl = new URL(canonicalPath, env.APP_URL).toString();
  const languageSwitchLinks = getPublishedLocaleSwitchLinks(
    project.publishedTranslations,
    (translationSlug) => "/projects/" + translationSlug,
    "/projects",
  );
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Report",
    "@id": `${canonicalUrl}#report`,
    headline: project.name,
    description: project.seoDescription ?? project.summary,
    datePublished: project.publishedAt,
    dateModified: project.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: project.author.displayName },
    publisher: { "@type": "Organization", name: "MemeLand", url: env.APP_URL },
    inLanguage: project.locale,
    citation: project.sources.map((source) => ({
      "@type": "CreativeWork",
      name: source.title,
      url: source.canonicalUrl,
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <PageFrame locale={locale} eyebrow={copy.eyebrow} title={project.name} description={project.summary} compact languageSwitchLinks={languageSwitchLinks}>
        <ResearchSectionNav active="opportunities" locale={locale} />
        <OpportunityDetailContent project={project} calls={calls} locale={locale} />
      </PageFrame>
    </>
  );
}
