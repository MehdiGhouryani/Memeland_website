import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import "./globals.css";

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "MEMELAND is a simple introduction to DEX market opportunities, calls and research, shaped by meme culture and a risk-aware perspective.";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "MEMELAND — DEX Market Insights",
    template: "%s | MEMELAND",
  },
  description: siteDescription,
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
      inLanguage: "en",
      publisher: { "@id": `${siteUrl}#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <JsonLd data={structuredData} />
        {children}
      </body>
    </html>
  );
}
