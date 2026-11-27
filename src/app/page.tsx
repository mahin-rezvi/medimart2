import Link from "next/link";
import Image from "next/image";
import BannerCarousel from "@/components/banner-carousel";
import { getActiveBanners, getProducts, getSiteSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, banners, settings] = await Promise.all([
    getProducts(),
    getActiveBanners(),
    getSiteSettings(),
  ]);
  const featuredProducts = products.filter((product) => product.featured);
  const visibleProducts = featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3);

  return (
    <div className="space-y-10">
      <section className="card overflow-hidden rounded-3xl bg-gradient-to-br from-white via-emerald-50 to-cyan-50 p-8 lg:p-12">
        <div className="max-w-2xl space-y-6">
          <p className="text-sm uppercase tracking-[0.35em] text-emerald-700">Clerk-powered storefront</p>
          <h1 className="text-4xl font-semibold leading-tight text-slate-950 sm:text-5xl">
            {settings.store.name}
          </h1>
          <p className="text-lg text-slate-600">
            {settings.store.tagline}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/products" className="btn-primary px-5 py-3">Browse products</Link>
          </div>
        </div>
      </section>

      {banners.length > 0 ? <BannerCarousel banners={banners} /> : null}

      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-slate-950">Featured products</h2>
          <Link href="/products" className="text-sm font-semibold text-emerald-700">View all</Link>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {visibleProducts.map((product) => (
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
                <div>
                  <h3 className="text-xl font-semibold text-slate-950">{product.name}</h3>
                  <p className="mt-2 text-sm text-slate-600">{product.description}</p>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-lg font-semibold text-slate-950">
                    {settings.store.currencySymbol}
                    {Number(product.price).toFixed(2)}
                  </p>
                  <Link href={`/products/${product.slug}`} className="btn-outline px-4 py-2 text-sm">
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
