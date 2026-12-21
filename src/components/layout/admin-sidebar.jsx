"use client";

import {
  Bike,
  ChevronsLeft,
  ChevronsRight,
  CircleDot,
  ClipboardList,
  LogOut,
  MapPin,
  Menu,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils/format";

const NAV_ITEMS = [
  {
    href: "/admin/tyres/bike",
    label: "Bike Tyres",
    icon: Bike,
  },
  {
    href: "/admin/tyres/scooty",
    label: "Scooty Tyres",
    icon: CircleDot,
  },
  {
    href: "/admin/tyres/other",
    label: "Other Tyres",
    icon: Truck,
  },
  {
    href: "/admin/inquiries",
    label: "Inquiries",
    icon: ClipboardList,
  },
  {
    href: "/admin/hubs",
    label: "Shop Config",
    icon: MapPin,
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const renderNavLinks = (isCollapsed = false, onNavigate) => (
    <nav
      aria-label="Admin sections"
      className="flex flex-col gap-1.5 px-3 py-4"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              isCollapsed && "justify-center px-2",
              isActive
                ? "bg-surface text-text shadow-xs"
                : "text-text-muted hover:bg-surface/60 hover:text-text",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                isActive
                  ? "text-primary"
                  : "text-text-muted group-hover:text-text",
              )}
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
            {isActive && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 bottom-1 h-[1.5px] rounded-full bg-primary"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );

  const renderSignOut = (isCollapsed = false) => (
    <div className="border-t border-border p-3">
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        title={isCollapsed ? "Sign Out" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface hover:text-text disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          isCollapsed && "justify-center px-2",
        )}
      >
        <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
        {!isCollapsed && (
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        )}
      </button>
    </div>
  );

  const renderSignOut = (isCollapsed = false) => (
    <div className="border-t border-border p-3">
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        title={isCollapsed ? "Sign Out" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-muted transition-colors hover:bg-surface hover:text-text disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          isCollapsed && "justify-center px-2",
        )}
      >
        <LogOut aria-hidden="true" className="h-4 w-4 shrink-0" />
        {!isCollapsed && <span>{signingOut ? "Signing out..." : "Sign Out"}</span>}
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-border bg-background-subtle px-4 py-3 md:hidden">
        <span className="text-xs font-semibold tracking-widest text-text-muted uppercase">
          SaharaTyre
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Menu aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-text/30"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-background-subtle">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <span className="text-xs font-semibold tracking-widest text-text-muted uppercase">
                MENU
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-surface hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(false, () => setMobileOpen(false))}
            </div>
            {renderSignOut(false)}
          </aside>
        </div>
      )}

      {/* Desktop slim collapsible sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-background-subtle transition-[width] duration-200 md:flex",
          collapsed ? "w-[68px]" : "w-[228px]",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-border px-4",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed && (
            <span className="text-xs font-semibold tracking-widest text-text-muted uppercase">
              MENU
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {collapsed ? (
              <ChevronsRight aria-hidden="true" className="h-4 w-4" />
            ) : (
              <ChevronsLeft aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {renderNavLinks(collapsed)}
        </div>
        {renderSignOut(collapsed)}
      </aside>
    </>
  );
}
