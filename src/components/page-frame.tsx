import { getRequestLocale } from "@/lib/i18n/request";
import type { LanguageSwitchLinks, SupportedLocale } from "@/lib/i18n/locales";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export async function PageFrame({
  eyebrow,
  title,
  description,
  children,
  layout = "default",
  compact = false,
  marketLayout = false,
  locale: requestedLocale,
  languageSwitchLinks,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  layout?: "default" | "article";
  compact?: boolean;
  marketLayout?: boolean;
  locale?: SupportedLocale;
  languageSwitchLinks?: LanguageSwitchLinks;
}) {
  const locale = requestedLocale ?? await getRequestLocale();

  return (
    <main className={"min-h-screen page-frame" + (layout === "article" ? " page-frame--article" : "")}>
      <SiteHeader locale={locale} languageSwitchLinks={languageSwitchLinks} />
      <section className={"container page-intro" + (compact ? " page-intro--compact" : "") + (marketLayout ? " page-intro--market" : "")}>
        <header className="page-intro__heading">
          <p className={compact ? "eyebrow page-intro__eyebrow--compact" : "eyebrow mb-5"}>{eyebrow}</p>
          <h1 className="display max-w-4xl" dir="auto">{title}</h1>
          <p className={compact ? "muted page-intro__description--compact" : "muted mt-7 max-w-2xl text-base leading-8"} dir="auto">{description}</p>
        </header>
        <div className={compact ? "page-intro__content page-intro__content--compact" : "page-intro__content mt-16"}>{children}</div>
      </section>
      <SiteFooter locale={locale} />
    </main>
  );
}
