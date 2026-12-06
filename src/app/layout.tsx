import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import { getRequestLocale } from "@/lib/i18n/request";
import { LOCALE_CONFIG } from "@/lib/i18n/locales";
import "./globals.css";

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "MEMELAND brings together public DEX opportunity research and reviewed updates across selected projects.";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "MEMELAND — DEX Market Insights",
    template: "%s | MEMELAND",
  },
  description: siteDescription,
  icons: {
    icon: [{ url: "/brand/memeland-emblem.svg", type: "image/svg+xml" }],
    shortcut: "/brand/memeland-emblem.svg",
  },
  openGraph: {
    type: "website",
    siteName: "MEMELAND",
    title: "MEMELAND — DEX Market Insights",
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "MEMELAND — DEX Market Insights",
    description: siteDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getRequestLocale();
  const localeConfig = LOCALE_CONFIG[locale];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}#organization`,
        name: "MEMELAND",
        url: siteUrl,
        description: siteDescription,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}#website`,
        url: siteUrl,
        name: "MEMELAND",
        description: siteDescription,
        inLanguage: locale,
        publisher: { "@id": `${siteUrl}#organization` },
      },
    ],
  };

  return (
    <html lang={localeConfig.htmlLang} dir={localeConfig.direction}>
      <body>
        <JsonLd data={structuredData} />
        {children}
      </body>
    </html>
  );
}
