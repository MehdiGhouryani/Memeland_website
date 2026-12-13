import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { getPublishedLocaleAlternates, getPublishedLocaleSwitchLinks, localizePathname } from "@/lib/i18n/locales";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedArticleDetail } from "@/modules/content/public-dal";
import { ResearchArticleTemplate } from "@/components/research-article-template";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ slug: string }> };

async function loadArticle(slug: string, locale: Awaited<ReturnType<typeof getRequestLocale>>) {
  return getPublishedArticleDetail({ locale, slug });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const article = await loadArticle(slug, locale);
  const copy = getMessages(locale).articleDetail;

  if (!article) {
    return { title: copy.notFound + " | MemeLand", robots: { index: false, follow: false } };
  }

  const isMatchingLocale = article.locale === locale;
  const metadata = createPageMetadata({
    title: article.seoTitle ?? article.title,
    description: article.seoDescription ?? article.excerpt,
    path: localizePathname("/research/" + article.slug, article.locale),
    indexable: isMatchingLocale,
    languages: isMatchingLocale
      ? getPublishedLocaleAlternates(article.publishedTranslations, (translationSlug) => "/research/" + translationSlug)
      : undefined,
  });

  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: article.publishedAt,
      authors: [article.author.displayName],
      section: article.category?.label ?? getMessages(article.locale).navigation.research,
    },
    twitter: { ...metadata.twitter, card: "summary" },
  };
}

export default async function ResearchArticlePage({ params }: PageProps) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const article = await loadArticle(slug, locale);
  if (!article) notFound();

  const canonicalPath = localizePathname("/research/" + article.slug, article.locale);
  const canonicalUrl = new URL(canonicalPath, env.APP_URL).toString();
  const languageSwitchLinks = getPublishedLocaleSwitchLinks(
    article.publishedTranslations,
    (translationSlug) => "/research/" + translationSlug,
    "/research",
  );
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${canonicalUrl}#article`,
    headline: article.title,
    description: article.seoDescription ?? article.excerpt,
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    mainEntityOfPage: canonicalUrl,
    author: { "@type": "Person", name: article.author.displayName },
    publisher: { "@type": "Organization", name: "MemeLand", url: env.APP_URL },
    inLanguage: article.locale,
    ...(article.category ? { articleSection: article.category.label } : {}),
    citation: article.sources.map((source) => ({
      "@type": "CreativeWork",
      name: source.title,
      url: source.canonicalUrl,
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <ResearchArticleTemplate article={article} locale={locale} languageSwitchLinks={languageSwitchLinks} />
    </>
  );
}
