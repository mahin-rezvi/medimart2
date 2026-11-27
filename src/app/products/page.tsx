import Link from "next/link";
import Image from "next/image";
import { getProducts, getSiteSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const [products, settings] = await Promise.all([getProducts(), getSiteSettings()]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-700">Shop</p>
          <h1 className="text-3xl font-semibold text-slate-950">Featured products</h1>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => (
          <div key={product.id} className="card overflow-hidden rounded-3xl">
            <div className="relative h-48 w-full">
              <Image
                src={product.image}
                alt={product.name}
                fill
                unoptimized
                sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">{product.category}</span>
                {product.featured ? <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-700">Featured</span> : null}
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-950">{product.name}</h2>
                <p className="mt-2 text-sm text-slate-600">{product.description}</p>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-lg font-semibold text-slate-950">
                  {settings.store.currencySymbol}
                  {Number(product.price).toFixed(2)}
                </p>
                <Link href={`/products/${product.slug}`} className="btn-primary px-4 py-2 text-sm">
                  View details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
