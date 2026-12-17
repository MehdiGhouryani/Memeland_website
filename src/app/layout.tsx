import type { Metadata } from "next";
import localFont from "next/font/local";
import { JsonLd } from "@/components/json-ld";
import { shareImage } from "@/lib/metadata";
import { env } from "@/lib/env";
import { getRequestAdminLocale, getRequestLocale } from "@/lib/i18n/request";
import { LOCALE_CONFIG } from "@/lib/i18n/locales";
import { getThemePreference } from "@/lib/theme";
import "./globals.css";
import "../styles/site-footer.css";
import "../styles/mobile-navigation.css";

const estedad = localFont({
  src: "../../public/fonts/Estedad-Variable.woff2",
  variable: "--font-estedad",
  display: "swap",
  weight: "100 900",
  preload: false,
});

const inter = localFont({
  src: "../../public/fonts/Inter-Variable.woff2",
  variable: "--font-inter-full",
  // Request the full face only for remaining blocks present in its cmap.
  declarations: [{
    prop: "unicode-range",
    value: "U+0250-02FF,U+0370-05FF,U+0E00-0EFF,U+1D00-1DFF,U+1F00-1FFF,U+2600-2EFF,U+A600-A9FF,U+E000-F6FF,U+1F100-1F1FF,U+1F800-1F8FF",
  }],
  display: "optional",
  weight: "100 900",
  preload: false,
});

const interLatin = localFont({
  src: "../../public/fonts/Inter-Latin.woff2",
  variable: "--font-inter-latin",
  adjustFontFallback: false,
  display: "optional",
  weight: "100 900",
  preload: false,
});

const spaceGrotesk = localFont({
  src: "../../public/fonts/SpaceGrotesk-Variable.woff2",
  variable: "--font-space-grotesk",
  display: "swap",
  weight: "300 700",
  preload: false,
});

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "MemeLand shares research on DEX markets, project updates and the risks behind them.";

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
    images: [shareImage(true)],
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    images: [shareImage(true)],
    title: "MemeLand — DEX Market Insights",
    description: siteDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [locale, adminLocale, theme] = await Promise.all([
    getRequestLocale(),
    getRequestAdminLocale(),
    getThemePreference(),
  ]);
  const documentLocaleConfig = LOCALE_CONFIG[adminLocale ?? locale];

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
    <html lang={documentLocaleConfig.htmlLang} dir={documentLocaleConfig.direction} data-theme={theme} className={`${estedad.variable} ${interLatin.variable} ${inter.variable} ${spaceGrotesk.variable}`}>
      <body>
        <JsonLd data={structuredData} />
        {children}
      </body>
    </html>
  );
}
