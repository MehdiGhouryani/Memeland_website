import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: { default: "MEMELAND — Independent Market Research", template: "%s | MEMELAND" }, description: "Independent research, market intelligence, and transparent analysis for the digital asset economy.", metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"), robots: { index: true, follow: true } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }