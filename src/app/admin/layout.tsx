"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  ImageIcon,
  LayoutDashboard,
  LogIn,
  PackagePlus,
  ReceiptText,
  Settings,
  Tags,
  TicketPercent,
  Upload,
  Users,
} from "lucide-react";
import AdminUserMenu from "@/components/admin-user-menu";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Products", href: "/admin/products", icon: Boxes },
  { label: "Add Product", href: "/admin/products/new", icon: PackagePlus },
  { label: "Orders", href: "/admin/orders", icon: ReceiptText },
  { label: "Categories", href: "/admin/categories", icon: Tags },
  { label: "Banners", href: "/admin/banners", icon: ImageIcon },
  { label: "UI Settings", href: "/admin/settings", icon: Settings },
  { label: "Import / Export", href: "/admin/import", icon: Upload },
  { label: "Coupons", href: "/admin/coupons", icon: TicketPercent },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  if (pathname?.startsWith("/admin/login")) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 z-[100] flex bg-slate-950 text-slate-100">
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-slate-950 lg:flex lg:flex-col">
        <div className="border-b border-white/10 px-6 py-5">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 text-white">
              <BarChart3 className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-base font-semibold">Anikka Admin</span>
              <span className="block text-xs text-slate-400">Commerce console</span>
            </span>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-emerald-500 text-white"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Storefront
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-slate-100 text-slate-950">
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-700">Admin</p>
            <h1 className="truncate text-lg font-semibold text-slate-950">
              {navItems.find((item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href)))?.label ??
                "Dashboard"}
            </h1>
          </div>
          <nav className="ml-auto hidden items-center gap-2 xl:flex">
            <Link href="/admin/products/new" className="btn-primary px-4 py-2 text-sm">
              Add product
            </Link>
            <AdminUserMenu enabled={clerkEnabled} />
            {!clerkEnabled ? (
              <Link href="/admin/login" className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold">
                <LogIn className="h-4 w-4" />
                Login
              </Link>
            ) : null}
          </nav>
        </header>
        <div className="border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
          <nav className="flex gap-2 overflow-x-auto">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold",
                  pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href))
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
