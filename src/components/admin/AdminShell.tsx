"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import useSWR from "swr";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  TrendingUp,
  TrendingDown,
  Tags,
  CalendarDays,
  FileBarChart,
  Image as ImageIcon,
  ScrollText,
  LogOut,
  Menu,
  X,
  Wallet,
  UserCog,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { fetcher, postJson } from "@/lib/fetcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BackgroundLayer } from "@/components/BackgroundLayer";
import { ContentOpacityVar } from "@/components/ContentOpacityVar";
import { SidebarResizeHandle } from "@/components/admin/SidebarResizeHandle";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import {
  useSidebarWidth,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
} from "@/hooks/useSidebarWidth";
import type { BackgroundSettings } from "@/lib/websiteSettings";

interface RawBackgroundSettings {
  imagePath: string | null;
  position: string;
  size: string;
  overlayOpacity: string;
  contentOpacity: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/transactions", label: "All Transactions", icon: ArrowLeftRight },
  { href: "/admin/transactions/income", label: "Income", icon: TrendingUp },
  { href: "/admin/transactions/expenses", label: "Expenses", icon: TrendingDown },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/events", label: "Events", icon: CalendarDays },
  { href: "/admin/reports", label: "Reports", icon: FileBarChart },
  { href: "/admin/settings/website", label: "Website Customization", icon: ImageIcon },
  { href: "/admin/settings/audit-logs", label: "Activity History", icon: ScrollText },
  { href: "/admin/settings/admins", label: "Manage Admins", icon: UserCog },
];

export function AdminShell({
  username,
  role,
  profileImage,
  background,
  children,
}: {
  username: string;
  role: "SUPER_ADMIN" | "ADMIN";
  profileImage?: string | null;
  background: BackgroundSettings;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDesktop = useIsDesktop();

  // Website Customization saves through this same SWR key, so any change there
  // (including from this same tab) is reflected here instantly, without relying
  // on a server-layout re-render.
  const { data: liveBackground } = useSWR<RawBackgroundSettings>(
    pathname === "/admin/login" ? null : "/api/admin/settings/background",
    fetcher,
    {
      fallbackData: {
        imagePath: background.imagePath,
        position: background.position,
        size: background.size,
        overlayOpacity: String(background.overlayOpacity),
        contentOpacity: String(background.contentOpacity),
      },
    }
  );
  const effectiveBackground: BackgroundSettings = liveBackground
    ? {
        imagePath: liveBackground.imagePath,
        position: liveBackground.position,
        size: liveBackground.size,
        overlayOpacity: Number(liveBackground.overlayOpacity),
        contentOpacity: Number(liveBackground.contentOpacity),
      }
    : background;

  const { width, setWidth, collapsed, setCollapsed } = useSidebarWidth();
  const [isResizing, setIsResizing] = useState(false);
  const resizeStateRef = useRef<{ startX: number; startWidth: number } | null>(null);
  // Collapsing only applies on desktop; the mobile drawer always shows full labels.
  const effectiveCollapsed = isDesktop && collapsed;

  const handleResizePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (collapsed) return;
      e.preventDefault();
      resizeStateRef.current = { startX: e.clientX, startWidth: width };
      setIsResizing(true);
    },
    [collapsed, width]
  );

  useEffect(() => {
    if (!isResizing) return;
    const onMove = (e: PointerEvent) => {
      const state = resizeStateRef.current;
      if (!state) return;
      setWidth(state.startWidth + (e.clientX - state.startX));
    };
    const stopResizing = () => {
      resizeStateRef.current = null;
      setIsResizing(false);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);
    const previousCursor = document.body.style.cursor;
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousUserSelect;
    };
  }, [isResizing, setWidth]);

  if (pathname === "/admin/login") {
    return (
      <div>
        <ContentOpacityVar value={background.contentOpacity} />
        <BackgroundLayer settings={background} />
        {children}
      </div>
    );
  }

  async function handleLogout() {
    await postJson("/api/auth/logout", {});
    toast.success("Logged out");
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <ContentOpacityVar value={effectiveBackground.contentOpacity} />
      <BackgroundLayer settings={effectiveBackground} />

      {/* Sidebar */}
      <aside
        style={{
          width: isDesktop ? (collapsed ? SIDEBAR_COLLAPSED_WIDTH : width) : undefined,
          transition: isResizing ? "none" : "width 200ms ease",
        }}
        className={`fixed inset-y-0 left-0 z-40 w-64 flex-shrink-0 transform border-r border-border bg-surface transition-transform lg:relative lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col overflow-hidden">
          <div
            className={`flex items-center justify-between gap-2 border-b border-border py-4 ${
              effectiveCollapsed ? "justify-center px-2" : "px-5"
            }`}
          >
            <div className={`flex items-center gap-2 ${effectiveCollapsed ? "justify-center" : ""}`}>
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                <Wallet size={18} />
              </span>
              {!effectiveCollapsed && <span className="font-semibold text-foreground">AMS Admin</span>}
            </div>
            <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="text-muted lg:hidden">
              <X size={20} />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={effectiveCollapsed ? item.label : undefined}
                      className={`flex items-center gap-2.5 rounded-lg py-2.5 text-sm font-medium transition ${
                        effectiveCollapsed ? "justify-center px-0" : "px-3"
                      } ${
                        active
                          ? "bg-brand text-brand-foreground"
                          : "text-muted hover:bg-surface-alt hover:text-foreground"
                      }`}
                    >
                      <Icon size={17} className="flex-shrink-0" />
                      <span
                        className={`overflow-hidden whitespace-nowrap transition-all duration-200 ${
                          effectiveCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className={`hidden px-3 pb-1 lg:flex ${collapsed ? "justify-center" : "justify-end"}`}>
            <button
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-surface-alt hover:text-foreground"
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>
        </div>
        {!collapsed && (
          <SidebarResizeHandle
            isResizing={isResizing}
            min={SIDEBAR_MIN_WIDTH}
            max={SIDEBAR_MAX_WIDTH}
            value={width}
            onPointerDown={handleResizePointerDown}
            onResize={setWidth}
          />
        )}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Right column: a fixed top bar, then the only scrollable region */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex flex-shrink-0 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="text-foreground lg:hidden">
              <Menu size={22} />
            </button>
            <span className="font-semibold text-foreground lg:hidden">AMS Admin</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href="/admin/settings"
              aria-label="View profile"
              className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-surface-alt sm:px-2"
            >
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-alt text-muted">
                {profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profileImage} alt="" className="h-full w-full object-cover" />
                ) : (
                  <UserCircle size={22} />
                )}
              </span>
              <span className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
                <span className="max-w-[10rem] truncate text-sm font-medium text-foreground">{username}</span>
                <span className="flex items-center gap-1 text-xs text-muted">
                  {role === "SUPER_ADMIN" ? (
                    <>
                      <ShieldCheck size={11} className="text-brand" /> Super Admin
                    </>
                  ) : (
                    "Admin"
                  )}
                </span>
              </span>
            </Link>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-expense/10 hover:text-expense"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
