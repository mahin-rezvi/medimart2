import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Package, ShoppingCart, TrendingUp, Users, XCircle } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { getAdminDashboardData, getSiteSettings } from "@/lib/store";
import { formatDate, formatPrice } from "@/lib/utils";

function growthLabel(value: number) {
  if (value === 0) return "0%";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default async function AdminDashboardPage() {
  await requireAdmin();
  const [dashboard, settings] = await Promise.all([getAdminDashboardData(), getSiteSettings()]);
  const maxMonthlyOrders = Math.max(1, ...dashboard.monthlyOrders.map((point) => point.orders));

  const cards = [
    {
      label: "Customer reach",
      value: dashboard.customerReach.toLocaleString(),
      detail: `${dashboard.customers.toLocaleString()} registered customers`,
      icon: Users,
      tone: "bg-cyan-600",
    },
    {
      label: "Total orders",
      value: dashboard.totalOrders.toLocaleString(),
      detail: `${growthLabel(dashboard.orderGrowth)} over previous 30 days`,
      icon: ShoppingCart,
      tone: "bg-emerald-600",
    },
    {
      label: "Successful orders",
      value: dashboard.successfulOrders.toLocaleString(),
      detail: "Delivered, paid, or completed",
      icon: CheckCircle2,
      tone: "bg-green-600",
    },
    {
      label: "Unsuccessful orders",
      value: dashboard.unsuccessfulOrders.toLocaleString(),
      detail: "Cancelled, failed, returned, or refunded",
      icon: XCircle,
      tone: "bg-red-600",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-slate-950 p-6 text-white">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-300">Dashboard</p>
            <h2 className="mt-3 text-3xl font-semibold">Store analytics</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Live overview of customer reach, order health, product inventory, and recent purchase activity.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 px-5 py-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Revenue</p>
            <p className="mt-1 text-2xl font-semibold">{formatPrice(dashboard.revenue, settings.store.currencySymbol)}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="mt-2 text-3xl font-semibold text-slate-950">{card.value}</p>
              </div>
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white ${card.tone}`}>
                <card.icon className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-4 text-sm text-slate-500">{card.detail}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Order growth</h3>
              <p className="text-sm text-slate-500">Monthly order volume and revenue</p>
            </div>
            <TrendingUp className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="flex h-56 items-end gap-3">
            {dashboard.monthlyOrders.map((point) => (
              <div key={point.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <div className="flex h-44 w-full items-end rounded-t-2xl bg-slate-100 px-2">
                  <div
                    className="w-full rounded-t-xl bg-emerald-600"
                    style={{ height: `${Math.max(8, (point.orders / maxMonthlyOrders) * 100)}%` }}
                    title={`${point.orders} orders`}
                  />
                </div>
                <p className="text-xs font-semibold text-slate-500">{point.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Product categories</h3>
              <p className="text-sm text-slate-500">{dashboard.products.toLocaleString()} products listed</p>
            </div>
            <Package className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="space-y-3">
            {dashboard.categoryReach.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">No categories yet.</p>
            ) : (
              dashboard.categoryReach.map((category) => (
                <div key={category.category}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{category.category}</span>
                    <span className="text-slate-500">{category.products}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className="h-2 rounded-full bg-cyan-600"
                      style={{ width: `${Math.max(8, (category.products / Math.max(1, dashboard.products)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">Recent orders</h3>
            <p className="text-sm text-slate-500">Latest customer checkout activity</p>
          </div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
            View all <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dashboard.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium text-slate-950">{order.shipping_name}</p>
                    <p className="text-xs text-slate-500">{order.shipping_email}</p>
                  </td>
                  <td className="py-3 pr-4 capitalize text-slate-600">{order.status}</td>
                  <td className="py-3 pr-4 text-slate-500">{formatDate(order.created_at)}</td>
                  <td className="py-3 text-right font-semibold text-slate-950">
                    {formatPrice(order.total, settings.store.currencySymbol)}
                  </td>
                </tr>
              ))}
              {dashboard.recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    Orders will appear here after checkout.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
