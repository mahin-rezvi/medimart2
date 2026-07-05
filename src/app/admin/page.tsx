import { getCurrentUser } from "@/lib/auth";
import { getProducts, getOrdersByUser, getUserCount } from "@/lib/store";
import Link from "next/link";

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return (
      <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-8">
        <h1 className="text-3xl font-semibold">Admin access required</h1>
        <p className="mt-3 text-slate-400">Sign in with an admin account to manage the store.</p>
      </div>
    );
  }

  const products = await getProducts();
  const recentOrders = await getOrdersByUser(user.id);
  const userCount = await getUserCount();



  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <p className="text-sm uppercase tracking-[0.3em] text-emerald-400">Admin panel</p>
        <h1 className="mt-2 text-3xl font-semibold">Store management dashboard</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
          <p className="text-sm text-slate-400">Products</p>
          <p className="mt-2 text-3xl font-semibold">{products.length}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
          <p className="text-sm text-slate-400">Orders</p>
          <p className="mt-2 text-3xl font-semibold">{recentOrders.length}</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
          <p className="text-sm text-slate-400">Users</p>
          <p className="mt-2 text-3xl font-semibold">{userCount}</p>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Products</h2>
          <Link href="/admin/products" className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950">
            Manage products
          </Link>
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 p-4">
          <div>
            <h3 className="font-semibold">Banners</h3>
            <p className="text-sm text-slate-400">Create animated banners linked to products or campaigns.</p>
          </div>
          <Link href="/admin/banners" className="rounded-full border border-white/10 px-4 py-2 text-sm font-semibold text-white">
            Manage banners
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {products.map((product) => (
            <div key={product.id} className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
              <h3 className="font-semibold">{product.name}</h3>
              <p className="mt-2 text-sm text-slate-400">{product.category}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
