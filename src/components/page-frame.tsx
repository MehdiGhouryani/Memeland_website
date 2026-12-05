import { getRequestLocale } from "@/lib/i18n/request";
import type { SupportedLocale } from "@/lib/i18n/locales";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export async function PageFrame({
  eyebrow,
  title,
  description,
  children,
  layout = "default",
  locale: requestedLocale,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  layout?: "default" | "article";
  locale?: SupportedLocale;
}) {
  const locale = requestedLocale ?? await getRequestLocale();

  return (
    <main className={"min-h-screen page-frame" + (layout === "article" ? " page-frame--article" : "")}>
      <SiteHeader locale={locale} />
      <section className="container page-intro">
        <header className="page-intro__heading">
          <p className="eyebrow mb-5">{eyebrow}</p>
          <h1 className="display max-w-4xl" dir="auto">{title}</h1>
          <p className="muted mt-7 max-w-2xl text-base leading-8" dir="auto">{description}</p>
        </header>
        <div className="page-intro__content mt-16">{children}</div>
      </section>
      <SiteFooter locale={locale} />
    </main>
  );
}
