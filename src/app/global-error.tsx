"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { RuntimeErrorView } from "@/components/runtime-error-view";
import { getLocaleFromPathname, type SupportedLocale } from "@/lib/i18n/locales";

function routeLocale(pathname: string): SupportedLocale {
  return pathname === "/admin" || pathname.startsWith("/admin/")
    ? "en"
    : getLocaleFromPathname(pathname);
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname() ?? "/";
  const locale = routeLocale(pathname);

  useEffect(() => {
    console.error("MemeLand global error", error);
    // This boundary replaces RootLayout, so its document must restore the
    // explicit preference without depending on server cookies or a provider.
    const lightTheme = document.cookie.split(";")
      .some((cookie) => cookie.trim() === "memeland_theme=light");
    document.documentElement.dataset.theme = lightTheme ? "light" : "dark";
  }, [error]);

  return (
    <html lang={locale === "fa" ? "fa" : "en"} dir={locale === "fa" ? "rtl" : "ltr"}>
      <head>
        {/* RootLayout is unavailable here. Keep the CSP-compatible fallback independent. */}
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/runtime-error-fallback.css" />
      </head>
      <body>
        <RuntimeErrorView locale={locale} onRetry={reset} />
      </body>
    </html>
  );
}
