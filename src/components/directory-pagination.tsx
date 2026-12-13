import Link from "next/link";
import { formatCount } from "@/lib/i18n/format";
import { LOCALE_CONFIG, type SupportedLocale } from "@/lib/i18n/locales";

type Props = {
  locale: SupportedLocale;
  className: string;
  page: number;
  hasMore: boolean;
  href: (page: number) => string;
  label: string;
  pageLabel: string;
  newer: string;
  older: string;
};

export function DirectoryPagination({ locale, className, page, hasMore, href, label, pageLabel, newer, older }: Props) {
  if (page === 1 && !hasMore) return null;
  const rtl = LOCALE_CONFIG[locale].direction === "rtl";
  return (
    <nav className={className} aria-label={label}>
      {page > 1 ? (
        <Link rel="prev" href={href(page - 1)}><span aria-hidden="true">{rtl ? "→" : "←"}</span> {newer}</Link>
      ) : <span />}
      <span aria-current="page">{pageLabel} {formatCount(locale, page)}</span>
      {hasMore ? (
        <Link rel="next" href={href(page + 1)}>{older} <span aria-hidden="true">{rtl ? "←" : "→"}</span></Link>
      ) : <span />}
    </nav>
  );
}
