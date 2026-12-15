import type { ReactNode } from "react";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getThemePreference } from "@/lib/theme";
import { getRequestAdminLocale } from "@/lib/i18n/request";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [adminUser, initialTheme, requestedLocale] = await Promise.all([
    getCurrentAdmin(),
    getThemePreference(),
    getRequestAdminLocale(),
  ]);
  const locale = requestedLocale ?? "en";

  return (
    <>
      {adminUser ? (
        <AdminHeader displayName={adminUser.displayName} role={adminUser.role} initialTheme={initialTheme} locale={locale} />
      ) : null}
      {children}
    </>
  );
}
