import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { formatDate } from "@/lib/i18n/format";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";
import { getPublishedProjectUpdateSummaries } from "@/modules/content/public-dal";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).home;
  return createPageMetadata({ title: copy.titleLead + " " + copy.titleAccent, description: copy.description, path: localizePathname("/", locale) });
}

export default async function Home() {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const copy = messages.home;
  const latestUpdates = await getPublishedProjectUpdateSummaries({ locale, page: 1, pageSize: 3 });

  return (
    <main className="min-h-screen">
      <SiteHeader locale={locale} />
      <section className="container home-hero home-hero--focused home-hero--client">
        <div className="home-hero__copy">
          <p className="eyebrow mb-6">{copy.eyebrow}</p>
          <h1 className="home-hero__title" dir="auto">{copy.titleLead}<span>{copy.titleAccent}</span></h1>
          <p className="home-hero__description" dir="auto">{copy.description}</p>
          <div className="home-hero__actions">
            <Link href={localizePathname("/about", locale)} className="button-primary">{copy.approach} <span aria-hidden="true">↗</span></Link>
            <Link href={localizePathname("/track-record", locale)} className="button-secondary">{copy.trackRecord} <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <div className="home-hero__signature home-hero__signature--art" aria-hidden="true">
          <Image src="/brand/memeland-hero.webp" alt="" fill priority sizes="(max-width: 452px) calc(100vw - 32px), (max-width: 600px) 420px, (max-width: 850px) 224px, 320px" className="home-hero__signature-image" />
          <span className="home-hero__signature-caption">MemeLand / DEX INTELLIGENCE</span>
        </div>
      </section>

      <section className="container home-principles" aria-labelledby="home-principles-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <div className="home-principles__intro"><p className="eyebrow">{copy.principlesEyebrow}</p><h2 id="home-principles-title" className="section-title">{copy.principlesTitle}</h2></div>
        <div className="home-principles__grid">
          <article className="home-principle"><span className="home-principle__index" aria-hidden="true">01</span><h3>{copy.principleResearchTitle}</h3><p>{copy.principleResearchDescription}</p></article>
          <article className="home-principle"><span className="home-principle__index" aria-hidden="true">02</span><h3>{copy.principleEvidenceTitle}</h3><p>{copy.principleEvidenceDescription}</p></article>
          <article className="home-principle"><span className="home-principle__index" aria-hidden="true">03</span><h3>{copy.principleRiskTitle}</h3><p>{copy.principleRiskDescription}</p></article>
        </div>
      </section>

      {latestUpdates.items.length > 0 ? (
        <section className="container home-latest-updates" aria-labelledby="home-updates-title">
          <div className="home-latest-updates__heading">
            <div><p className="eyebrow mb-3">{copy.whatIsChanging}</p><h2 className="section-title" id="home-updates-title">{copy.latestUpdates}</h2></div>
            <Link href={localizePathname("/updates", locale)} className="home-latest-updates__all">{copy.allUpdates} <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="home-update-list">
            {latestUpdates.items.map((update) => (
              <Link key={update.id} href={localizePathname("/projects/" + update.project.slug, locale) + "#project-updates-" + update.id}
                className="home-update-row" lang={update.locale} dir={update.locale === "fa" ? "rtl" : "ltr"}>
                <div className="home-update-row__meta">
                  <span lang={update.locale} dir={update.locale === "fa" ? "rtl" : "ltr"}>{update.project.name}</span>
                  <time dateTime={update.publishedAt} lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>{formatDate(locale, update.publishedAt)}</time>
                </div>
                {update.locale !== locale ? (
                  <span className="muted text-[10px]" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
                    {update.locale === "en" ? messages.language.contentEnglish : messages.language.contentPersian}
                  </span>
                ) : null}
                <h3>{update.title}</h3><span className="home-update-row__arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="container home-research-entry" aria-labelledby="home-research-title">
        <div className="home-research-entry__intro"><p className="eyebrow mb-3">{copy.researchLibrary}</p><h2 className="section-title" id="home-research-title">{copy.researchTitle}</h2><p className="muted">{copy.researchDescription}</p></div>
        <div className="home-research-grid">
          <Link href={localizePathname("/research", locale)} className="home-research-card"><span className="home-research-card__eyebrow">{copy.articlesEyebrow}</span><span className="home-research-card__title">{copy.articlesTitle}</span><span className="home-research-card__description">{copy.articlesDescription}</span><span className="home-research-card__action">{copy.articlesAction} ↗</span></Link>
          <Link href={localizePathname("/projects", locale)} className="home-research-card"><span className="home-research-card__eyebrow">{copy.opportunitiesEyebrow}</span><span className="home-research-card__title">{copy.opportunitiesTitle}</span><span className="home-research-card__description">{copy.opportunitiesDescription}</span><span className="home-research-card__action">{copy.opportunitiesAction} ↗</span></Link>
        </div>
      </section>

      <section className="container home-track-record" aria-labelledby="home-track-record-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <div className="home-track-record__content">
          <p className="eyebrow">{copy.trackRecordEyebrow}</p><h2 id="home-track-record-title">{copy.trackRecordTitle}</h2><p>{copy.trackRecordDescription}</p>
          <Link href={localizePathname("/track-record", locale)} className="home-track-record__link">{copy.trackRecordAction} <span aria-hidden="true">↗</span></Link>
        </div>
      </section>
      <SiteFooter locale={locale} />
    </main>
  );
}
