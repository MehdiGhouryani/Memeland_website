import type { ReactNode } from "react";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const adminUser = await getCurrentAdmin();

  return (
    <>
      {adminUser ? (
        <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      ) : null}
      {children}
    </>
  );
}
