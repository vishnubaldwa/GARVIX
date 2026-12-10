"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  Barcode,
  FileSpreadsheet,
  Truck,
  Receipt,
  ShoppingCart,
  Wallet,
  Clock,
  Download,
  ShieldCheck,
  X,
  Menu,
  Building2,
  Settings,
  UserCog,
  Shield,
  FolderLock,
  Smartphone,
  Globe,
  CalendarClock,
  FileText,
  FileCheck2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Suspense, useState } from "react";
import { GarvixLogoMark } from "@/components/brand/GarvixLogo";
import { AuthSession } from "@/lib/auth";
import { PermissionCode } from "@/lib/permissions";

interface NavItem {
  href: string;
  matchPath?: string;
  matchQueryType?: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  adminOnly?: boolean;
  hideForViewer?: boolean;
  requiredPermission?: PermissionCode;
}

interface NavGroup {
  id: string;
  title: string;
  collapsible?: boolean;
  items: NavItem[];
}

const DAILY_CORE_ITEMS: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, hideForViewer: true },
  {
    href: "/admin/quotations",
    label: "Quotations",
    icon: FileSpreadsheet,
    requiredPermission: "CAN_CREATE_QUOTATION",
  },
  {
    href: "/admin/invoices?type=PI",
    matchPath: "/admin/invoices",
    matchQueryType: "PI",
    label: "Proforma Invoices (PI)",
    icon: FileCheck2,
    requiredPermission: "CAN_MANAGE_INVOICES",
  },
  {
    href: "/admin/invoices?type=TAX",
    matchPath: "/admin/invoices",
    matchQueryType: "TAX",
    label: "Tax Invoices",
    icon: Receipt,
    requiredPermission: "CAN_MANAGE_INVOICES",
  },
  {
    href: "/admin/clients",
    label: "Clients",
    icon: Building2,
    requiredPermission: "CAN_CREATE_CLIENT",
  },
  {
    href: "/admin/inventory",
    label: "Products & Services",
    icon: Package,
    requiredPermission: "CAN_CREATE_PRODUCT",
  },
  {
    href: "/admin/terms",
    label: "Terms & Conditions",
    icon: FileText,
    requiredPermission: "CAN_CREATE_QUOTATION",
  },
];

const COLLAPSIBLE_GROUPS: NavGroup[] = [
  {
    id: "finance",
    title: "Finance & GST",
    collapsible: true,
    items: [
      {
        href: "/admin/outstanding",
        label: "Outstanding Dues",
        icon: Clock,
        requiredPermission: "CAN_MANAGE_INVOICES",
      },
      {
        href: "/admin/expenses",
        label: "Business Expenses",
        icon: Wallet,
        requiredPermission: "CAN_VIEW_FINANCES",
      },
      {
        href: "/admin/purchases",
        label: "Vendor Purchases & ITC",
        icon: ShoppingCart,
        requiredPermission: "CAN_VIEW_FINANCES",
      },
      {
        href: "/admin/gst-returns",
        label: "1-Click CA Return",
        icon: Download,
        highlight: true,
        requiredPermission: "CAN_VIEW_FINANCES",
      },
      {
        href: "/admin/important-dates",
        label: "Important Dates",
        icon: CalendarClock,
        requiredPermission: "CAN_VIEW_FINANCES",
      },
    ],
  },
  {
    id: "ops",
    title: "Operations & Vault",
    collapsible: true,
    items: [
      {
        href: "/admin/documents",
        label: "Company Vault & Docs",
        icon: FolderLock,
        requiredPermission: "CAN_VIEW_DOCUMENTS",
      },
      {
        href: "/admin/letterhead",
        label: "Official Letterhead",
        icon: FileText,
        requiredPermission: "CAN_CREATE_QUOTATION",
      },
      {
        href: "/admin/challans",
        label: "Delivery Challans",
        icon: Truck,
        requiredPermission: "CAN_MANAGE_INVOICES",
      },
      {
        href: "/admin/inventory/serials",
        label: "Serial & IMEI Tracker",
        icon: Barcode,
        requiredPermission: "CAN_CREATE_PRODUCT",
      },
      {
        href: "/admin/amc",
        label: "AMC Support Contracts",
        icon: ShieldCheck,
        requiredPermission: "CAN_VIEW_SERVICE",
      },
      {
        href: "/admin/leads",
        label: "Website Leads",
        icon: Users,
        requiredPermission: "CAN_VIEW_LEADS",
      },
      {
        href: "/admin/website-clients",
        label: "Website Logos (garvix.in)",
        icon: Globe,
        requiredPermission: "CAN_CREATE_CLIENT",
      },
    ],
  },
  {
    id: "system",
    title: "Team & Settings",
    collapsible: true,
    items: [
      {
        href: "/admin/team",
        label: "Team & Staff",
        icon: UserCog,
        requiredPermission: "CAN_MANAGE_TEAM",
      },
      {
        href: "/admin/roles",
        label: "Roles & Permissions",
        icon: Shield,
        requiredPermission: "CAN_MANAGE_ROLES",
      },
      {
        href: "/admin/settings",
        label: "Company Settings",
        icon: Settings,
        hideForViewer: true,
      },
      {
        href: "/admin/audit",
        label: "Audit Logs",
        icon: ShieldCheck,
        adminOnly: true,
      },
    ],
  },
];

function isFullAdmin(role?: string | null): boolean {
  if (!role) return false;
  const upper = role.toUpperCase();
  return upper === "SUPER_ADMIN" || upper === "ADMIN";
}

function AdminSidebarInner({
  session,
  permissions = [],
}: {
  session: AuthSession | null;
  permissions?: PermissionCode[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const typeParam = (searchParams.get("type") || "").toUpperCase();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  if (pathname === "/admin/login") {
    return null;
  }

  const fullAccess = isFullAdmin(session?.role);
  const isViewerOnly = session?.role?.toUpperCase() === "DOCUMENT_VIEWER";

  const canSee = (item: NavItem) => {
    if (fullAccess) return true;
    if (isViewerOnly && item.hideForViewer) return false;
    if (item.adminOnly) return false;
    if (item.requiredPermission) {
      return permissions.includes(item.requiredPermission);
    }
    return true;
  };

  const isItemActive = (item: NavItem) => {
    if (item.matchPath && item.matchQueryType) {
      if (pathname !== item.matchPath) return false;
      if (item.matchQueryType === "PI") return typeParam === "PI";
      if (item.matchQueryType === "TAX") return typeParam === "TAX" || typeParam === "";
    }
    return (
      pathname === item.href ||
      (item.href !== "/admin" &&
        item.href !== "/admin/inventory" &&
        !item.href.includes("?") &&
        pathname.startsWith(item.href + "/"))
    );
  };

  const dailyItems = DAILY_CORE_ITEMS.filter(canSee);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-black/[0.06] bg-white/85 backdrop-blur-xl px-4 py-3 no-print">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#16171a] border border-[#d8b56c]/25 shadow-sm">
            <GarvixLogoMark className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-[#1d1d1f] text-sm tracking-tight block leading-none">
              GARVIX
            </span>
            <span className="text-[10px] font-medium text-[#86868b]">Business ERP</span>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-xl border border-black/[0.08] bg-[#f5f5f7] p-2 text-[#1d1d1f] hover:bg-black/[0.06] transition"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Clean Apple Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 w-64 transform border-r border-black/[0.06] bg-[#fbfbfd]/95 backdrop-blur-2xl px-3.5 py-4 transition-transform duration-200 md:static md:translate-x-0 flex flex-col justify-between overflow-y-auto ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div>
          {/* Brand Logo */}
          <div className="flex items-center justify-between px-2 pb-4 border-b border-black/[0.06]">
            <Link href="/admin" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16171a] border border-[#d8b56c]/25 shadow-sm group-hover:scale-105 transition-transform">
                <GarvixLogoMark className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <span className="text-base font-bold tracking-tight text-[#1d1d1f]">GARVIX</span>
                <span className="block text-[10px] font-medium text-[#86868b]">
                  ERP &bull; Haryana (06)
                </span>
              </div>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="md:hidden rounded-lg p-1.5 text-[#86868b] hover:bg-black/[0.05] hover:text-[#1d1d1f]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Daily Core — Always Visible */}
          <nav className="mt-4 space-y-4">
            {dailyItems.length > 0 && (
              <div className="space-y-0.5">
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#86868b]">
                  Daily Work
                </div>
                {dailyItems.map((item) => {
                  const active = isItemActive(item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all ${
                        active
                          ? "bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)]"
                          : "text-[#1d1d1f] hover:bg-black/[0.045]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-white" : "text-[#86868b]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Collapsible Folders (Auto-expand if current page is inside) */}
            <div className="space-y-1.5 pt-2 border-t border-black/[0.06]">
              {COLLAPSIBLE_GROUPS.map((group) => {
                const visible = group.items.filter(canSee);
                if (visible.length === 0) return null;
                const hasActive = visible.some(isItemActive);
                const isOpen = openGroups[group.id] ?? (hasActive || isViewerOnly);

                return (
                  <div key={group.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73] hover:bg-black/[0.04] hover:text-[#1d1d1f] transition"
                    >
                      <span>{group.title}</span>
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5 text-[#86868b]" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-[#86868b]" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="space-y-0.5 pl-1">
                        {visible.map((item) => {
                          const active = isItemActive(item);
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              className={`flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.5px] font-medium transition-all ${
                                active
                                  ? "bg-[#0071e3] text-white shadow-[0_2px_8px_rgba(0,113,227,0.28)]"
                                  : item.highlight
                                  ? "text-emerald-700 hover:bg-emerald-50"
                                  : "text-[#424245] hover:bg-black/[0.045] hover:text-[#1d1d1f]"
                              }`}
                            >
                              <Icon
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  active
                                    ? "text-white"
                                    : item.highlight
                                    ? "text-emerald-600"
                                    : "text-[#86868b]"
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Clean Sidebar Footer (Android App CTA) */}
        <div className="mt-6 pt-3 border-t border-black/[0.06] shrink-0">
          <Link
            href="/download-app"
            target="_blank"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 hover:bg-blue-100/70 py-2 text-xs font-semibold text-[#0071e3] transition"
          >
            <Smartphone className="h-3.5 w-3.5" /> Android App (.apk)
          </Link>
        </div>
      </aside>
    </>
  );
}

export function AdminSidebar(props: {
  session: AuthSession | null;
  permissions?: PermissionCode[];
}) {
  return (
    <Suspense fallback={null}>
      <AdminSidebarInner {...props} />
    </Suspense>
  );
}
