import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { BrandMark } from "@/components/brand-mark";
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
  return createPageMetadata({
    title: copy.titleLead + " " + copy.titleAccent,
    description: copy.description,
    path: localizePathname("/", locale),
  });
}

export default async function Home() {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);
  const homeMessages = messages.home;
  const marketHref = localizePathname("/market", locale);
  const researchHref = localizePathname("/research", locale);
  const updatesHref = localizePathname("/updates", locale);
  const latestUpdates = await getPublishedProjectUpdateSummaries({
    locale,
    page: 1,
    pageSize: 3,
  });

  return (
    <main className="min-h-screen">
      <SiteHeader locale={locale} />

      <section className="container home-hero home-hero--focused home-hero--client">
        <div className="home-hero__copy">
          <p className="eyebrow mb-6">{homeMessages.eyebrow}</p>
          <h1 className="home-hero__title" dir="auto">
            {homeMessages.titleLead}
            <span> {homeMessages.titleAccent}</span>
          </h1>
          <p className="home-hero__description" dir="auto">{homeMessages.description}</p>
          <div className="home-hero__actions">
            <Link href={marketHref} className="button-primary">
              {homeMessages.exploreMarket} <span aria-hidden="true">↗</span>
            </Link>
            <Link href={updatesHref} className="button-secondary">
              {homeMessages.latestUpdates}
            </Link>
          </div>
        </div>
        <div className="home-hero__signature" aria-hidden="true">
          <span className="home-hero__signature-orbit home-hero__signature-orbit--outer" />
          <span className="home-hero__signature-orbit home-hero__signature-orbit--inner" />
          <BrandMark className="home-hero__signature-core" />
          <span className="home-hero__signature-caption">MEMELAND / DEX INTELLIGENCE</span>
        </div>
      </section>

      <section className="container home-latest-updates" aria-labelledby="home-updates-title">
        <div className="home-latest-updates__heading">
          <div>
            <p className="eyebrow mb-3">{homeMessages.whatIsChanging}</p>
            <h2 className="section-title" id="home-updates-title">{homeMessages.latestUpdates}</h2>
          </div>
          <Link href={updatesHref} className="home-latest-updates__all">
            {homeMessages.allUpdates} <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {latestUpdates.items.length > 0 ? (
          <div className="home-update-list">
            {latestUpdates.items.map((update) => (
              <Link
                key={update.id}
                href={localizePathname("/projects/" + update.project.slug, locale) + "#project-updates-" + update.id}
                className="home-update-row"
                lang={update.locale}
                dir={update.locale === "fa" ? "rtl" : "ltr"}
              >
                <div className="home-update-row__meta">
                  <span>{update.project.name}</span>
                  <time dateTime={update.publishedAt}>{formatDate(locale, update.publishedAt)}</time>
                </div>
                {update.locale !== locale ? (
                  <span className="muted text-[10px]">
                    {update.locale === "en" ? messages.language.contentEnglish : messages.language.contentPersian}
                  </span>
                ) : null}
                <h3>{update.title}</h3>
                <span className="home-update-row__arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="home-updates-empty">
            <Image
              src="/brand/memeland-frog-mascot.svg"
              alt=""
              width={80}
              height={84}
              className="home-updates-empty__mascot"
            />
            <p>{homeMessages.updatesEmpty}</p>
          </div>
        )}
      </section>

      <section className="container home-research-entry" aria-labelledby="home-research-title">
        <div className="home-research-entry__intro">
          <p className="eyebrow mb-3">{homeMessages.researchLibrary}</p>
          <h2 className="section-title" id="home-research-title">{homeMessages.researchTitle}</h2>
          <p className="muted">{homeMessages.researchDescription}</p>
        </div>
        <div className="home-research-grid">
          <Link href={researchHref} className="home-research-card">
            <span className="home-research-card__eyebrow">{homeMessages.articlesEyebrow}</span>
            <span className="home-research-card__title">{homeMessages.articlesTitle}</span>
            <span className="home-research-card__description">{homeMessages.articlesDescription}</span>
            <span className="home-research-card__action">{homeMessages.articlesAction} ↗</span>
          </Link>
          <Link href={localizePathname("/projects", locale)} className="home-research-card">
            <span className="home-research-card__eyebrow">{homeMessages.opportunitiesEyebrow}</span>
            <span className="home-research-card__title">{homeMessages.opportunitiesTitle}</span>
            <span className="home-research-card__description">{homeMessages.opportunitiesDescription}</span>
            <span className="home-research-card__action">{homeMessages.opportunitiesAction} ↗</span>
          </Link>
        </div>
      </section>

      <SiteFooter locale={locale} />
    </main>
  );
}
