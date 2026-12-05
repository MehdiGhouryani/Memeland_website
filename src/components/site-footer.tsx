import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";

export function SiteFooter({ locale }: { locale: SupportedLocale }) {
  const messages = getMessages(locale);
  const links = [
    { href: "/research", label: messages.navigation.research },
    { href: "/projects", label: messages.navigation.opportunities },
    { href: "/updates", label: messages.navigation.updates },
    { href: "/calls", label: messages.navigation.publicCalls },
    { href: "/about", label: messages.navigation.about },
    { href: "/contact", label: messages.navigation.contact },
  ];

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <Link href={localizePathname("/", locale)} className="brand-lockup" aria-label={"MEMELAND · " + messages.navigation.home}>
            <span aria-hidden="true" className="brand-mark">
              <span className="brand-mark__core">M</span>
              <span className="brand-mark__orbit" />
            </span>
            <span className="brand-wordmark">MEMELAND</span>
          </Link>
          <nav className="site-footer__links" aria-label={messages.navigation.footer}>
            {links.map((link) => (
              <Link key={link.href} href={localizePathname(link.href, locale)}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="site-footer__bottom">
          <p>{messages.footer.tagline}</p>
          <p>© {new Date().getFullYear()} MEMELAND. {messages.footer.rights}</p>
        </div>
        <p className="site-footer__disclaimer">{messages.footer.disclaimer}</p>
      </div>
    </footer>
  );
}
