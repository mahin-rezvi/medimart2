import { redirect } from "next/navigation";
import { createProduct, getProducts } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

async function addProduct(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/admin");
  }

  await createProduct({
    slug: String(formData.get("slug") || "").trim(),
    name: String(formData.get("name") || "").trim(),
    category: String(formData.get("category") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    price: Number(formData.get("price") || 0),
    image: String(formData.get("image") || "").trim(),
    featured: Boolean(formData.get("featured")),
    stock: Number(formData.get("stock") || 0),
    in_stock: true,
  });

  redirect("/admin/products");
}

export default async function AdminProductsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return <p className="rounded-3xl border border-white/10 bg-slate-900/70 p-8">Admin access required.</p>;
  }

  const products = await getProducts();

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <form action={addProduct} className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <h1 className="text-2xl font-semibold">Add product</h1>
        <input name="slug" placeholder="slug" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="name" placeholder="Product name" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="category" placeholder="Category" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <textarea name="description" rows={3} placeholder="Description" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="price" type="number" step="0.01" placeholder="Price" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="image" placeholder="Image URL" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="stock" type="number" placeholder="Stock" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <input type="checkbox" name="featured" className="h-4 w-4" />
          Featured product
        </label>
        <button className="w-full rounded-full bg-emerald-500 px-4 py-3 font-semibold text-slate-950">Save product</button>
      </form>

      <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <h2 className="text-xl font-semibold">Existing products</h2>
        <div className="mt-4 space-y-3">
          {products.map((product) => (
            <div key={product.id} className="rounded-2xl border border-white/10 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{product.name}</p>
                <span className="text-sm text-slate-400">${Number(product.price).toFixed(2)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-400">{product.category}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
