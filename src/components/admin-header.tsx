"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminSignOutButton } from "./admin-sign-out-button";
import { BrandMark, BrandWordmark } from "./brand-mark";
import { ThemeToggle } from "./theme-toggle";
import { hasAdminPermission } from "@/modules/identity/permissions";

type NavigationItem = { href: string; label: string };
type NavigationGroup = { key: string; label: string; items: NavigationItem[] };

export function AdminHeader({ displayName, role, initialTheme }: { displayName: string; role: string; initialTheme: "dark" | "light" }) {
  const pathname = usePathname() ?? "/admin";

  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const menus = header.current?.querySelectorAll("details");
    function closeMenus(event?: Event) {
      for (const menu of menus ?? []) {
        if (!menu.open || (event?.target instanceof Node && menu.contains(event.target))) continue;
        menu.open = false;
      }
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      for (const menu of menus ?? []) {
        if (menu.open && menu.contains(document.activeElement)) menu.querySelector("summary")?.focus();
      }
      closeMenus();
    }
    closeMenus();
    const breakpoint = window.matchMedia("(max-width: 850px)");
    breakpoint.addEventListener("change", closeMenus);
    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("focusin", closeMenus);
    document.addEventListener("keydown", escape);
    return () => {
      breakpoint.removeEventListener("change", closeMenus);
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("focusin", closeMenus);
      document.removeEventListener("keydown", escape);
    };
  }, [pathname]);

  const dashboardItem: NavigationItem = { href: "/admin", label: "Dashboard" };
  const performanceItems: NavigationItem[] = hasAdminPermission(role, "performance", "readPrivate")
    ? [{ href: "/admin/performance", label: "Performance ledger" }]
    : [];
  const contentItems: NavigationItem[] = [
    { href: "/admin/articles", label: "Research" },
    { href: "/admin/projects", label: "Opportunities" },
    { href: "/admin/project-updates", label: "Project updates" },
    { href: "/admin/calls", label: "Calls" },
    ...performanceItems,
    { href: "/admin/sources", label: "Sources" },
  ];
  const ownerItems: NavigationItem[] = role === "OWNER" ? [
    { href: "/admin/articles/categories", label: "Categories" },
    { href: "/admin/members", label: "Members / VIP" },
    { href: "/admin/team", label: "Admin team" },
    { href: "/admin/audit", label: "Audit log" },
  ] : [];
  const publicItem: NavigationItem = { href: "/", label: "Public site ↗" };

  const mobileGroups: NavigationGroup[] = [
    { key: "overview", label: "Overview navigation", items: [dashboardItem] },
    { key: "content", label: "Content navigation", items: contentItems },
    ...(ownerItems.length > 0 ? [{ key: "owner", label: "Owner controls navigation", items: ownerItems }] : []),
    { key: "external", label: "External navigation", items: [publicItem] },
  ];

  const navigation = [dashboardItem, ...contentItems, ...ownerItems, publicItem] satisfies NavigationItem[];
  const activeHref = navigation
    .filter((item) => item.href !== "/"
      && (item.href === "/admin" ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/")))
    .sort((left, right) => right.href.length - left.href.length)[0]?.href;

  const activeContent = contentItems.find((item) => item.href === activeHref);
  const activeOwner = ownerItems.find((item) => item.href === activeHref);

  function renderNavigationItem(item: NavigationItem) {
    const active = item.href === activeHref;
    return (
      <Link key={item.href} href={item.href} className="admin-nav-link" aria-current={active ? "page" : undefined}>
        {item.label}
      </Link>
    );
  }

  function renderDesktopMenu(label: string, items: NavigationItem[], activeItem: NavigationItem | undefined) {
    return (
      <details className={"admin-nav-menu" + (activeItem ? " admin-nav-menu--active" : "")}>
        <summary aria-current={activeItem ? "page" : undefined}>
          <span className="admin-nav-menu__label">{label}</span>
          <span className="admin-nav-menu__current">{activeItem?.label ?? "Browse"}</span>
        </summary>
        <div className="admin-nav-menu__panel" role="group" aria-label={label + " navigation"}>
          {items.map(renderNavigationItem)}
        </div>
      </details>
    );
  }

  return (
    <header ref={header} className="admin-header border-b border-[var(--line)]">
      <nav className="container admin-header__nav" aria-label="Admin navigation">
        <div className="admin-header__brand-row">
          <Link href="/admin" className="admin-header__brand" aria-label="MemeLand admin workspace">
            <BrandMark />
            <BrandWordmark />
          </Link>
          <details className="admin-header__mobile-menu">
            <summary>ADMIN MENU</summary>
            <div className="admin-header__mobile-panel">
              {mobileGroups.map((group) => (
                <div key={group.key} className="admin-nav-group" role="group" aria-label={group.label}>
                  {group.items.map(renderNavigationItem)}
                </div>
              ))}
            </div>
          </details>
        </div>

        <div className="admin-header__desktop-links">
          {renderNavigationItem(dashboardItem)}
          {renderDesktopMenu("Content", contentItems, activeContent)}
          {ownerItems.length > 0 ? renderDesktopMenu("Administration", ownerItems, activeOwner) : null}
          {renderNavigationItem(publicItem)}
        </div>

        <div className="admin-header__account">
          <span className="muted hidden text-xs sm:inline">{displayName} · {role}</span>
          <ThemeToggle locale="en" initialTheme={initialTheme} />
          <AdminSignOutButton />
        </div>
      </nav>
    </header>
  );
}
