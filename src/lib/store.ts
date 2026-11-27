import { comparePassword, hashPassword } from "./auth";
import { getDbClient, query, queryOne, queryMany } from "./db";

const CACHE_TTL_MS = 60_000;

type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

const cache = new Map<string, CacheEntry<unknown>>();
let schemaReady: Promise<void> | null = null;

const initialProducts: Product[] = [];

const initialBanners: Banner[] = [];

const initialCategories: Category[] = [];

const initialCoupons: Coupon[] = [];
const initialOrders: StoreOrder[] = [];

const defaultSettings = {
  store: {
    name: "Anikka Shop",
    tagline: "Premium products with fast checkout and real-time order tracking.",
    footerNote: "Powered by Clerk authentication.",
    currency: "USD",
    currencySymbol: "$",
  },
  contact: {
    email: "hello@anikkashop.com",
    phone: "+880 1712-000000",
    address: "Dhaka, Bangladesh",
    message: "Reach out for product questions, support, or bulk order requests.",
  },
  theme: {
    surface: "#ffffff",
    page: "#f8fafc",
    text: "#0f172a",
    accent: "#059669",
    muted: "#e2e8f0",
    announcement: "#0f172a",
  },
  home: {
    heroEnabled: true,
    heroEyebrow: "Clerk-powered storefront",
    heroTitle: "Anikka Shop",
    heroSubtitle: "Premium products with fast checkout and real-time order tracking.",
    heroCtaLabel: "Browse products",
    heroCtaHref: "/products",
    heroBackgroundImage:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80",
    productSectionTitle: "Featured products",
    bannerAutoplay: true,
    bannerIntervalMs: 5000,
  },
  catalog: {
    showFeaturedBadges: true,
    showCategoryFilters: true,
    cardStyle: "clean",
  },
  reset: {
    commitRef: "current",
  },
};

function clone<T>(value: T): T {
  return structuredClone(value);
}

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function normalizeSlug(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  shortDesc?: string;
  price: number | string;
  discountPrice?: number | string | null;
  image: string;
  images: string[];
  featured: boolean;
  isActive?: boolean;
  isFeatured?: boolean;
  isFlashSale?: boolean;
  stock: number;
  in_stock: boolean;
  sku: string | null;
  details: Record<string, string>;
  comments_enabled: boolean;
  reviews_enabled: boolean;
  brand?: string;
  tags?: string[];
  specs?: Record<string, string>;
  created_at?: string;
};

export type Banner = {
  id: string;
  title: string;
  description: string;
  image_url: string;
  link: string;
  product_slug: string | null;
  active: boolean;
  created_at?: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
  created_at?: string;
};

export type Coupon = {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  value: number | string;
  min_order: number | string;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  active: boolean;
  created_at?: string;
};

export type StoreOrder = {
  id: string;
  user_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  items: Array<{ slug: string; name: string; price: number; quantity: number }>;
  total: number | string;
  status: string;
  shipping_name: string;
  shipping_email: string;
  shipping_address: string;
  shipping_phone?: string;
  shipping_cost: number | string;
  payment_method: string;
  created_at: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin" | "super_admin";
  email_verified: boolean;
  created_at?: string;
};

export type SiteSettings = typeof defaultSettings;

export type CustomerProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  purchaseHistory: Array<{
    id: string;
    total: number;
    status: string;
    created_at: string;
    items: StoreOrder["items"];
  }>;
};

export type AdminDashboardData = {
  products: number;
  customers: number;
  customerReach: number;
  totalOrders: number;
  orderGrowth: number;
  successfulOrders: number;
  unsuccessfulOrders: number;
  pendingOrders: number;
  revenue: number;
  recentOrders: StoreOrder[];
  monthlyOrders: Array<{ label: string; orders: number; revenue: number }>;
  categoryReach: Array<{ category: string; products: number }>;
};

const state = {
  products: clone(initialProducts),
  banners: clone(initialBanners),
  categories: clone(initialCategories),
  coupons: clone(initialCoupons),
  orders: clone(initialOrders),
  users: [] as AdminUser[],
  siteSettings: clone(defaultSettings),
};

export function getDefaultSiteSettings(): SiteSettings {
  return clone(defaultSettings);
}

async function cached<T>(key: string, loader: () => Promise<T>, ttl = CACHE_TTL_MS): Promise<T> {
  const now = Date.now();
  const entry = cache.get(key) as CacheEntry<T> | undefined;

  if (entry && entry.expiresAt > now) {
    return entry.value;
  }

  const value = await loader();
  cache.set(key, { value, expiresAt: now + ttl });
  return value;
}

export function invalidateStoreCache(prefix?: string) {
  if (!prefix) {
    cache.clear();
    return;
  }

  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
}

export async function ensureStoreSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = await getDbClient();
      await client.query(`
        CREATE EXTENSION IF NOT EXISTS pgcrypto;

        CREATE TABLE IF NOT EXISTS products (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          slug TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          description TEXT NOT NULL,
          short_desc TEXT,
          price NUMERIC(10,2) NOT NULL,
          discount_price NUMERIC(10,2),
          image TEXT NOT NULL,
          images JSONB NOT NULL DEFAULT '[]'::jsonb,
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          is_flash_sale BOOLEAN NOT NULL DEFAULT FALSE,
          stock INTEGER NOT NULL DEFAULT 0,
          in_stock BOOLEAN NOT NULL DEFAULT TRUE,
          sku TEXT,
          details JSONB NOT NULL DEFAULT '{}'::jsonb,
          comments_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          reviews_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          brand TEXT,
          tags JSONB NOT NULL DEFAULT '[]'::jsonb,
          specs JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS banners (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          image_url TEXT NOT NULL,
          link TEXT NOT NULL DEFAULT '/products',
          product_slug TEXT,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS categories (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          description TEXT NOT NULL,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS coupons (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          code TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL DEFAULT 'percentage',
          value NUMERIC(10,2) NOT NULL DEFAULT 0,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id TEXT,
          customer_email TEXT,
          customer_name TEXT,
          shipping_name TEXT,
          shipping_email TEXT,
          shipping_phone TEXT,
          shipping_address TEXT,
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          total NUMERIC(10,2) NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS site_settings (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          payload JSONB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS admin_users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL DEFAULT 'customer',
          email_verified BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT NOW()
        );
      `);
    })();
  }

  return schemaReady;
}

export async function authenticateUser(email: string, password: string) {
  void email;
  void password;
  return null;
}

export async function createCustomer(input: { name: string; email: string; password: string }) {
  await ensureStoreSchema();

  const email = normalizeEmail(input.email);
  const existing = state.users.find((user) => user.email === email);
  if (existing) {
    return null;
  }

  const hashedPassword = await hashPassword(input.password);
  const user: AdminUser = {
    id: createId("user"),
    name: input.name.trim(),
    email,
    role: "customer",
    email_verified: true,
    created_at: new Date().toISOString(),
  };
  void hashedPassword;
  state.users.push(user);
  invalidateStoreCache("users");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
  return clone(user);
}

export async function getUserCount() {
  return cached("users:count", async () => state.users.length);
}

export async function getAdminUsers() {
  return cached("users:all", async () => clone(state.users));
}

export async function upsertAdminUser(input: {
  name: string;
  email: string;
  password: string;
  role: "admin" | "super_admin";
  emailVerified?: boolean;
}) {
  await ensureStoreSchema();

  const email = normalizeEmail(input.email);
  const existing = state.users.find((user) => user.email === email);

  if (existing) {
    existing.name = input.name.trim();
    existing.role = input.role;
    existing.email_verified = input.emailVerified ?? true;
    if (input.password.trim()) {
      await hashPassword(input.password);
    }
  } else {
    if (!input.password.trim()) {
      throw new Error("Password is required for a new admin.");
    }

    state.users.push({
      id: createId("user"),
      name: input.name.trim(),
      email,
      role: input.role,
      email_verified: input.emailVerified ?? true,
      created_at: new Date().toISOString(),
    });
  }

  invalidateStoreCache("users");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
}

export async function verifyUserEmail(userId: string, verified: boolean) {
  await ensureStoreSchema();
  const user = state.users.find((item) => item.id === userId);
  if (user) {
    user.email_verified = verified;
  }
  invalidateStoreCache("users");
  invalidateStoreCache("customers");
}

export async function deleteAdminUser(userId: string) {
  await ensureStoreSchema();
  state.users = state.users.filter((user) => user.id !== userId || user.role === "super_admin");
  invalidateStoreCache("users");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
}

export async function getProducts() {
  return cached("products:all", async () => {
    await ensureStoreSchema();
    const rows = await queryMany<Product>(
      `SELECT id, slug, name, category, description, short_desc as "shortDesc", price, discount_price as "discountPrice", image, images, featured, is_active as "isActive", is_featured as "isFeatured", is_flash_sale as "isFlashSale", stock, in_stock as "in_stock", sku, details, comments_enabled as "comments_enabled", reviews_enabled as "reviews_enabled", brand, tags, specs, created_at FROM products WHERE is_active = TRUE ORDER BY created_at DESC`
    );

    return rows.map((row) => ({
      ...row,
      price: Number(row.price),
      discountPrice: row.discountPrice === null ? null : Number(row.discountPrice),
      images: Array.isArray(row.images) ? row.images : [],
      details: (row.details as Record<string, string>) ?? {},
      tags: Array.isArray(row.tags) ? row.tags : [],
      specs: (row.specs as Record<string, string>) ?? {},
    }));
  });
}

export async function getProductBySlug(slug: string) {
  return cached(`products:slug:${slug}`, async () => {
    await ensureStoreSchema();
    const row = await queryOne<Product>(
      `SELECT id, slug, name, category, description, short_desc as "shortDesc", price, discount_price as "discountPrice", image, images, featured, is_active as "isActive", is_featured as "isFeatured", is_flash_sale as "isFlashSale", stock, in_stock as "in_stock", sku, details, comments_enabled as "comments_enabled", reviews_enabled as "reviews_enabled", brand, tags, specs, created_at FROM products WHERE slug = $1 LIMIT 1`,
      [slug]
    );

    if (!row) return null;
    return {
      ...row,
      price: Number(row.price),
      discountPrice: row.discountPrice === null ? null : Number(row.discountPrice),
      images: Array.isArray(row.images) ? row.images : [],
      details: (row.details as Record<string, string>) ?? {},
      tags: Array.isArray(row.tags) ? row.tags : [],
      specs: (row.specs as Record<string, string>) ?? {},
    };
  });
}

export async function getProductById(id: string) {
  return cached(`products:id:${id}`, async () => {
    await ensureStoreSchema();
    const row = await queryOne<Product>(
      `SELECT id, slug, name, category, description, short_desc as "shortDesc", price, discount_price as "discountPrice", image, images, featured, is_active as "isActive", is_featured as "isFeatured", is_flash_sale as "isFlashSale", stock, in_stock as "in_stock", sku, details, comments_enabled as "comments_enabled", reviews_enabled as "reviews_enabled", brand, tags, specs, created_at FROM products WHERE id = $1 LIMIT 1`,
      [id]
    );

    if (!row) return null;
    return {
      ...row,
      price: Number(row.price),
      discountPrice: row.discountPrice === null ? null : Number(row.discountPrice),
      images: Array.isArray(row.images) ? row.images : [],
      details: (row.details as Record<string, string>) ?? {},
      tags: Array.isArray(row.tags) ? row.tags : [],
      specs: (row.specs as Record<string, string>) ?? {},
    };
  });
}

export async function createProduct(input: {
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  images?: string[];
  featured?: boolean;
  isActive?: boolean;
  isFeatured?: boolean;
  isFlashSale?: boolean;
  stock?: number;
  in_stock?: boolean;
  sku?: string | null;
  details?: Record<string, string>;
  commentsEnabled?: boolean;
  reviewsEnabled?: boolean;
  shortDesc?: string;
  brand?: string;
  tags?: string[];
  specs?: Record<string, string>;
}) {
  await ensureStoreSchema();

  const slug = normalizeSlug(input.slug || input.name);
  const images = (input.images ?? []).map((url) => url.trim()).filter(Boolean);
  const image = input.image.trim() || images[0] || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80";
  const product: Product = {
    id: createId("product"),
    slug,
    name: input.name.trim(),
    category: input.category.trim() || "Uncategorized",
    description: input.description.trim(),
    shortDesc: input.shortDesc?.trim() || input.description.trim().slice(0, 120),
    price: input.price,
    discountPrice: null,
    image,
    images,
    featured: Boolean(input.featured || input.isFeatured),
    isActive: input.isActive ?? true,
    isFeatured: Boolean(input.isFeatured || input.featured),
    isFlashSale: Boolean(input.isFlashSale),
    stock: input.stock ?? 10,
    in_stock: input.in_stock ?? true,
    sku: input.sku?.trim() || null,
    details: input.details ?? {},
    comments_enabled: input.commentsEnabled ?? true,
    reviews_enabled: input.reviewsEnabled ?? true,
    brand: input.brand ?? "",
    tags: input.tags ?? [],
    specs: input.specs ?? {},
    created_at: new Date().toISOString(),
  };

  const result = await queryOne<{ id: string }>(
    `INSERT INTO products (slug, name, category, description, short_desc, price, discount_price, image, images, featured, is_active, is_featured, is_flash_sale, stock, in_stock, sku, details, comments_enabled, reviews_enabled, brand, tags, specs, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW())
     RETURNING id`,
    [
      product.slug,
      product.name,
      product.category,
      product.description,
      product.shortDesc ?? null,
      Number(product.price),
      product.discountPrice === null || product.discountPrice === undefined ? null : Number(product.discountPrice),
      product.image,
      JSON.stringify(product.images),
      Boolean(product.featured),
      Boolean(product.isActive),
      Boolean(product.isFeatured),
      Boolean(product.isFlashSale),
      product.stock,
      Boolean(product.in_stock),
      product.sku,
      JSON.stringify(product.details),
      Boolean(product.comments_enabled),
      Boolean(product.reviews_enabled),
      product.brand ?? null,
      JSON.stringify(product.tags ?? []),
      JSON.stringify(product.specs ?? {}),
    ]
  );

  const createdId = result?.id;
  if (createdId) {
    product.id = createdId;
  }

  invalidateStoreCache("products");
  invalidateStoreCache("admin");
  return clone(product);
}

export async function updateProduct(input: {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  images?: string[];
  featured?: boolean;
  isActive?: boolean;
  isFeatured?: boolean;
  isFlashSale?: boolean;
  stock?: number;
  in_stock?: boolean;
  sku?: string | null;
  details?: Record<string, string>;
  commentsEnabled?: boolean;
  reviewsEnabled?: boolean;
  shortDesc?: string;
  brand?: string;
  tags?: string[];
  specs?: Record<string, string>;
}) {
  await ensureStoreSchema();

  const existing = await getProductById(input.id);
  if (!existing) {
    return null;
  }

  const images = (input.images ?? []).map((url) => url.trim()).filter(Boolean);
  const image = input.image.trim() || images[0] || existing.image;
  const updated: Product = {
    ...existing,
    slug: normalizeSlug(input.slug || input.name),
    name: input.name.trim(),
    category: input.category.trim() || "Uncategorized",
    description: input.description.trim(),
    shortDesc: input.shortDesc?.trim() || input.description.trim().slice(0, 120),
    price: input.price,
    image,
    images,
    featured: Boolean(input.featured || input.isFeatured),
    isActive: input.isActive ?? existing.isActive ?? true,
    isFeatured: Boolean(input.isFeatured || input.featured),
    isFlashSale: Boolean(input.isFlashSale),
    stock: input.stock ?? existing.stock,
    in_stock: input.in_stock ?? existing.in_stock,
    sku: input.sku?.trim() || null,
    details: input.details ?? existing.details,
    comments_enabled: input.commentsEnabled ?? existing.comments_enabled,
    reviews_enabled: input.reviewsEnabled ?? existing.reviews_enabled,
    brand: input.brand ?? existing.brand ?? "",
    tags: input.tags ?? existing.tags ?? [],
    specs: input.specs ?? existing.specs ?? {},
  };

  await query(
    `UPDATE products SET slug = $1, name = $2, category = $3, description = $4, short_desc = $5, price = $6, discount_price = $7, image = $8, images = $9, featured = $10, is_active = $11, is_featured = $12, is_flash_sale = $13, stock = $14, in_stock = $15, sku = $16, details = $17, comments_enabled = $18, reviews_enabled = $19, brand = $20, tags = $21, specs = $22 WHERE id = $23`,
    [
      updated.slug,
      updated.name,
      updated.category,
      updated.description,
      updated.shortDesc ?? null,
      Number(updated.price),
      updated.discountPrice === null || updated.discountPrice === undefined ? null : Number(updated.discountPrice),
      updated.image,
      JSON.stringify(updated.images),
      Boolean(updated.featured),
      Boolean(updated.isActive),
      Boolean(updated.isFeatured),
      Boolean(updated.isFlashSale),
      updated.stock,
      Boolean(updated.in_stock),
      updated.sku,
      JSON.stringify(updated.details),
      Boolean(updated.comments_enabled),
      Boolean(updated.reviews_enabled),
      updated.brand ?? null,
      JSON.stringify(updated.tags ?? []),
      JSON.stringify(updated.specs ?? {}),
      input.id,
    ]
  );

  invalidateStoreCache("products");
  invalidateStoreCache("admin");
  return clone(updated);
}

export async function deleteProduct(id: string) {
  await ensureStoreSchema();
  await query(`DELETE FROM products WHERE id = $1`, [id]);
  invalidateStoreCache("products");
  invalidateStoreCache("admin");
}

export async function getActiveBanners() {
  return cached("banners:active", async () => clone(state.banners.filter((banner) => banner.active)));
}

export async function getBanners() {
  return cached("banners:all", async () => clone(state.banners));
}

export async function createBanner(input: {
  title: string;
  description: string;
  imageUrl: string;
  link: string;
  productSlug?: string;
  active?: boolean;
}) {
  await ensureStoreSchema();

  const banner: Banner = {
    id: createId("banner"),
    title: input.title.trim(),
    description: input.description.trim(),
    image_url: input.imageUrl.trim(),
    link: input.link.trim() || "/products",
    product_slug: input.productSlug?.trim() || null,
    active: input.active ?? true,
    created_at: new Date().toISOString(),
  };

  state.banners.unshift(banner);
  invalidateStoreCache("banners");
  return clone(banner);
}

export async function updateBanner(input: {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  link: string;
  productSlug?: string;
  active?: boolean;
}) {
  await ensureStoreSchema();
  const index = state.banners.findIndex((banner) => banner.id === input.id);
  if (index === -1) {
    return null;
  }

  state.banners[index] = {
    ...state.banners[index],
    title: input.title.trim(),
    description: input.description.trim(),
    image_url: input.imageUrl.trim(),
    link: input.link.trim() || "/products",
    product_slug: input.productSlug?.trim() || null,
    active: input.active ?? state.banners[index].active,
  };
  invalidateStoreCache("banners");
  return clone(state.banners[index]);
}

export async function deleteBanner(id: string) {
  await ensureStoreSchema();
  state.banners = state.banners.filter((banner) => banner.id !== id);
  invalidateStoreCache("banners");
}

export async function getCategories() {
  return cached("categories:all", async () => clone(state.categories));
}

export async function createCategory(input: { name: string; slug?: string; description: string; active?: boolean }) {
  await ensureStoreSchema();

  const category: Category = {
    id: createId("category"),
    name: input.name.trim(),
    slug: normalizeSlug(input.slug || input.name),
    description: input.description.trim(),
    active: input.active ?? true,
    created_at: new Date().toISOString(),
  };

  state.categories.unshift(category);
  invalidateStoreCache("categories");
  return clone(category);
}

export async function updateCategory(input: {
  id: string;
  name: string;
  slug: string;
  description: string;
  active?: boolean;
}) {
  await ensureStoreSchema();
  const index = state.categories.findIndex((category) => category.id === input.id);
  if (index === -1) {
    return;
  }

  state.categories[index] = {
    ...state.categories[index],
    name: input.name.trim(),
    slug: normalizeSlug(input.slug || input.name),
    description: input.description.trim(),
    active: input.active ?? state.categories[index].active,
  };
  invalidateStoreCache("categories");
}

export async function deleteCategory(id: string) {
  await ensureStoreSchema();
  state.categories = state.categories.filter((category) => category.id !== id);
  invalidateStoreCache("categories");
}

export async function getCoupons() {
  return cached("coupons:all", async () => clone(state.coupons));
}

export async function createCoupon(input: {
  code: string;
  discountType: "percentage" | "fixed";
  value: number;
  minOrder: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active?: boolean;
}) {
  await ensureStoreSchema();

  const coupon: Coupon = {
    id: createId("coupon"),
    code: input.code.trim().toUpperCase(),
    discount_type: input.discountType,
    value: input.value,
    min_order: input.minOrder,
    max_uses: input.maxUses ?? null,
    used_count: 0,
    expires_at: input.expiresAt || null,
    active: input.active ?? true,
    created_at: new Date().toISOString(),
  };

  state.coupons.unshift(coupon);
  invalidateStoreCache("coupons");
  return clone(coupon);
}

export async function updateCoupon(input: {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  value: number;
  minOrder: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active?: boolean;
}) {
  await ensureStoreSchema();
  const index = state.coupons.findIndex((coupon) => coupon.id === input.id);
  if (index === -1) {
    return;
  }

  state.coupons[index] = {
    ...state.coupons[index],
    code: input.code.trim().toUpperCase(),
    discount_type: input.discountType,
    value: input.value,
    min_order: input.minOrder,
    max_uses: input.maxUses ?? null,
    expires_at: input.expiresAt || null,
    active: input.active ?? state.coupons[index].active,
  };
  invalidateStoreCache("coupons");
}

export async function deleteCoupon(id: string) {
  await ensureStoreSchema();
  state.coupons = state.coupons.filter((coupon) => coupon.id !== id);
  invalidateStoreCache("coupons");
}

export async function createOrder(input: {
  userId?: string;
  items: Array<{ slug: string; name: string; price: number; quantity: number }>;
  total: number;
  shippingName: string;
  shippingEmail: string;
  shippingAddress: string;
  shippingCost?: number;
  shippingPhone?: string;
  paymentMethod?: string;
}) {
  await ensureStoreSchema();

  const order: StoreOrder = {
    id: createId("order"),
    user_id: input.userId || null,
    customer_name: input.shippingName || null,
    customer_email: input.shippingEmail || null,
    items: input.items,
    total: input.total,
    status: "pending",
    shipping_name: input.shippingName,
    shipping_email: input.shippingEmail,
    shipping_address: input.shippingAddress,
    shipping_phone: input.shippingPhone || undefined,
    shipping_cost: input.shippingCost ?? 0,
    payment_method: input.paymentMethod || "COD",
    created_at: new Date().toISOString(),
  };

  state.orders.unshift(order);
  invalidateStoreCache("orders");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
  return clone(order);
}

function mapOrder(row: StoreOrder) {
  return row;
}

export async function getOrdersByUser(userId: string) {
  return cached(`orders:user:${userId}`, async () => {
    const orders = state.orders.filter((order) => order.user_id === userId);
    return orders.map(mapOrder);
  });
}

export async function getAllOrders() {
  return cached("orders:all", async () => state.orders.map(mapOrder));
}

export async function updateOrderStatus(orderId: string, status: string) {
  await ensureStoreSchema();
  const order = state.orders.find((item) => item.id === orderId);
  if (order) {
    order.status = status;
  }
  invalidateStoreCache("orders");
  invalidateStoreCache("admin");
  invalidateStoreCache("customers");
}

export async function getAdminStats() {
  return cached("admin:stats", async () => {
    const stats = {
      products: state.products.length,
      orders: state.orders.length,
      users: state.users.length,
      revenue: state.orders.reduce((sum, order) => sum + Number(order.total), 0),
    };
    return stats;
  });
}

const successfulOrderStatuses = ["completed", "complete", "delivered", "success", "successful", "paid"];
const unsuccessfulOrderStatuses = ["cancelled", "canceled", "failed", "refunded", "returned", "unsuccessful"];

export function isSuccessfulOrderStatus(status: string) {
  return successfulOrderStatuses.includes(status.trim().toLowerCase());
}

export function isUnsuccessfulOrderStatus(status: string) {
  return unsuccessfulOrderStatuses.includes(status.trim().toLowerCase());
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  return cached("admin:dashboard", async () => {
    const currentOrders = state.orders.filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    });
    const previousOrders = state.orders.filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt < new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) && createdAt >= new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    });

    const orderGrowth = previousOrders.length === 0 ? (currentOrders.length > 0 ? 100 : 0) : ((currentOrders.length - previousOrders.length) / previousOrders.length) * 100;

    const successfulOrders = state.orders.filter((order) => isSuccessfulOrderStatus(order.status)).length;
    const unsuccessfulOrders = state.orders.filter((order) => isUnsuccessfulOrderStatus(order.status)).length;
    const pendingOrders = state.orders.length - successfulOrders - unsuccessfulOrders;

    const monthlyOrders = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, index) => ({
      label: month,
      orders: state.orders.filter((order) => new Date(order.created_at).getMonth() === index).length,
      revenue: state.orders.filter((order) => new Date(order.created_at).getMonth() === index).reduce((sum, order) => sum + Number(order.total), 0),
    }));

    const categoryReach = Array.from(new Map(state.products.map((product) => [product.category, 0])).keys()).map((category) => ({
      category,
      products: state.products.filter((product) => product.category === category).length,
    }));

    return {
      products: state.products.length,
      customers: state.users.filter((user) => user.role === "customer").length,
      customerReach: state.orders.length,
      totalOrders: state.orders.length,
      orderGrowth,
      successfulOrders,
      unsuccessfulOrders,
      pendingOrders,
      revenue: state.orders.reduce((sum, order) => sum + Number(order.total), 0),
      recentOrders: state.orders.slice(0, 6),
      monthlyOrders,
      categoryReach,
    };
  });
}

export async function getCustomerProfiles(): Promise<CustomerProfile[]> {
  return cached("customers:profiles", async () => {
    const customers = new Map<string, CustomerProfile>();

    for (const user of state.users) {
      if (user.role !== "customer") continue;
      const email = normalizeEmail(user.email);
      customers.set(email, {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: "",
        address: "",
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null,
        purchaseHistory: [],
      });
    }

    for (const order of state.orders) {
      const email = normalizeEmail(order.shipping_email || order.customer_email || `guest-${order.id}`);
      const existing = customers.get(email);
      const profile = existing ?? {
        id: order.user_id ?? `guest-${order.id}`,
        name: order.shipping_name || order.customer_name || "Guest customer",
        email: order.shipping_email || order.customer_email || "Guest checkout",
        phone: "",
        address: "",
        orderCount: 0,
        totalSpent: 0,
        lastOrderAt: null,
        purchaseHistory: [],
      };

      profile.name = order.shipping_name || profile.name;
      profile.email = order.shipping_email || profile.email;
      profile.phone = order.shipping_phone || profile.phone;
      profile.address = order.shipping_address || profile.address;
      profile.orderCount += 1;
      profile.totalSpent += Number(order.total);
      profile.lastOrderAt = !profile.lastOrderAt || new Date(order.created_at) > new Date(profile.lastOrderAt) ? order.created_at : profile.lastOrderAt;
      profile.purchaseHistory.push({
        id: order.id,
        total: Number(order.total),
        status: order.status,
        created_at: order.created_at,
        items: order.items,
      });
      customers.set(email, profile);
    }

    return [...customers.values()]
      .map((profile) => ({
        ...profile,
        purchaseHistory: profile.purchaseHistory.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
      }))
      .sort((a, b) => {
        const aTime = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
        const bTime = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
        return bTime - aTime;
      });
  });
}

export async function getSiteSettings() {
  return cached("settings:site", async () => clone(state.siteSettings));
}

export async function updateSiteSettings(settings: SiteSettings) {
  await ensureStoreSchema();
  state.siteSettings = clone(settings);
  invalidateStoreCache("settings");
}

export async function resetStorefrontDefaults() {
  await ensureStoreSchema();
  state.products = clone(initialProducts);
  state.banners = clone(initialBanners);
  state.categories = clone(initialCategories);
  state.coupons = clone(initialCoupons);
  state.orders = clone(initialOrders);
  state.users = [];
  state.siteSettings = getDefaultSiteSettings();
  invalidateStoreCache();
}
