import Link from "next/link";
import { getRequestLocale } from "@/lib/i18n/request";
import { getMessages } from "@/lib/i18n/messages";
import { localizePathname, type SupportedLocale } from "@/lib/i18n/locales";

type ResearchSection = "articles" | "opportunities" | "updates";

export async function ResearchSectionNav({
  active,
  locale: requestedLocale,
}: {
  active: ResearchSection;
  locale?: SupportedLocale;
}) {
  const locale = requestedLocale ?? await getRequestLocale();
  const messages = getMessages(locale);
  const sections: Array<{ key: ResearchSection; path: string; label: string }> = [
    { key: "articles", path: "/research", label: messages.navigation.research },
    { key: "opportunities", path: "/projects", label: messages.navigation.opportunities },
    { key: "updates", path: "/updates", label: messages.navigation.updates },
  ];

  return (
    <nav className="research-section-nav" aria-label={messages.navigation.research}>
      {sections.map((section) => (
        <Link
          key={section.key}
          href={localizePathname(section.path, locale)}
          aria-current={active === section.key ? "page" : undefined}
          className="research-section-nav__link"
        >
          {section.label}
        </Link>
      ))}
    </nav>
  );
}
