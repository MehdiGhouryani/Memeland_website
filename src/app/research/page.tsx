import Link from "next/link";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { BrandEmptyState } from "@/components/brand-empty-state";
import { ResearchSectionNav } from "@/components/research-section-nav";
import { createPageMetadata } from "@/lib/metadata";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { getPublishedArticleSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";

type PageProps = { searchParams: Promise<{ page?: string }> };

function requestedPage(value: string | undefined) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
}

function researchHref(locale: SupportedLocale, pageNumber: number) {
  return localizePathname("/research", locale) + (pageNumber > 1 ? "?page=" + pageNumber : "");
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const pageNumber = requestedPage(params.page);
  const page = await getPublishedArticleSummaries({ locale, page: pageNumber, pageSize: 24 });
  const copy = getMessages(locale).research;
  const canonicalLocale = page.items[0]?.locale ?? locale;
  const canonicalPath = researchHref(canonicalLocale, pageNumber);
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: canonicalPath,
    indexable: pageNumber === 1 && page.items.length > 0 && page.items.every((item) => item.locale === locale),
  });
}

export default async function ResearchPage({ searchParams }: PageProps) {
  const [params, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const pageNumber = requestedPage(params.page);
  const page = await getPublishedArticleSummaries({ locale, page: pageNumber, pageSize: 24 });
  const allMessages = getMessages(locale);
  const copy = allMessages.research;
  const path = localizePathname("/research", locale);
  const pageHref = (value: number) => researchHref(locale, value);

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description} compact
      languageSwitchLinks={{ fa: researchHref("fa", pageNumber), en: researchHref("en", pageNumber) }}>
      <ResearchSectionNav active="articles" locale={locale} />

      {page.items.length === 0 && pageNumber === 1 ? (
        <BrandEmptyState eyebrow={copy.articles} title={copy.noArticles} description={copy.noArticlesDescription} />
      ) : page.items.length === 0 ? (
        <div className="panel p-8">
          <h2 className="text-xl">{copy.noMoreArticles}</h2>
          <Link href={path} className="mt-5 inline-flex text-xs text-[var(--accent)]">{copy.returnFirstPage}</Link>
        </div>
      ) : (
        <>
          <div className={"research-card-grid" + (page.items.length === 1 ? " research-card-grid--single" : "")}>
            {page.items.map((article) => (
              <article key={article.locale + "-" + article.slug} className="research-card" lang={article.locale} dir={article.locale === "fa" ? "rtl" : "ltr"}>
                <div className="research-card__meta">
                  {article.category ? <span className="research-card__category">{article.category.label}</span> : null}
                  <time dateTime={article.publishedAt}>{formatDate(locale, article.publishedAt, { dateStyle: "medium" })}</time>
                  {article.featured ? <span className="research-card__featured">{copy.featured}</span> : null}
                </div>
                <h2 className="research-card__title">
                  <Link href={localizePathname("/research/" + article.slug, locale)}>{article.title}</Link>
                </h2>
                {article.locale !== locale ? (
                  <p lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} className="muted mt-2 text-xs">{article.locale === "en" ? allMessages.language.contentEnglish : allMessages.language.contentPersian}</p>
                ) : null}
                <p className="research-card__excerpt">{article.excerpt}</p>
                <div className="research-card__footer">
                  <span>{article.sources.length} {copy.citedSources}</span>
                  <span className="directory-action" aria-hidden="true" lang={locale}>{copy.readArticle} ↗</span>
                </div>
              </article>
            ))}
          </div>
          {(pageNumber > 1 || page.hasMore) && <nav aria-label={copy.pagination} className="research-pagination">
            {pageNumber > 1 ? <Link href={pageHref(pageNumber - 1)}>← {copy.newer}</Link> : <span />}
            <span>{copy.page} {pageNumber}</span>
            {page.hasMore ? <Link href={pageHref(pageNumber + 1)}>{copy.older} →</Link> : <span />}
          </nav>}
        </>
      )}
    </PageFrame>
  );
}
