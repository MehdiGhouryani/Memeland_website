import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: "MEMELAND",
    title: "Page not found | MEMELAND",
    description: "The requested page could not be found.",
  },
  twitter: {
    card: "summary",
    title: "Page not found | MEMELAND",
    description: "The requested page could not be found.",
  },
};

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col"><SiteHeader /><section className="container flex flex-1 flex-col items-start justify-center py-24">
      <p className="eyebrow">404 / PAGE NOT FOUND</p>
      <h1 className="mt-5 text-6xl font-semibold tracking-tight">Lost in the noise?</h1>
      <p className="muted mt-5 max-w-md leading-7">
        The page you are looking for may have moved or may no longer be available.
      </p>
      <Link href="/" className="mt-8 rounded-full bg-[var(--accent)] px-6 py-3 text-xs font-bold text-[#0b1713]">
        BACK TO HOME ↗
      </Link>
    </section><SiteFooter /></main>
  );
}
