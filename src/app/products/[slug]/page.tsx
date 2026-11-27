import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getProductBySlug, getSiteSettings } from "@/lib/store";
import { getCartState, saveCart } from "@/lib/cart";

export const dynamic = "force-dynamic";

async function addToCart(formData: FormData) {
  "use server";

  const slug = String(formData.get("slug") || "");
  const { cart } = await getCartState();
  const currentCart = [...cart];
  const product = await getProductBySlug(slug);

  if (!product) {
    redirect("/products");
  }

  const existing = currentCart.find((item) => item.slug === slug);
  if (existing) {
    existing.quantity += 1;
  } else {
    currentCart.push({ slug, name: product.name, price: Number(product.price), quantity: 1 });
  }

  await saveCart(currentCart);
  redirect("/cart");
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);

  if (!product) {
    return <p className="card rounded-3xl p-8 text-slate-700">Product not found.</p>;
  }

  return (
    <div className="card grid gap-8 rounded-3xl p-8 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="relative h-[420px] w-full overflow-hidden rounded-3xl bg-slate-100">
        <Image
          src={product.image}
          alt={product.name}
          fill
          priority
          unoptimized
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="space-y-6">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-700">{product.category}</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">{product.name}</h1>
          <p className="mt-4 text-slate-600">{product.description}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">Price</span>
            <span className="text-2xl font-semibold text-slate-950">
              {settings.store.currencySymbol}
              {Number(product.price).toFixed(2)}
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-500">Stock: {product.stock} available</p>
        </div>
        <form action={addToCart} className="space-y-3">
          <input type="hidden" name="slug" value={product.slug} />
          <button className="btn-primary w-full px-4 py-3">Add to cart</button>
          <Link href="/checkout" className="btn-outline block w-full px-4 py-3 text-center">
            Direct order
          </Link>
        </form>
      </div>
    </div>
  );
}
