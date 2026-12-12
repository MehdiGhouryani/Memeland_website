import Link from "next/link";
import { formatDate } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/messages";
import { getOpportunityTypeLabel } from "@/lib/i18n/content-labels";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { RichTextRenderer } from "@/modules/content/rich-text-renderer";
import type { RichTextDocument } from "@/modules/content/contracts";
import type { OpportunityType } from "@/modules/content/project-contracts";

export type OpportunityUpdateEntryView = {
  id: string;
  locale: SupportedLocale;
  title: string;
  body: RichTextDocument;
  publishedAt: string | null;
  author: { displayName: string };
  sources: Array<{ title: string; publisher: string | null; canonicalUrl: string }>;
  project: {
    slug: string;
    name: string;
    opportunityType: OpportunityType;
    symbol: string | null;
    chainId: string | null;
  };
  projectHref?: string;
};

export function OpportunityUpdateEntry({
  update,
  locale,
}: {
  update: OpportunityUpdateEntryView;
  locale: SupportedLocale;
}) {
  const copy = getMessages(locale).updates;
  const projectHref = update.projectHref ?? localizePathname("/projects/" + update.project.slug, locale);

  return (
    <article className="updates-entry" lang={update.locale} dir={update.locale === "fa" ? "rtl" : "ltr"}>
      <div className="updates-entry__meta">
        <span className="updates-entry__project-type" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
          {getOpportunityTypeLabel(update.project.opportunityType, locale)}
        </span>
        <span>
          <span lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>{copy.by}</span>{" "}
          <bdi>{update.author.displayName}</bdi>
        </span>
        {update.publishedAt
          ? <time dateTime={update.publishedAt} lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>{formatDate(locale, update.publishedAt)}</time>
          : null}
      </div>
      {update.locale !== locale ? (
        <p className="muted mb-2 text-[10px]" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
          {update.locale === "en" ? getMessages(locale).language.contentEnglish : getMessages(locale).language.contentPersian}
        </p>
      ) : null}
      <h2 className="updates-entry__title">{update.title}</h2>
      <div className="updates-entry__project">
        <Link href={projectHref}>{update.project.name}</Link>
        {update.project.symbol ? <span dir="ltr">{update.project.symbol}</span> : null}
        {update.project.chainId ? <span dir="ltr">{update.project.chainId}</span> : null}
      </div>
      <RichTextRenderer document={update.body} className="updates-entry__body article-copy" />
      {update.sources.length > 0 ? (
        <details className="updates-entry__sources">
          <summary lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>{copy.sources} ({update.sources.length})</summary>
          <ol>
            {update.sources.map((source) => (
              <li key={source.canonicalUrl}>
                <a href={source.canonicalUrl} target="_blank" rel="noopener noreferrer">{source.title} <span aria-hidden="true">↗</span></a>
                {source.publisher ? <span>{source.publisher}</span> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : <p className="updates-entry__no-sources" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>{copy.noSources}</p>}
      <div className="updates-entry__footer" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <Link href={projectHref + "#project-updates-" + update.id}>
          {copy.projectContext} <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
