import { supportUrl } from "@/lib/support";
import type { Metadata } from "next";
import { PageFrame } from "@/components/page-frame";
import { createPageMetadata } from "@/lib/metadata";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).contact;
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: localizePathname("/contact", locale),
    indexable: false,
  });
}

export default async function ContactPage() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).contact;

  return (
    <PageFrame
      locale={locale}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      compact
    >
      <section className="contact-placeholder panel max-w-2xl p-8 md:p-10"
        aria-labelledby="contact-notice-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <p className="eyebrow">{copy.panelEyebrow}</p>
        <h2 id="contact-notice-title" className="mt-4 text-xl font-semibold">{copy.panelTitle}</h2>
        <p className="muted mt-3 text-sm leading-7">{copy.panelDescription}</p>
        <ul className="mt-5 flex flex-wrap gap-5">
          <li><a href="https://t.me/memetrend_fa">{locale === "fa" ? "کانال تلگرام" : "Telegram channel"} ↗</a></li>
          <li><a href={supportUrl}>{locale === "fa" ? "پشتیبانی تلگرام" : "Telegram support"} ↗</a></li>
          <li><a href="https://www.instagram.com/memeland_pro/">{locale === "fa" ? "اینستاگرام" : "Instagram"} ↗</a></li>
        </ul>
      </section>
    </PageFrame>
  );
}
