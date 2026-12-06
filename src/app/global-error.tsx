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

const fallbackStyles = `
  :root { color-scheme: dark; }
  body { margin: 0; background: #090d12; color: #f3f5f6; font-family: Arial, Tahoma, sans-serif; }
  .runtime-error { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #090d12; color: #f3f5f6; }
  .runtime-error__panel { width: min(100%, 660px); padding: 28px; border: 1px solid rgba(190,208,222,.16); border-radius: 20px; background: linear-gradient(145deg,#151f2a,#0d131b); }
  .runtime-error__brand { display: flex; align-items: center; gap: 11px; margin-bottom: 30px; color: #f3f5f6; font-size: 12px; font-weight: 800; letter-spacing: .16em; }
  .brand-mark { display: inline-grid; width: 36px; height: 36px; place-items: center; }
  .brand-mark img { width: 100%; height: 100%; object-fit: contain; }
  .eyebrow { color: #b7e3cf; font-size: 11px; font-weight: 700; }
  .runtime-error__title { margin-top: 12px; font-size: clamp(25px,4.5vw,36px); line-height: 1.4; }
  .runtime-error__description { margin-top: 14px; color: #9aa8b5; font-size: 14px; line-height: 1.9; }
  .runtime-error__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 28px; }
  .runtime-error__actions button,.runtime-error__actions a { min-height: 42px; display: inline-flex; align-items: center; justify-content: center; padding: 0 18px; border-radius: 999px; font: inherit; font-size: 13px; text-decoration: none; cursor: pointer; }
  .runtime-error__actions button { border: 0; background: #b7e3cf; color: #0b1713; }
  .runtime-error__actions a { border: 1px solid rgba(190,208,222,.22); color: #f3f5f6; }
  @media (max-width: 600px) { .runtime-error__panel { padding: 22px; } .runtime-error__actions { flex-direction: column; align-items: stretch; } }
`;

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
    console.error("MEMELAND global error", error);
  }, [error]);

  return (
    <html lang={locale === "fa" ? "fa" : "en"} dir={locale === "fa" ? "rtl" : "ltr"}>
      <body>
        <style>{fallbackStyles}</style>
        <RuntimeErrorView locale={locale} onRetry={reset} />
      </body>
    </html>
  );
}
