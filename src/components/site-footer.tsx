import Link from "next/link";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";
import { BrandMark, BrandWordmark } from "./brand-mark";
import { SocialIcon } from "./social-icon";

export function SiteFooter({ locale }: { locale: SupportedLocale }) {
  const messages = getMessages(locale);
  const links = [
    { href: "/about", label: messages.navigation.about },
    { href: "/track-record", label: messages.navigation.trackRecord },
    { href: "/research", label: messages.navigation.research },
    { href: "/market", label: messages.navigation.market },
    { href: "/contact", label: messages.navigation.contact },
  ];
  const socialLinks = [
    {
      href: "https://t.me/memetrend_fa",
      label: locale === "fa" ? "کانال تلگرام MemeLand" : "MemeLand Telegram channel",
      platform: "telegram" as const,
    },
    {
      href: "https://www.instagram.com/memeland_pro/",
      label: locale === "fa" ? "اینستاگرام MemeLand" : "MemeLand on Instagram",
      platform: "instagram" as const,
    },
  ];

  return <footer className="site-footer"><div className="container">
    <div className="site-footer__top">
      <Link href={localizePathname("/", locale)} className="brand-lockup" aria-label={"MemeLand · " + messages.navigation.home}><BrandMark /><BrandWordmark /></Link>
      <nav className="site-footer__links" aria-label={messages.navigation.footer}>{links.map((link) => <Link key={link.href} href={localizePathname(link.href, locale)}>{link.label}</Link>)}</nav>
      <nav className="site-footer__socials" aria-label={locale === "fa" ? "شبکه‌های اجتماعی" : "Social media"}>
        {socialLinks.map((link) => <a
          key={link.platform}
          className="site-footer__social-link"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label}
          title={link.label}
        ><SocialIcon platform={link.platform} /></a>)}
      </nav>
    </div>
    <div className="site-footer__bottom"><p>{messages.footer.tagline}</p><p>© {new Date().getFullYear()} MemeLand. {messages.footer.rights}</p></div>
    <p className="site-footer__disclaimer">{messages.footer.disclaimer}</p>
  </div></footer>;
}
