import type { Metadata } from "next";
import type { SupportedLocale } from "@/lib/i18n/locales";

// Next resolves this public path against the canonical APP_URL from the root layout.
export function shareImage(english: boolean) {
  return {
    url: "/brand/memeland-share-v1.png",
    width: 320,
    height: 320,
    type: "image/png",
    alt: english ? "MemeLand logo" : "نشان میم‌لند",
  };
}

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

  const english = locale === "en_US";
  const home = path === "/" || path === "/en";
  const preview = {
    title: home ? (english ? "MemeLand" : "میم‌لند | MemeLand") : absoluteTitle,
    description: home
      ? (english ? "DEX projects, market updates and risk analysis." : "بررسی پروژه‌های DEX، تغییرات بازار و ریسک‌های هر پروژه.")
      : description,
    images: [shareImage(english)],
  };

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
      ...preview,
      locale,
    },
    twitter: {
      card: "summary",
      ...preview,
    },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}
