import Link from "next/link";
import {
  Boxes,
  ImageIcon,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  Tags,
  Ticket,
  Upload,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { isSuperAdmin } from "@/lib/auth";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/import", label: "Import", icon: Upload },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAdmin();
  const visibleNav = isSuperAdmin(user)
    ? [...navItems, { href: "/admin/users", label: "Admins", icon: Users }]
    : navItems;

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside className="card h-fit rounded-3xl p-4">
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-white">
          <Boxes className="h-5 w-5 text-emerald-300" />
          <div>
            <p className="text-sm font-semibold">Admin Console</p>
            <p className="text-xs text-slate-400">{user.role.replace("_", " ")}</p>
          </div>
        </div>
        <nav className="grid gap-1">
          {visibleNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
