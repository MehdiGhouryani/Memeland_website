import type { Metadata } from "next";

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  indexable?: boolean;
};

export function createPageMetadata({
  title,
  description,
  path,
  indexable = true,
}: PageMetadataInput): Metadata {
  const absoluteTitle =
    path === "/" ? title : `${title} | MemeLand`;
  const locale = path === "/en" || path.startsWith("/en/") ? "en_US" : "fa_IR";

  return {
    title: { absolute: absoluteTitle },
    description,
    alternates: { canonical: path },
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
