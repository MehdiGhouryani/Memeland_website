import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { localizePathname } from "@/lib/i18n/locales";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: "MemeLand",
    title: "Page not found | MemeLand",
    description: "The requested page could not be found.",
  },
  twitter: {
    card: "summary",
    title: "Page not found | MemeLand",
    description: "The requested page could not be found.",
  },
};

export default async function NotFound() {
  const locale = await getRequestLocale();
  const messages = getMessages(locale);

  return (
    <main className="min-h-screen flex flex-col">
      <SiteHeader locale={locale} />
      <section className="container flex flex-1 flex-col items-start justify-center py-24">
        <p className="eyebrow">{messages.notFound.eyebrow}</p>
        <h1 className="mt-5 text-6xl font-semibold tracking-tight">{messages.notFound.title}</h1>
        <p className="muted mt-5 max-w-md leading-7">{messages.notFound.description}</p>
        <Link
          href={localizePathname("/", locale)}
          className="mt-8 rounded-full action-primary px-6 py-3 text-xs font-bold text-[var(--accent-foreground)]"
        >
          {messages.notFound.backHome} ↗
        </Link>
      </section>
      <SiteFooter locale={locale} />
    </main>
  );
}
