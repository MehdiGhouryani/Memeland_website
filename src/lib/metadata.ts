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
    path === "/" ? title : `${title} | MEMELAND`;

  return {
    title: { absolute: absoluteTitle },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: "MEMELAND",
      title: absoluteTitle,
      description,
      locale: "en_US",
    },
    twitter: {
      card: "summary",
      title: absoluteTitle,
      description,
    },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
  };
}
