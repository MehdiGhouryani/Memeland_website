import { supportHandle, supportUrl } from "@/lib/support";
import Link from "next/link";
import { PageFrame } from "@/components/page-frame";
import { MemeLandEmblemScene } from "@/components/brand/memeland-emblem-scene";
import { SocialIcon } from "@/components/social-icon";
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
    <section className="about-social panel" aria-labelledby="about-social-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
      <div className="about-social__intro">
        <h2 id="about-social-title" className="section-title">{locale === "fa" ? "راه‌های ارتباط با ما" : "Connect with us"}</h2>
        <p>{locale === "fa" ? "مطالب ما را دنبال کنید یا با پشتیبانی در ارتباط باشید." : "Follow our updates or get in touch with support."}</p>
      </div>
      <ul className="about-social__list">
        {[
          { href: "https://t.me/memetrend_fa", label: locale === "fa" ? "کانال تلگرام" : "Telegram channel", handle: "@memetrend_fa", platform: "telegram" as const },
          { href: supportUrl, label: locale === "fa" ? "پشتیبانی تلگرام" : "Telegram support", handle: supportHandle, platform: "telegram" as const },
          { href: "https://www.instagram.com/memeland_pro/", label: locale === "fa" ? "اینستاگرام" : "Instagram", handle: "@memeland_pro", platform: "instagram" as const },
        ].map(({ href, label, handle, platform }) => <li key={href}><a className="about-social__link" href={href} target="_blank" rel="noopener noreferrer">
          <span className="about-social__details"><strong>{label}</strong><bdi>{handle}</bdi></span>
          <span className="about-social__icon"><SocialIcon platform={platform} /></span>
        </a></li>)}
      </ul>
    </section>
  </PageFrame>;
}
