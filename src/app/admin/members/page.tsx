import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin-header";
import { getCurrentAdmin } from "@/lib/admin-session";
import { listMemberAccounts } from "@/modules/identity/member-service";
import { MemberManager } from "@/modules/identity/member-manager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Members & VIP | MEMELAND Admin",
  robots: { index: false, follow: false },
};

export default async function AdminMembersPage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");
  if (adminUser.role !== "OWNER") notFound();

  const result = await listMemberAccounts();
  return (
    <main className="min-h-screen">
      <AdminHeader displayName={adminUser.displayName} role={adminUser.role} />
      <section className="container max-w-5xl py-14">
        <p className="eyebrow mb-3">OWNER-ONLY ACCESS CONTROL</p>
        <h1 className="section-title">Members & Alpha Plus</h1>
        <p className="muted mb-8 mt-3 max-w-2xl text-sm leading-7">
          Create approved member accounts, grant or revoke Alpha Plus, and optionally set an expiry. Members cannot self-register or assign their own access.
        </p>
        <MemberManager members={result.items} />
      </section>
    </main>
  );
}
