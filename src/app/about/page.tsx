import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { MemeLandEmblemScene } from "@/components/brand/memeland-emblem-scene";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).about;
  return createPageMetadata({ title: copy.title, description: copy.description, path: localizePathname("/about", locale) });
}
export default async function AboutPage() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).about;
  return <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
    <section className="about-meme-culture" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} aria-labelledby="about-meme-culture-title">
      <div className="about-meme-culture__copy">
        <p className="eyebrow">{copy.memeEyebrow}</p><h2 className="about-meme-culture__title" id="about-meme-culture-title">{copy.memeTitle}</h2>
        <p className="about-meme-culture__description">{copy.memeDescription}</p><p className="about-meme-culture__note">{copy.memeNote}</p>
      </div>
      <figure className="about-meme-culture__art"><MemeLandEmblemScene alt={copy.imageAlt} /><figcaption className="about-meme-culture__caption">{copy.caption}</figcaption></figure>
    </section>
    <section className="about-principles" aria-labelledby="about-principles-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <div className="about-principles__intro"><p className="eyebrow">{copy.missionEyebrow}</p><h2 id="about-principles-title" className="section-title">{copy.missionTitle}</h2><p className="muted">{copy.missionDescription}</p></div>
      <div className="about-principles__grid">
        <article><h3>{copy.principleResearchTitle}</h3><p>{copy.principleResearchDescription}</p></article>
        <article><h3>{copy.principleEvidenceTitle}</h3><p>{copy.principleEvidenceDescription}</p></article>
        <article><h3>{copy.principleRiskTitle}</h3><p>{copy.principleRiskDescription}</p></article>
      </div>
      <Link href={localizePathname("/track-record", locale)} className="about-principles__link">{copy.trackRecordLink} <span aria-hidden="true">↗</span></Link>
    </section>
    <section className="panel p-8" aria-labelledby="about-social-title">
      <h2 id="about-social-title" className="section-title">{locale === "fa" ? "راه‌های ارتباط با ما" : "Connect with us"}</h2>
      <ul className="mt-4 flex flex-wrap gap-5">
        <li><a href="https://t.me/memetrend_fa">{locale === "fa" ? "کانال تلگرام" : "Telegram channel"} ↗</a></li>
        <li><a href="https://t.me/memeland_assist">{locale === "fa" ? "پشتیبانی تلگرام" : "Telegram support"} ↗</a></li>
        <li><a href="https://www.instagram.com/memeland_pro/">{locale === "fa" ? "اینستاگرام" : "Instagram"} ↗</a></li>
      </ul>
    </section>
  </PageFrame>;
}
