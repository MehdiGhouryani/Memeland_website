import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { env } from "@/lib/env";
import "./globals.css";

const siteUrl = new URL("/", env.APP_URL).toString();
const siteDescription =
  "Independent digital-asset research, market intelligence, and transparent analysis. Evidence-led perspectives with explicit risks and limitations.";

export const metadata: Metadata = {
  metadataBase: new URL(env.APP_URL),
  title: {
    default: "MEMELAND — Independent Digital Asset Research",
    template: "%s | MEMELAND",
  },
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "MEMELAND",
    title: "MEMELAND — Independent Digital Asset Research",
    description: siteDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "MEMELAND — Independent Digital Asset Research",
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
