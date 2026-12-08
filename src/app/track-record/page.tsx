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
  return createPageMetadata({
    title: copy.title,
    description: copy.description,
    path: localizePathname("/track-record", locale),
    indexable: false,
  });
}

export default async function TrackRecordPage() {
  const locale = await getRequestLocale();
  const copy = getMessages(locale).performance;

  return (
    <PageFrame
      locale={locale}
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      compact
    >
      <section className="panel max-w-2xl p-8 md:p-10"
        aria-labelledby="performance-notice-title" lang={locale} dir={locale === "fa" ? "rtl" : "ltr"}>
        <h2 id="performance-notice-title" className="text-xl font-semibold">{copy.panelTitle}</h2>
        <p className="muted mt-3 text-sm leading-7">{copy.panelDescription}</p>
      </section>
    </PageFrame>
  );
}
