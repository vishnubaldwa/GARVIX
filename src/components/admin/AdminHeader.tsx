"use client";

import { usePathname, useRouter } from "next/navigation";
import { AuthSession } from "@/lib/auth";
import {
  ChevronDown,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  LogOut,
  Package,
  Plus,
  Receipt,
  User,
  Building2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/documents": "Company Vault & Docs",
  "/admin/clients": "Clients & Billing",
  "/admin/quotations": "Quotations",
  "/admin/leads": "Website Leads",
  "/admin/website-clients": "Website Logos (garvix.in)",
  "/admin/invoices": "Invoices & Proforma",
  "/admin/outstanding": "Outstanding Dues",
  "/admin/challans": "Delivery Challans",
  "/admin/inventory": "Products & Services",
  "/admin/inventory/serials": "Serial & IMEI Tracker",
  "/admin/amc": "AMC Support Contracts",
  "/admin/expenses": "Business Expenses",
  "/admin/gst-returns": "1-Click CA Return",
  "/admin/important-dates": "Important Dates",
  "/admin/purchases": "Vendor Purchases & ITC",
  "/admin/terms": "Terms & Conditions",
  "/admin/letterhead": "Official Letterhead",
  "/admin/team": "Team & Staff",
  "/admin/roles": "Roles & Permissions",
  "/admin/settings": "Company Settings",
  "/admin/audit": "Audit Security Logs",
};

export function AdminHeader({ session }: { session: AuthSession | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (pathname === "/admin/login") {
    return null;
  }

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await fetch("/api/admin/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } catch {
      window.location.href = "/admin/login";
    } finally {
      setLoggingOut(false);
    }
  };

  const getRoleBadge = (role?: string) => {
    const upper = (role || "").toUpperCase();
    switch (upper) {
      case "SUPER_ADMIN":
      case "ADMIN":
        return "bg-blue-50 text-[#0071e3] border-blue-200/80";
      case "SALES":
        return "bg-indigo-50 text-indigo-700 border-indigo-200/80";
      case "ACCOUNTS":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
      case "SERVICE":
        return "bg-amber-50 text-amber-700 border-amber-200/80";
      default:
        return "bg-[#f5f5f7] text-[#424245] border-black/[0.08]";
    }
  };

  const currentTitle =
    PAGE_TITLES[pathname] ||
    Object.entries(PAGE_TITLES).find(
      ([path]) => path !== "/admin" && pathname.startsWith(path + "/")
    )?.[1] ||
    "GARVIX ERP";

  const isViewerOnly = session?.role?.toUpperCase() === "DOCUMENT_VIEWER";

  return (
    <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/[0.06] bg-white/85 backdrop-blur-xl px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-sm font-semibold text-[#1d1d1f] tracking-tight truncate">
          {currentTitle}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Global + Quick Create Menu */}
        {session && !isViewerOnly && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
              <ChevronDown className="h-3 w-3 opacity-80" />
            </button>

            {quickOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-black/[0.08] bg-white p-1.5 shadow-xl z-50">
                {[
                  {
                    href: "/admin/quotations/create",
                    label: "New Quotation",
                    icon: FileSpreadsheet,
                    color: "text-[#0071e3]",
                  },
                  {
                    href: "/admin/invoices/create?type=PROFORMA_INVOICE",
                    label: "New Proforma (PI)",
                    icon: FileCheck2,
                    color: "text-amber-600",
                  },
                  {
                    href: "/admin/invoices/create?type=TAX_INVOICE",
                    label: "New Tax Invoice",
                    icon: Receipt,
                    color: "text-emerald-600",
                  },
                  {
                    href: "/admin/clients",
                    label: "Add / Manage Clients",
                    icon: Building2,
                    color: "text-indigo-600",
                  },
                  {
                    href: "/admin/inventory",
                    label: "Add / Manage Products",
                    icon: Package,
                    color: "text-purple-600",
                  },
                  {
                    href: "/admin/terms",
                    label: "Terms & Conditions",
                    icon: FileText,
                    color: "text-slate-600",
                  },
                  {
                    href: "/admin/letterhead",
                    label: "Official Letterhead PDF",
                    icon: FileText,
                    color: "text-amber-600",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setQuickOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7] transition"
                    >
                      <Icon className={`h-3.5 w-3.5 ${item.color}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white hover:bg-[#f5f5f7] px-3 py-1.5 text-xs font-medium text-[#1d1d1f] transition"
        >
          <span className="hidden sm:inline">Site</span>
          <ExternalLink className="h-3 w-3 text-[#86868b]" />
        </Link>

        {session && (
          <div className="flex items-center gap-2">
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-[#f5f5f7] hover:bg-black/[0.06] pl-2.5 pr-2 py-1 text-xs text-[#1d1d1f] transition"
              title="Account Settings"
            >
              <User className="h-3.5 w-3.5 text-[#86868b]" />
              <span className="hidden sm:inline truncate max-w-[100px] font-medium">
                {session.name || session.username}
              </span>
              <span
                className={`text-[9px] font-semibold uppercase px-2 py-0.5 rounded-full border ${getRoleBadge(
                  session.role
                )}`}
              >
                {session.role}
              </span>
            </Link>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 p-1.5 sm:px-3 sm:py-1.5 text-xs font-medium text-[#424245] transition disabled:opacity-50"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
