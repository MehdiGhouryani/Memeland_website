"use client";

import { useEffect, useState } from "react";

type Theme = "dark" | "light";

export function ThemeToggle({ locale, initialTheme }: { locale: "en" | "fa"; initialTheme: Theme }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    const syncTheme = () => {
      setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    };
    syncTheme();
    window.addEventListener("memeland-theme-change", syncTheme);
    return () => window.removeEventListener("memeland-theme-change", syncTheme);
  }, [initialTheme]);

  function toggleTheme() {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = nextTheme;
    window.dispatchEvent(new Event("memeland-theme-change"));
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = "memeland_theme=" + nextTheme + "; Path=/; Max-Age=31536000; SameSite=Lax" + secure;
    setTheme(nextTheme);
  }

  const nextLabel = locale === "fa"
    ? theme === "light" ? "پوسته تیره" : "پوسته روشن"
    : theme === "light" ? "Dark theme" : "Light theme";

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={nextLabel}
      aria-pressed={theme === "light"}
      onClick={toggleTheme}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="theme-toggle__icon">
        {theme === "light" ? (
          <path d="M16.2 12.1A6.7 6.7 0 0 1 7.9 3.8 6.9 6.9 0 1 0 16.2 12.1Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <>
            <circle cx="10" cy="10" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 1.7v2M10 16.3v2M18.3 10h-2M3.7 10h-2M15.9 4.1l-1.4 1.4M5.5 14.5l-1.4 1.4M15.9 15.9l-1.4-1.4M5.5 5.5 4.1 4.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
      </svg>
      <span>{nextLabel}</span>
    </button>
  );
}
