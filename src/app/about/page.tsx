import Image from "next/image";
import { PageFrame } from "@/components/page-frame";
import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).about;
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: localizePathname("/about", locale),
  });
}

export default async function AboutPage() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).about;

  return (
    <PageFrame locale={locale} eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <section className="about-meme-culture" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}
        aria-labelledby="about-meme-culture-title">
        <div className="about-meme-culture__copy">
          <p className="eyebrow">{copy.memeEyebrow}</p>
          <h2 className="about-meme-culture__title" id="about-meme-culture-title">{copy.memeTitle}</h2>
          <p className="about-meme-culture__description">{copy.memeDescription}</p>
          <p className="about-meme-culture__note">{copy.memeNote}</p>
        </div>
        <figure className="about-meme-culture__art">
          <Image src="/brand/memeland-frog-coin.webp" alt={copy.imageAlt}
            width={288} height={288} sizes="(max-width: 720px) 62vw, 288px" />
          <figcaption className="about-meme-culture__caption">{copy.caption}</figcaption>
        </figure>
      </section>
    </PageFrame>
  );
}
