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
  }, [error]);

  return (
    <html lang={locale === "fa" ? "fa" : "en"} dir={locale === "fa" ? "rtl" : "ltr"}>
      <head>
        <link rel="stylesheet" href="/runtime-error-fallback.css" />
      </head>
      <body>
        <RuntimeErrorView locale={locale} onRetry={reset} />
      </body>
    </html>
  );
}
