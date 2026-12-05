import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import "./globals.css";

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "DEX opportunity intelligence for a fast-moving market. MEMELAND explores emerging tokens and narratives, trading setups and research with context and clear risk awareness.";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "MEMELAND — DEX Opportunity Intelligence & Trading Community",
    template: "%s | MEMELAND",
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    siteName: "MEMELAND",
    title: "MEMELAND — DEX Opportunity Intelligence & Trading Community",
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "MEMELAND — DEX Opportunity Intelligence & Trading Community",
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
