import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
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

const spaceGrotesk = localFont({
  src: "../../public/fonts/SpaceGrotesk-Variable.ttf",
  variable: "--font-space-grotesk",
  display: "swap",
  weight: "300 700",
  preload: false,
});

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "MemeLand brings together public DEX opportunity research and reviewed updates across selected projects.";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "MemeLand — DEX Market Insights",
    template: "%s | MemeLand",
  },
  description: siteDescription,
  icons: {
    icon: [{ url: "/brand/memeland-emblem.webp", type: "image/webp", sizes: "192x192" }],
    shortcut: "/brand/memeland-emblem.webp",
  },
  openGraph: {
    type: "website",
    siteName: "MemeLand",
    title: "MemeLand — DEX Market Insights",
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "MemeLand — DEX Market Insights",
    description: siteDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getRequestLocale();
  const localeConfig = LOCALE_CONFIG[locale];
  const cookieStore = await cookies();
  const theme = cookieStore.get("memeland_theme")?.value === "light" ? "light" : "dark";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}#organization`,
        name: "MemeLand",
        url: siteUrl,
        description: siteDescription,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}#website`,
        url: siteUrl,
        name: "MemeLand",
        description: siteDescription,
        inLanguage: locale,
        publisher: { "@id": `${siteUrl}#organization` },
      },
    ],
  };

  return (
    <html lang={localeConfig.htmlLang} dir={localeConfig.direction} data-theme={theme} className={`${estedad.variable} ${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        <JsonLd data={structuredData} />
        {children}
      </body>
    </html>
  );
}
