import type { Metadata } from "next";
import type { SupportedLocale } from "@/lib/i18n/locales";

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  indexable?: boolean;
  languages?: Partial<Record<SupportedLocale, string>>;
};

export function createPageMetadata({
  title,
  description,
  path,
  indexable = true,
  languages,
}: PageMetadataInput): Metadata {
  const absoluteTitle =
    path === "/" ? title : `${title} | MemeLand`;
  const locale = path === "/en" || path.startsWith("/en/") ? "en_US" : "fa_IR";

  return {
    title: { absolute: absoluteTitle },
    description,
    alternates: {
      canonical: path,
      ...(languages && Object.keys(languages).length > 0
        ? { languages }
        : {}),
    },
    openGraph: {
      type: "website",
      url: path,
      siteName: "MemeLand",
      title: absoluteTitle,
      description,
      locale,
    },
    twitter: {
      card: "summary",
      title: absoluteTitle,
      description,
    },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}
