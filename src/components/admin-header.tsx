import Link from "next/link";
import { AdminSignOutButton } from "./admin-sign-out-button";
import { BrandMark, BrandWordmark } from "./brand-mark";

export function AdminHeader({ displayName, role }: { displayName: string; role: string }) {
  const navigation = [
    { href: "/admin/articles", label: "Research" },
    { href: "/admin/projects", label: "Opportunities" },
    { href: "/admin/project-updates", label: "Project updates" },
    { href: "/admin/calls", label: "Calls" },
    { href: "/admin/sources", label: "Sources" },
    ...(role === "OWNER" ? [
      { href: "/admin/audit", label: "Audit log" },
      { href: "/admin/articles/categories", label: "Categories" },
      { href: "/admin/members", label: "Members / VIP" },
    ] : []),
    { href: "/", label: "Public site ↗" },
  ];

  return (
    <header className="admin-header border-b border-[var(--line)]">
      <nav className="container admin-header__nav">
        <div className="admin-header__brand-row">
          <Link href="/admin" className="admin-header__brand" aria-label="MemeLand admin workspace"><BrandMark /><BrandWordmark /></Link>
          <div className="admin-header__desktop-links">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="admin-nav-link">{item.label}</Link>
            ))}
          </div>
          <details className="admin-header__mobile-menu">
            <summary>ADMIN MENU</summary>
            <div className="admin-header__mobile-panel">
              {navigation.map((item) => (
                <Link key={item.href} href={item.href} className="admin-nav-link">{item.label}</Link>
              ))}
            </div>
          </details>
        </div>
        <div className="admin-header__account">
          <span className="muted hidden text-xs sm:inline">{displayName} · {role}</span>
          <AdminSignOutButton />
        </div>
      </nav>
    </header>
  );
}
