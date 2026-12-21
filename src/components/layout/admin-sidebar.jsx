"use client";

import {
  Bike,
  Car,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  LogOut,
  MapPin,
  Menu,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils/format";

const SIDEBAR_COLLAPSE_KEY = "saharatyre:admin:sidebar_collapsed";

function ScootyIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="6.5" cy="17.5" r="2.5" />
      <circle cx="18" cy="17.5" r="2.5" />
      <path d="M9 17.5h6.5" />
      <path d="M6.5 15V12a2 2 0 0 1 2-2h3l1.5 4.5" />
      <path d="M16 15l-1.2-7.5H17" />
      <path d="M14.5 6.5h2.5" />
    </svg>
  );
}

function CommercialIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 15V8a2 2 0 0 1 2-2h9v9H3Z" />
      <path d="M14 9h4.2a2 2 0 0 1 1.7 1l1.1 2v3h-7V9Z" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17.5" cy="17" r="2" />
      <path d="M9 17h6.5" />
    </svg>
  );
}

const CATALOG_ITEMS = [
  { key: "bike", href: "/admin/tyres/bike", label: "Bike Tyres", icon: Bike },
  {
    key: "scooty",
    href: "/admin/tyres/scooty",
    label: "Scooty Tyres",
    icon: ScootyIcon,
  },
  { key: "car", href: "/admin/tyres/car", label: "Car Tyres", icon: Car },
  {
    key: "truck",
    href: "/admin/tyres/truck",
    label: "Truck Tyres",
    icon: Truck,
  },
  {
    key: "commercial",
    href: "/admin/tyres/commercial",
    label: "Commercial",
    icon: CommercialIcon,
  },
];

const BUSINESS_ITEMS = [
  {
    key: "inquiries",
    href: "/admin/inquiries",
    label: "Inquiries",
    icon: ClipboardList,
  },
  {
    key: "shop",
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
  const [counts, setCounts] = useState({
    bike: 0,
    scooty: 0,
    car: 0,
    truck: 0,
    commercial: 0,
  });
  const [newInquiries, setNewInquiries] = useState(0);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "true") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/summary", { cache: "no-store" });
      if (!res.ok) return;
      const payload = await res.json().catch(() => ({}));
      if (payload?.data?.counts) {
        setCounts(payload.data.counts);
      }
      if (typeof payload?.data?.newInquiries === "number") {
        setNewInquiries(payload.data.newInquiries);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    window.addEventListener("saharatyre:counts-updated", fetchSummary);
    return () => {
      window.removeEventListener("saharatyre:counts-updated", fetchSummary);
    };
  }, [fetchSummary]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const renderSection = (title, items, isCollapsed, onNavigate) => (
    <div className="px-2.5">
      {!isCollapsed ? (
        <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-text-muted uppercase">
          {title}
        </p>
      ) : (
        <div aria-hidden="true" className="mx-auto my-2 h-px w-7 bg-border" />
      )}

      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const isCatalog = item.key in counts;
          const count = isCatalog ? counts[item.key] : null;
          const isInquiries = item.key === "inquiries";

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                isCollapsed && "justify-center px-2",
                isActive
                  ? "bg-accent-soft font-semibold text-text"
                  : "font-medium text-text-muted hover:bg-surface/70 hover:text-text",
              )}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-primary"
                />
              )}

              <div className="relative shrink-0">
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "h-5 w-5 transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-text-muted group-hover:text-text",
                  )}
                />
                {isCollapsed && isInquiries && newInquiries > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-primary"
                    />
                    <span className="sr-only">
                      ({newInquiries} new inquiries)
                    </span>
                  </>
                )}
              </div>

              {!isCollapsed && (
                <span className="truncate">{item.label}</span>
              )}

              {!isCollapsed && isCatalog && (
                <span
                  className={cn(
                    "ml-auto text-xs tabular-nums",
                    count > 0
                      ? "font-semibold text-text"
                      : "text-text-muted/70",
                  )}
                >
                  {count}
                </span>
              )}

              {!isCollapsed && isInquiries && newInquiries > 0 && (
                <span className="ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-bold text-on-primary tabular-nums">
                  {newInquiries}
                  <span className="sr-only"> new inquiries</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );

  const renderSignOut = (isCollapsed = false) => (
    <div className="border-t border-border p-2.5">
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        title={isCollapsed ? "Sign Out" : undefined}
        aria-label="Sign Out"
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

  return (
    <>
      {/* Mobile top bar */}
      <div className="flex items-center justify-between border-b border-border bg-background-subtle px-4 py-3 md:hidden">
        <span className="text-sm font-bold tracking-tight text-text">
          Sahara Tyre
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-text hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Menu aria-hidden="true" className="h-4 w-4" />
          {newInquiries > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-primary"
            />
          )}
        </button>
      </div>

      {/* Mobile slide-over drawer */}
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
              <span className="text-sm font-bold tracking-tight text-text">
                Sahara Tyre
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
            <nav
              aria-label="Admin sections"
              className="flex flex-1 flex-col gap-5 overflow-y-auto py-4"
            >
              {renderSection("Catalog", CATALOG_ITEMS, false, () =>
                setMobileOpen(false),
              )}
              {renderSection("Business", BUSINESS_ITEMS, false, () =>
                setMobileOpen(false),
              )}
            </nav>
            {renderSignOut(false)}
          </aside>
        </div>
      )}

      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-background-subtle transition-[width] duration-200 md:flex",
          collapsed ? "w-[68px]" : "w-[232px]",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-border px-4",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed && (
            <span className="text-sm font-bold tracking-tight text-text">
              Sahara Tyre
            </span>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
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

        <nav
          aria-label="Admin sections"
          className="flex flex-1 flex-col gap-5 overflow-y-auto py-4"
        >
          {renderSection("Catalog", CATALOG_ITEMS, collapsed)}
          {renderSection("Business", BUSINESS_ITEMS, collapsed)}
        </nav>

        {renderSignOut(collapsed)}
      </aside>
    </>
  );
}
