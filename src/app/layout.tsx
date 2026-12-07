import type { Metadata } from "next";
import localFont from "next/font/local";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import { getRequestLocale } from "@/lib/i18n/request";
import { LOCALE_CONFIG } from "@/lib/i18n/locales";
import "./globals.css";

const estedad = localFont({
  src: "../../public/fonts/Estedad-Variable.woff2",
  variable: "--font-estedad",
  display: "swap",
  weight: "100 900",
  preload: false,
});

const inter = localFont({
  src: "../../public/fonts/Inter-Variable.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  preload: false,
});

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
    icon: [{ url: "/brand/memeland-emblem.webp", type: "image/webp", sizes: "192x192" }],
    shortcut: "/brand/memeland-emblem.webp",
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
    <html lang={localeConfig.htmlLang} dir={localeConfig.direction} className={`${estedad.variable} ${inter.variable}`}>
      <body>
        <JsonLd data={structuredData} />
        {children}
      </body>
    </html>
  );
}
