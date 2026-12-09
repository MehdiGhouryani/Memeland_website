"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminSignOutButton } from "./admin-sign-out-button";
import { BrandMark, BrandWordmark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";

type NavigationItem = { href: string; label: string };

export function AdminHeader({ displayName, role }: { displayName: string; role: string }) {
  const pathname = usePathname();
  const ownerNavigation = role === "OWNER" ? [
    { href: "/admin/articles/categories", label: "Categories" },
    { href: "/admin/members", label: "Members / VIP" },
    { href: "/admin/team", label: "Admin team" },
    { href: "/admin/audit", label: "Audit log" },
  ] : [];
  const navigation = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/articles", label: "Research" },
    { href: "/admin/projects", label: "Opportunities" },
    { href: "/admin/project-updates", label: "Project updates" },
    { href: "/admin/calls", label: "Calls" },
    { href: "/admin/sources", label: "Sources" },
    ...ownerNavigation,
    { href: "/", label: "Public site ↗" },
  ];
  const navigationGroups: { label: string; items: NavigationItem[] }[] = [
    { label: "Main workspace navigation", items: navigation.slice(0, 5) },
    { label: "Library and administration navigation", items: navigation.slice(5, -1) },
  ];
  const activeHref = navigation
    .filter((item) =>
      item.href === "/admin"
        ? pathname === item.href
        : item.href !== "/" && (pathname === item.href || pathname.startsWith(`${item.href}/`)),
    )
    .sort((left, right) => right.href.length - left.href.length)[0]?.href;

  function renderNavigationItem(item: NavigationItem) {
    const active = item.href === activeHref;
    return (
      <Link
        key={item.href}
        href={item.href}
        className="admin-nav-link"
        aria-current={active ? "page" : undefined}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <header className="admin-header border-b border-[var(--line)]">
      <nav className="container admin-header__nav" aria-label="Admin navigation">
        <div className="admin-header__brand-row">
          <Link href="/admin" className="admin-header__brand" aria-label="MemeLand admin workspace">
            <BrandMark />
            <BrandWordmark />
          </Link>
          <details className="admin-header__mobile-menu">
            <summary>ADMIN MENU</summary>
            <div className="admin-header__mobile-panel">
              {navigationGroups.map((group) => (
                <div key={group.label} className="admin-nav-group" role="group" aria-label={group.label}>
                  {group.items.map(renderNavigationItem)}
                </div>
              ))}
              <div className="admin-nav-group" role="group" aria-label="External navigation">
                {renderNavigationItem(navigation[navigation.length - 1])}
              </div>
            </div>
          </details>
        </div>

        <div className="admin-header__desktop-links">
          {navigationGroups.map((group) => (
            <div key={group.label} className="admin-nav-group" role="group" aria-label={group.label}>
              {group.items.map(renderNavigationItem)}
            </div>
          ))}
          <div className="admin-nav-group" role="group" aria-label="External navigation">
            {renderNavigationItem(navigation[navigation.length - 1])}
          </div>
        </div>

        <div className="admin-header__account">
          <span className="muted hidden text-xs sm:inline">{displayName} · {role}</span>
          <ThemeToggle locale="en" />
          <AdminSignOutButton />
        </div>
      </nav>
    </header>
  );
}
