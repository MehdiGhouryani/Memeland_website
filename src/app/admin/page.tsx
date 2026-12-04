import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-session";
import { AdminSignOutButton } from "./sign-out-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin workspace | MEMELAND",
  robots: { index: false, follow: false },
};

export default async function AdminHomePage() {
  const adminUser = await getCurrentAdmin();
  if (!adminUser) redirect("/admin/login");

  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)]">
        <nav className="container flex h-[78px] items-center justify-between">
          <Link href="/" className="text-sm font-semibold tracking-[.25em]">MEMELAND</Link>
          <div className="flex items-center gap-5">
            <span className="muted hidden text-xs sm:inline">{adminUser.displayName} · {adminUser.role}</span>
            <AdminSignOutButton />
          </div>
        </nav>
      </header>
      <section className="container py-20">
        <p className="eyebrow mb-4">EDITORIAL WORKSPACE</p>
        <h1 className="display max-w-3xl">Welcome, {adminUser.displayName}.</h1>
        <div className="panel mt-12 max-w-2xl p-8">
          <h2 className="text-xl">Workspace foundation is ready.</h2>
          <p className="muted mt-3 text-sm leading-7">
            Authentication and role-aware access are enabled. Editorial tools remain unavailable until each workflow is connected to its server-side permission, ownership, review and audit checks.
          </p>
        </div>
      </section>
    </main>
  );
}
