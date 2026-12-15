import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark, BrandWordmark } from "@/components/brand-mark";
import { AdminLoginForm } from "./login-form";
import { getCurrentAdmin } from "@/lib/admin-session";
import { ThemeToggle } from "@/components/theme-toggle";
import { AdminLanguageToggle } from "@/components/admin-language-toggle";
import { getThemePreference } from "@/lib/theme";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { getAdminMessages } from "@/lib/i18n/admin-messages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const [initialTheme, requestedLocale] = await Promise.all([
    getThemePreference(),
    getRequestAdminLocale(),
  ]);
  const locale = requestedLocale ?? "en";
  const messages = getAdminMessages(locale);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div className="fixed inset-0 grid-lines pointer-events-none" />
      <section className="relative z-10 w-full max-w-md">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="brand-lockup" aria-label="MemeLand home">
            <BrandMark />
            <BrandWordmark />
          </Link>
          <div className="flex items-center gap-2">
            <AdminLanguageToggle initialLocale={locale} />
            <ThemeToggle locale={locale} initialTheme={initialTheme} />
          </div>
        </div>
        <p className="eyebrow mb-4">{messages.login.eyebrow}</p>
        <h1 className="display text-5xl">{messages.login.title}</h1>
        <p className="muted mb-8 mt-4 text-sm leading-7">
          {messages.login.description}
        </p>
        <AdminLoginForm locale={locale} />
      </section>
    </main>
  );
}
