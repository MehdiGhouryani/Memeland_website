import Link from "next/link";
import { AdminSignOutButton } from "./admin-sign-out-button";

export function AdminHeader({ displayName, role }: { displayName: string; role: string }) {
  return (
    <header className="border-b border-[var(--line)]">
      <nav className="container flex min-h-[78px] flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-8">
          <Link href="/admin" className="text-sm font-semibold tracking-[.25em]">MEMELAND</Link>
          <div className="flex flex-wrap gap-4 text-xs text-[var(--muted)]">
            <Link href="/admin/articles" className="hover:text-[var(--accent)]">Research</Link>
            <Link href="/admin/projects" className="hover:text-[var(--accent)]">Opportunities</Link>
            <Link href="/admin/calls" className="hover:text-[var(--accent)]">Calls</Link>
            <Link href="/admin/sources" className="hover:text-[var(--accent)]">Sources</Link>
            {role === "OWNER" ? <Link href="/admin/articles/categories" className="hover:text-[var(--accent)]">Categories</Link> : null}
            {role === "OWNER" ? <Link href="/admin/members" className="hover:text-[var(--accent)]">Members / VIP</Link> : null}
            <Link href="/" className="hover:text-[var(--accent)]">Public site ↗</Link>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <span className="muted hidden text-xs sm:inline">{displayName} · {role}</span>
          <AdminSignOutButton />
        </div>
      </nav>
    </header>
  );
}
