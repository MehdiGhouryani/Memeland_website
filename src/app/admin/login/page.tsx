import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { AdminLoginForm } from "./login-form";
import { getCurrentAdmin } from "@/lib/admin-session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin sign in | MEMELAND",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div className="fixed inset-0 grid-lines pointer-events-none" />
      <section className="relative z-10 w-full max-w-md">
        <Link href="/" className="brand-lockup mb-10" aria-label="MEMELAND home">
          <BrandMark />
          <span className="brand-wordmark">MEMELAND</span>
        </Link>
        <p className="eyebrow mb-4">RESTRICTED ACCESS</p>
        <h1 className="display text-5xl">Welcome back.</h1>
        <p className="muted mb-8 mt-4 text-sm leading-7">
          Sign in to the MEMELAND editorial workspace.
        </p>
        <AdminLoginForm />
      </section>
    </main>
  );
}
