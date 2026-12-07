import Image from "next/image";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";

export const metadata = createPageMetadata({
  title: "About",
  description: "A short introduction to MEMELAND and its perspective on meme culture and DEX markets.",
  path: "/about",
});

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
            width={512} height={512} sizes="(max-width: 720px) 62vw, 340px" />
          <figcaption className="about-meme-culture__caption">{copy.caption}</figcaption>
        </figure>
      </section>
    </PageFrame>
  );
}
