import { Mail, MapPin, Phone, ReceiptText, UserRound } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { getCustomerProfiles, getSiteSettings } from "@/lib/store";
import { formatDate, formatPrice } from "@/lib/utils";

export default async function AdminCustomersPage() {
  await requireAdmin();
  const [customers, settings] = await Promise.all([getCustomerProfiles(), getSiteSettings()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-700">Customers</p>
          <h2 className="mt-2 text-3xl font-semibold text-slate-950">Customer information</h2>
          <p className="mt-2 text-sm text-slate-500">
            {customers.length.toLocaleString()} customer profiles built from account records and checkout history.
          </p>
        </div>
      </div>

      <div className="grid gap-5">
        {customers.map((customer) => (
          <article key={customer.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
              <div>
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <UserRound className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-lg font-semibold text-slate-950">{customer.name}</h3>
                    <div className="mt-3 space-y-2 text-sm text-slate-600">
                      <p className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-slate-400" />
                        {customer.email}
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        {customer.phone || "No phone recorded"}
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span>{customer.address || "No address recorded"}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Orders</p>
                    <p className="mt-1 text-lg font-semibold">{customer.orderCount}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Spent</p>
                    <p className="mt-1 text-lg font-semibold">
                      {formatPrice(customer.totalSpent, settings.store.currencySymbol)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Last order</p>
                    <p className="mt-1 text-sm font-semibold">{formatDate(customer.lastOrderAt)}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200">
                <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                  <ReceiptText className="h-4 w-4 text-emerald-700" />
                  <p className="text-sm font-semibold text-slate-950">Purchase history</p>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {customer.purchaseHistory.length === 0 ? (
                    <p className="p-4 text-sm text-slate-500">No purchases yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {customer.purchaseHistory.map((order) => (
                        <div key={order.id} className="p-4">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="font-mono text-xs font-semibold text-slate-500">{order.id.slice(0, 8)}</p>
                              <p className="mt-1 text-sm text-slate-600">{formatDate(order.created_at)}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-slate-950">
                                {formatPrice(order.total, settings.store.currencySymbol)}
                              </p>
                              <p className="text-xs capitalize text-slate-500">{order.status}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {order.items.map((item) => (
                              <span key={`${order.id}-${item.slug}`} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
                                {item.name} x {item.quantity}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </article>
        ))}
        {customers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            Customer profiles will appear after users register or place guest checkout orders.
          </div>
        ) : null}
      </div>
    </div>
  );
}
