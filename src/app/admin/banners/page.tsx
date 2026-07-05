import { redirect } from "next/navigation";
import { createBanner, getActiveBanners } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

async function saveBanner(formData: FormData) {
  "use server";

  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/admin");
  }

  await createBanner({
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    imageUrl: String(formData.get("imageUrl") || "").trim(),
    link: String(formData.get("link") || "/products").trim(),
    productSlug: String(formData.get("productSlug") || "").trim() || undefined,
    active: Boolean(formData.get("active")),
  });

  redirect("/admin/banners");
}

export default async function AdminBannersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return <p className="rounded-3xl border border-white/10 bg-slate-900/70 p-8">Admin access required.</p>;
  }

  const banners = await getActiveBanners();

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <form action={saveBanner} className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <h1 className="text-2xl font-semibold">Create banner</h1>
        <input name="title" placeholder="Banner title" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <textarea name="description" rows={3} placeholder="Short description" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="imageUrl" placeholder="Image URL" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="link" placeholder="Link target" defaultValue="/products" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <input name="productSlug" placeholder="Related product slug" className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3" />
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <input type="checkbox" name="active" defaultChecked className="h-4 w-4" />
          Active banner
        </label>
        <button className="w-full rounded-full bg-emerald-500 px-4 py-3 font-semibold text-slate-950">Save banner</button>
      </form>

      <div className="rounded-3xl border border-white/10 bg-slate-900/70 p-6">
        <h2 className="text-xl font-semibold">Live banners</h2>
        <div className="mt-4 space-y-4">
          {banners.map((banner) => (
            <div key={banner.id} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70">
              <img src={banner.image_url} alt={banner.title} className="h-36 w-full object-cover" />
              <div className="p-4">
                <h3 className="font-semibold">{banner.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{banner.description}</p>
                <p className="mt-3 text-sm text-emerald-400">Link: {banner.link}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
