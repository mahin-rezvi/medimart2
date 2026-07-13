"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import {
  createBanner,
  createCategory,
  createCoupon,
  createProduct,
  deleteBanner,
  deleteCategory,
  deleteCoupon,
  deleteProduct,
  getDefaultSiteSettings,
  getSiteSettings,
  normalizeSlug,
  resetStorefrontDefaults,
  updateBanner,
  updateCategory,
  updateCoupon,
  updateOrderStatus,
  updateProduct,
  updateSiteSettings,
  type SiteSettings,
} from "@/lib/store";

const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "failed"];

function text(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function numberValue(formData: FormData, key: string, fallback = 0) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? value : fallback;
}

function checked(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function splitLines(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseDetails(formData: FormData) {
  const json = text(formData, "detailsJson");
  const lines = text(formData, "detailsText");

  if (json) {
    try {
      const parsed = JSON.parse(json) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return Object.fromEntries(
          Object.entries(parsed as Record<string, unknown>).map(([key, value]) => [key, String(value)])
        );
      }
    } catch {
      throw new Error("Product details JSON is invalid.");
    }
  }

  return Object.fromEntries(
    lines
      .split(/\r?\n/)
      .map((line) => {
        const [key, ...rest] = line.split(":");
        return [key?.trim(), rest.join(":").trim()];
      })
      .filter(([key, value]) => key && value)
  );
}

async function fileToDataUrl(file: File) {
  if (!file.size) return null;
  if (!file.type.startsWith("image/")) return null;
  if (file.size > 2_000_000) {
    throw new Error("Uploaded images must be 2MB or smaller. Use image URLs for larger files.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  return `data:${file.type};base64,${bytes.toString("base64")}`;
}

async function getProductImages(formData: FormData) {
  const urlImages = splitLines(text(formData, "imageUrls"));
  const uploaded = await Promise.all(
    formData
      .getAll("imageFiles")
      .filter((value): value is File => value instanceof File)
      .map(fileToDataUrl)
  );
  const images = [...urlImages, ...uploaded.filter((value): value is string => Boolean(value))];
  const primary = text(formData, "image") || images[0] || "";

  return {
    image: primary,
    images: Array.from(new Set([primary, ...images].filter(Boolean))),
  };
}

function revalidateAdmin() {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
}

export async function createProductAction(formData: FormData) {
  await requireAdmin();
  const { image, images } = await getProductImages(formData);
  const product = await createProduct({
    slug: text(formData, "slug") || normalizeSlug(text(formData, "name")),
    name: text(formData, "name"),
    category: text(formData, "category") || "Uncategorized",
    description: text(formData, "description"),
    price: numberValue(formData, "price"),
    image,
    images,
    featured: checked(formData, "featured"),
    stock: numberValue(formData, "stock", 0),
    in_stock: checked(formData, "in_stock"),
    sku: text(formData, "sku"),
    details: parseDetails(formData),
    commentsEnabled: checked(formData, "comments_enabled"),
    reviewsEnabled: checked(formData, "reviews_enabled"),
  });

  revalidateAdmin();
  redirect(`/admin/products/${product.id}`);
}

export async function updateProductAction(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const { image, images } = await getProductImages(formData);

  await updateProduct({
    id,
    slug: text(formData, "slug") || normalizeSlug(text(formData, "name")),
    name: text(formData, "name"),
    category: text(formData, "category") || "Uncategorized",
    description: text(formData, "description"),
    price: numberValue(formData, "price"),
    image,
    images,
    featured: checked(formData, "featured"),
    stock: numberValue(formData, "stock", 0),
    in_stock: checked(formData, "in_stock"),
    sku: text(formData, "sku"),
    details: parseDetails(formData),
    commentsEnabled: checked(formData, "comments_enabled"),
    reviewsEnabled: checked(formData, "reviews_enabled"),
  });

  revalidateAdmin();
  redirect(`/admin/products/${id}`);
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  await deleteProduct(text(formData, "id"));
  revalidateAdmin();
  redirect("/admin/products");
}

function parseCsvRows(input: string) {
  const [headerLine, ...lines] = input.split(/\r?\n/).filter((line) => line.trim());
  const headers = headerLine.split(",").map((header) => header.trim());

  return lines.map((line) => {
    const values = line.split(",").map((value) => value.trim());
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]));
  });
}

function productRecordsFromUnknown(input: unknown) {
  const records = Array.isArray(input) ? input : [input];
  return records.filter((record): record is Record<string, unknown> => Boolean(record) && typeof record === "object");
}

export async function importProductsAction(formData: FormData) {
  await requireAdmin();
  const file = formData.get("productFile");
  const raw = file instanceof File && file.size ? await file.text() : text(formData, "productData");
  const format = text(formData, "productFormat") || (file instanceof File && file.name.endsWith(".csv") ? "csv" : "json");

  if (!raw) {
    redirect("/admin/products/new?imported=0");
  }

  const records =
    format === "csv"
      ? parseCsvRows(raw)
      : productRecordsFromUnknown(JSON.parse(raw));

  let imported = 0;
  for (const record of records) {
    const name = String(record.name ?? "").trim();
    if (!name) continue;

    const imageUrls = Array.isArray(record.images)
      ? record.images.map(String)
      : splitLines(String(record.images ?? record.imageUrls ?? ""));
    const image = String(record.image ?? imageUrls[0] ?? "").trim();

    await createProduct({
      slug: String(record.slug ?? normalizeSlug(name)),
      name,
      category: String(record.category ?? "Uncategorized"),
      description: String(record.description ?? record.details ?? ""),
      price: Number(record.price ?? 0),
      image,
      images: imageUrls,
      featured: Boolean(record.featured ?? record.isFeatured),
      stock: Number(record.stock ?? record.quantity ?? 0),
      in_stock: record.in_stock === false || record.isActive === false ? false : true,
      sku: record.sku ? String(record.sku) : null,
      details:
        record.specs && typeof record.specs === "object" && !Array.isArray(record.specs)
          ? Object.fromEntries(Object.entries(record.specs).map(([key, value]) => [key, String(value)]))
          : {},
      commentsEnabled: record.comments_enabled !== false,
      reviewsEnabled: record.reviews_enabled !== false,
    });
    imported += 1;
  }

  revalidateAdmin();
  redirect(`/admin/products?imported=${imported}`);
}

export async function createCategoryAction(formData: FormData) {
  await requireAdmin();
  await createCategory({
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    description: text(formData, "description"),
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/categories");
}

export async function updateCategoryAction(formData: FormData) {
  await requireAdmin();
  await updateCategory({
    id: text(formData, "id"),
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    description: text(formData, "description"),
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  await deleteCategory(text(formData, "id"));
  revalidateAdmin();
  redirect("/admin/categories");
}

export async function createBannerAction(formData: FormData) {
  await requireAdmin();
  await createBanner({
    title: text(formData, "title"),
    description: text(formData, "description"),
    imageUrl: text(formData, "imageUrl"),
    link: text(formData, "link"),
    productSlug: text(formData, "productSlug"),
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/banners");
}

export async function updateBannerAction(formData: FormData) {
  await requireAdmin();
  await updateBanner({
    id: text(formData, "id"),
    title: text(formData, "title"),
    description: text(formData, "description"),
    imageUrl: text(formData, "imageUrl"),
    link: text(formData, "link"),
    productSlug: text(formData, "productSlug"),
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/banners");
}

export async function deleteBannerAction(formData: FormData) {
  await requireAdmin();
  await deleteBanner(text(formData, "id"));
  revalidateAdmin();
  redirect("/admin/banners");
}

export async function updateUiSettingsAction(formData: FormData) {
  await requireAdmin();
  const current = await getSiteSettings();
  const settings: SiteSettings = {
    store: {
      ...current.store,
      name: text(formData, "storeName"),
      tagline: text(formData, "tagline"),
      footerNote: text(formData, "footerNote"),
      currency: text(formData, "currency"),
      currencySymbol: text(formData, "currencySymbol"),
    },
    contact: {
      ...current.contact,
      email: text(formData, "contactEmail"),
      phone: text(formData, "contactPhone"),
      address: text(formData, "contactAddress"),
      message: text(formData, "contactMessage"),
    },
    theme: {
      ...current.theme,
      page: text(formData, "pageColor"),
      surface: text(formData, "surfaceColor"),
      text: text(formData, "textColor"),
      accent: text(formData, "accentColor"),
      muted: text(formData, "mutedColor"),
      announcement: text(formData, "announcementColor"),
    },
    home: {
      ...current.home,
      heroEnabled: checked(formData, "heroEnabled"),
      heroEyebrow: text(formData, "heroEyebrow"),
      heroTitle: text(formData, "heroTitle"),
      heroSubtitle: text(formData, "heroSubtitle"),
      heroCtaLabel: text(formData, "heroCtaLabel"),
      heroCtaHref: text(formData, "heroCtaHref"),
      heroBackgroundImage: text(formData, "heroBackgroundImage"),
      productSectionTitle: text(formData, "productSectionTitle"),
      bannerAutoplay: checked(formData, "bannerAutoplay"),
      bannerIntervalMs: numberValue(formData, "bannerIntervalMs", current.home.bannerIntervalMs),
    },
    catalog: {
      ...current.catalog,
      showFeaturedBadges: checked(formData, "showFeaturedBadges"),
      showCategoryFilters: checked(formData, "showCategoryFilters"),
      cardStyle: text(formData, "cardStyle"),
    },
    reset: {
      ...current.reset,
      commitRef: text(formData, "commitRef") || getDefaultSiteSettings().reset.commitRef,
    },
  };

  await updateSiteSettings(settings);
  revalidateAdmin();
  redirect("/admin/settings?saved=1");
}

export async function resetUiDefaultsAction() {
  await requireAdmin();
  await resetStorefrontDefaults();
  revalidateAdmin();
  redirect("/admin/settings?reset=1");
}

export async function updateOrderStatusAction(formData: FormData) {
  await requireAdmin();
  const status = text(formData, "status").toLowerCase();
  if (!orderStatuses.includes(status)) {
    throw new Error("Unsupported order status.");
  }

  await updateOrderStatus(text(formData, "id"), status);
  revalidateAdmin();
  redirect("/admin/orders");
}

export async function createCouponAction(formData: FormData) {
  await requireAdmin();
  await createCoupon({
    code: text(formData, "code"),
    discountType: text(formData, "discountType") === "fixed" ? "fixed" : "percentage",
    value: numberValue(formData, "value"),
    minOrder: numberValue(formData, "minOrder"),
    maxUses: text(formData, "maxUses") ? numberValue(formData, "maxUses") : null,
    expiresAt: text(formData, "expiresAt") || null,
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/coupons");
}

export async function updateCouponAction(formData: FormData) {
  await requireAdmin();
  await updateCoupon({
    id: text(formData, "id"),
    code: text(formData, "code"),
    discountType: text(formData, "discountType") === "fixed" ? "fixed" : "percentage",
    value: numberValue(formData, "value"),
    minOrder: numberValue(formData, "minOrder"),
    maxUses: text(formData, "maxUses") ? numberValue(formData, "maxUses") : null,
    expiresAt: text(formData, "expiresAt") || null,
    active: checked(formData, "active"),
  });
  revalidateAdmin();
  redirect("/admin/coupons");
}

export async function deleteCouponAction(formData: FormData) {
  await requireAdmin();
  await deleteCoupon(text(formData, "id"));
  revalidateAdmin();
  redirect("/admin/coupons");
}
