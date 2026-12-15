import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getRequestAdminLocale } from "@/lib/i18n/request";
import { translateAdminText } from "@/lib/i18n/admin-messages";
import { getCurrentAdmin } from "@/lib/admin-session";
import { getAdminUserWithSessions } from "@/modules/identity/admin-team-service";
import { AdminTeamSessionsManager } from "@/modules/identity/admin-team-sessions-manager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin sessions | MemeLand Admin",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ adminId: string }> };

export default async function AdminTeamSessionsPage({ params }: PageProps) {
  const actor = await getCurrentAdmin();
  if (!actor) redirect("/admin/login");
  const locale = (await getRequestAdminLocale()) ?? "en";
  const t = (value: string) => translateAdminText(locale, value);
  if (actor.role !== "OWNER") notFound();

  const { adminId } = await params;
  const admin = await getAdminUserWithSessions(adminId);

  return (
    <main className="min-h-screen">
      <section className="container max-w-5xl py-14">
        <Link href="/admin/team" className="text-xs font-semibold text-[var(--accent)]">{t("← ADMIN TEAM")}</Link>
        <p className="eyebrow mt-8">{t("OWNER-ONLY · SESSION GOVERNANCE")}</p>
        <h1 className="section-title mt-3">{admin.displayName}</h1>
        <p className="muted mt-3 break-all text-sm">{admin.email} · {t(admin.role)}</p>
        <div className="mt-8">
          <AdminTeamSessionsManager admin={admin} currentAdminId={actor.id} />
        </div>
      </section>
    </main>
  );
}
