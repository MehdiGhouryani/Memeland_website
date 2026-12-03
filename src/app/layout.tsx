import type { Metadata } from "next";
import { env } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MEMELAND — Independent Market Research",
    template: "%s | MEMELAND",
  },
  description:
    "Independent research, market intelligence, and transparent analysis for the digital asset economy.",
  metadataBase: new URL(env.APP_URL),
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
