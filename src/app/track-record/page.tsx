import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).performance;
  return createPageMetadata({ title: copy.title, description: copy.description, path: localizePathname("/track-record", locale), indexable: false });
}
export default async function TrackRecordPage() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).performance;
  return <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description} compact>
    <div className="track-record-page" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <section className="track-record-status" aria-labelledby="performance-notice-title"><p className="eyebrow">{copy.statusLabel}</p><h2 id="performance-notice-title">{copy.panelTitle}</h2><p>{copy.panelDescription}</p></section>
      <section className="track-record-method" aria-labelledby="performance-method-title">
        <div className="track-record-method__intro"><p className="eyebrow">{copy.methodEyebrow}</p><h2 id="performance-method-title">{copy.methodTitle}</h2></div>
        <div className="track-record-method__grid">
          <article><span aria-hidden="true">01</span><h3>{copy.priceMovementTitle}</h3><p>{copy.priceMovementDescription}</p></article>
          <article><span aria-hidden="true">02</span><h3>{copy.paperSignalTitle}</h3><p>{copy.paperSignalDescription}</p></article>
          <article><span aria-hidden="true">03</span><h3>{copy.actualExecutionTitle}</h3><p>{copy.actualExecutionDescription}</p></article>
        </div>
      </section>
      <p className="track-record-note">{copy.publicationNote}</p>
    </div>
  </PageFrame>;
}
