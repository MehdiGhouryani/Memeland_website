import type { ReactNode } from "react";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getThemePreference } from "@/lib/theme";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [adminUser, initialTheme] = await Promise.all([getCurrentAdmin(), getThemePreference()]);

  return (
    <>
      {adminUser ? (
        <AdminHeader displayName={adminUser.displayName} role={adminUser.role} initialTheme={initialTheme} />
      ) : null}
      {children}
    </>
  );
}
