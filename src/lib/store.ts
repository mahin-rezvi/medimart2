import { getDbClient, query, queryOne, queryMany } from "./db";

const CACHE_TTL_MS = 60_000;

type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

const cache = new Map<string, CacheEntry<unknown>>();
let schemaReady: Promise<void> | null = null;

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
          discount_type TEXT NOT NULL DEFAULT 'percentage',
          value NUMERIC(10,2) NOT NULL DEFAULT 0,
          min_order NUMERIC(10,2) NOT NULL DEFAULT 0,
          max_uses INTEGER,
          used_count INTEGER NOT NULL DEFAULT 0,
          expires_at DATE,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID,
          clerk_user_id TEXT,
          shipping_name TEXT,
          shipping_email TEXT,
          shipping_phone TEXT,
          shipping_address TEXT,
          shipping_cost NUMERIC(10,2) DEFAULT 0,
          payment_method TEXT DEFAULT 'COD',
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          total NUMERIC(10,2) NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS site_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMP DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS admin_users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          role TEXT NOT NULL DEFAULT 'customer',
          email_verified BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMP DEFAULT NOW()
        );
        ALTER TABLE products
          ADD COLUMN IF NOT EXISTS short_desc TEXT,
          ADD COLUMN IF NOT EXISTS discount_price NUMERIC(10,2),
          ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS is_flash_sale BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS sku TEXT,
          ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb,
          ADD COLUMN IF NOT EXISTS comments_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS reviews_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          ADD COLUMN IF NOT EXISTS brand TEXT,
          ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS specs JSONB NOT NULL DEFAULT '{}'::jsonb;
        ALTER TABLE orders
          ADD COLUMN IF NOT EXISTS clerk_user_id TEXT,
          ADD COLUMN IF NOT EXISTS shipping_phone TEXT,
          ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(10,2) DEFAULT 0,
          ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'COD';
        CREATE INDEX IF NOT EXISTS orders_clerk_user_id_idx ON orders (clerk_user_id);
        ALTER TABLE coupons
          ADD COLUMN IF NOT EXISTS discount_type TEXT NOT NULL DEFAULT 'percentage',
          ADD COLUMN IF NOT EXISTS min_order NUMERIC(10,2) NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS max_uses INTEGER,
          ADD COLUMN IF NOT EXISTS used_count INTEGER NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS expires_at DATE;
      `);
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }

  return schemaReady;
}

async function getStoredUsers() {
  await ensureStoreSchema();
  return queryMany<AdminUser>("SELECT id, name, email, role, email_verified, created_at FROM admin_users ORDER BY created_at DESC");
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
      `SELECT id, slug, name, category, description, short_desc as "shortDesc", price, discount_price as "discountPrice", image, images, featured, is_active as "isActive", is_featured as "isFeatured", is_flash_sale as "isFlashSale", stock, in_stock as "in_stock", sku, details, comments_enabled as "comments_enabled", reviews_enabled as "reviews_enabled", brand, tags, specs, created_at FROM products WHERE slug = $1 AND is_active LIMIT 1`,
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
    id: crypto.randomUUID(),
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
  await ensureStoreSchema();
  return queryMany<Banner>("SELECT * FROM banners WHERE active ORDER BY created_at DESC");
}

export async function getBanners() {
  await ensureStoreSchema();
  return queryMany<Banner>("SELECT * FROM banners ORDER BY created_at DESC");
}

type BannerInput = {
  title: string;
  description: string;
  imageUrl: string;
  link: string;
  productSlug?: string;
  active?: boolean;
};

function bannerValues(input: BannerInput) {
  return [
    input.title.trim(), input.description.trim(), input.imageUrl.trim(),
    input.link.trim() || "/products", input.productSlug?.trim() || null, input.active ?? null,
  ];
}

export async function createBanner(input: BannerInput) {
  await ensureStoreSchema();
  return queryOne<Banner>(`
    INSERT INTO banners (title, description, image_url, link, product_slug, active)
    VALUES ($1, $2, $3, $4, $5, COALESCE($6, true)) RETURNING *
  `, bannerValues(input));
}

export async function updateBanner(input: BannerInput & { id: string }) {
  await ensureStoreSchema();
  return queryOne<Banner>(`
    UPDATE banners SET title=$1, description=$2, image_url=$3, link=$4,
      product_slug=$5, active=COALESCE($6, active) WHERE id=$7 RETURNING *
  `, [...bannerValues(input), input.id]);
}

export async function deleteBanner(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM banners WHERE id=$1", [id]);
}

export async function getCategories() {
  await ensureStoreSchema();
  return queryMany<Category>("SELECT * FROM categories ORDER BY created_at DESC");
}

type CategoryInput = { name: string; slug?: string; description: string; active?: boolean };

export async function createCategory(input: CategoryInput) {
  await ensureStoreSchema();
  return queryOne<Category>(`
    INSERT INTO categories (name, slug, description, active)
    VALUES ($1, $2, $3, COALESCE($4, true)) RETURNING *
  `, [input.name.trim(), normalizeSlug(input.slug || input.name), input.description.trim(), input.active ?? null]);
}

export async function updateCategory(input: CategoryInput & { id: string }) {
  await ensureStoreSchema();
  await query(`
    UPDATE categories SET name=$1, slug=$2, description=$3, active=COALESCE($4, active) WHERE id=$5
  `, [input.name.trim(), normalizeSlug(input.slug || input.name), input.description.trim(), input.active ?? null, input.id]);
}

export async function deleteCategory(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM categories WHERE id=$1", [id]);
}

export async function getCoupons() {
  await ensureStoreSchema();
  return queryMany<Coupon>("SELECT * FROM coupons ORDER BY created_at DESC");
}

type CouponInput = {
  code: string;
  discountType: "percentage" | "fixed";
  value: number;
  minOrder: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active?: boolean;
};

function couponValues(input: CouponInput) {
  return [input.code.trim().toUpperCase(), input.discountType, input.value, input.minOrder,
    input.maxUses ?? null, input.expiresAt || null, input.active ?? null];
}

export async function createCoupon(input: CouponInput) {
  await ensureStoreSchema();
  return queryOne<Coupon>(`
    INSERT INTO coupons (code, discount_type, value, min_order, max_uses, expires_at, active)
    VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, true)) RETURNING *
  `, couponValues(input));
}

export async function updateCoupon(input: CouponInput & { id: string }) {
  await ensureStoreSchema();
  await query(`
    UPDATE coupons SET code=$1, discount_type=$2, value=$3, min_order=$4,
      max_uses=$5, expires_at=$6, active=COALESCE($7, active) WHERE id=$8
  `, [...couponValues(input), input.id]);
}

export async function deleteCoupon(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM coupons WHERE id=$1", [id]);
}

const orderFields = `id, COALESCE(clerk_user_id, user_id::text) AS user_id,
  shipping_name AS customer_name, shipping_email AS customer_email,
  items, total, status, shipping_name, shipping_email, shipping_address, shipping_phone,
  COALESCE(shipping_cost, 0) AS shipping_cost, COALESCE(payment_method, 'COD') AS payment_method, created_at`;

export async function createOrder(input: {
  userId?: string;
  items: Array<{ slug: string; quantity: number }>;
  shippingName: string;
  shippingEmail: string;
  shippingAddress: string;
  shippingCost: number;
  shippingPhone?: string;
}) {
  const quantities = new Map<string, number>();
  for (const item of input.items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
      throw new Error("Invalid cart quantity.");
    }
    const quantity = (quantities.get(item.slug) ?? 0) + item.quantity;
    if (quantity > 99) throw new Error("Invalid cart quantity.");
    quantities.set(item.slug, quantity);
  }
  if (!quantities.size || quantities.size > 30) throw new Error("Invalid cart.");

  await ensureStoreSchema();
  const client = await getDbClient().connect();
  try {
    await client.query("BEGIN");
    const items: StoreOrder["items"] = [];
    let subtotalInCents = 0;
    for (const [slug, quantity] of [...quantities].sort(([a], [b]) => a.localeCompare(b))) {
      const result = await client.query<{ name: string; price: string }>(`
        UPDATE products SET stock = stock - $2, in_stock = stock - $2 > 0
        WHERE slug = $1 AND is_active AND in_stock AND stock >= $2
        RETURNING name, price
      `, [slug, quantity]);
      const product = result.rows[0];
      if (!product) throw new Error("A product in your cart is no longer available in that quantity.");
      const cents = Math.round(Number(product.price) * 100);
      items.push({ slug, name: product.name, price: cents / 100, quantity });
      subtotalInCents += cents * quantity;
    }
    const result = await client.query<StoreOrder>(`
      INSERT INTO orders (clerk_user_id, shipping_name, shipping_email, shipping_address,
        shipping_phone, shipping_cost, payment_method, items, total)
      VALUES ($1, $2, $3, $4, $5, $6, 'COD', $7::jsonb, $8) RETURNING ${orderFields}
    `, [input.userId ?? null, input.shippingName, input.shippingEmail, input.shippingAddress,
      input.shippingPhone ?? null, input.shippingCost, JSON.stringify(items), subtotalInCents / 100 + input.shippingCost]);
    await client.query("COMMIT");
    invalidateStoreCache();
    return result.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getOrdersByUser(userId: string) {
  await ensureStoreSchema();
  return queryMany<StoreOrder>(`SELECT ${orderFields} FROM orders WHERE COALESCE(clerk_user_id, user_id::text)=$1 ORDER BY created_at DESC`, [userId]);
}

export async function getAllOrders() {
  await ensureStoreSchema();
  return queryMany<StoreOrder>(`SELECT ${orderFields} FROM orders ORDER BY created_at DESC`);
}

export async function updateOrderStatus(id: string, status: string) {
  await ensureStoreSchema();
  await query("UPDATE orders SET status=$2 WHERE id=$1", [id, status]);
  invalidateStoreCache();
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
    const [orders, users, products] = await Promise.all([getAllOrders(), getStoredUsers(), getProducts()]);
    const currentOrders = orders.filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    });
    const previousOrders = orders.filter((order) => {
      const createdAt = new Date(order.created_at);
      return createdAt < new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) && createdAt >= new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    });

    const orderGrowth = previousOrders.length === 0 ? (currentOrders.length > 0 ? 100 : 0) : ((currentOrders.length - previousOrders.length) / previousOrders.length) * 100;

    const successfulOrders = orders.filter((order) => isSuccessfulOrderStatus(order.status)).length;
    const unsuccessfulOrders = orders.filter((order) => isUnsuccessfulOrderStatus(order.status)).length;
    const pendingOrders = orders.length - successfulOrders - unsuccessfulOrders;

    const monthlyOrders = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, index) => ({
      label: month,
      orders: orders.filter((order) => new Date(order.created_at).getMonth() === index).length,
      revenue: orders.filter((order) => new Date(order.created_at).getMonth() === index).reduce((sum, order) => sum + Number(order.total), 0),
    }));

    const categoryReach = Array.from(new Map(products.map((product) => [product.category, 0])).keys()).map((category) => ({
      category,
      products: products.filter((product) => product.category === category).length,
    }));

    return {
      products: products.length,
      customers: users.filter((user) => user.role === "customer").length,
      customerReach: orders.length,
      totalOrders: orders.length,
      orderGrowth,
      successfulOrders,
      unsuccessfulOrders,
      pendingOrders,
      revenue: orders.reduce((sum, order) => sum + Number(order.total), 0),
      recentOrders: orders.slice(0, 6),
      monthlyOrders,
      categoryReach,
    };
  });
}

export async function getCustomerProfiles(): Promise<CustomerProfile[]> {
  return cached("customers:profiles", async () => {
    const [orders, users] = await Promise.all([getAllOrders(), getStoredUsers()]);
    const customers = new Map<string, CustomerProfile>();

    for (const user of users) {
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

    for (const order of orders) {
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
  await ensureStoreSchema();
  return cached("settings:site", async () => {
    const row = await queryOne<{ value: Partial<SiteSettings> }>("SELECT value FROM site_settings WHERE key = 'storefront'");
    const settings = row?.value;
    return {
      store: { ...defaultSettings.store, ...settings?.store },
      contact: { ...defaultSettings.contact, ...settings?.contact },
      theme: { ...defaultSettings.theme, ...settings?.theme },
      home: { ...defaultSettings.home, ...settings?.home },
      catalog: { ...defaultSettings.catalog, ...settings?.catalog },
      reset: { ...defaultSettings.reset, ...settings?.reset },
    };
  });
}

export async function updateSiteSettings(settings: SiteSettings) {
  await ensureStoreSchema();
  await query(`
    INSERT INTO site_settings (key, value) VALUES ('storefront', $1::jsonb)
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
  `, [JSON.stringify(settings)]);
  invalidateStoreCache("settings");
}

export async function resetStorefrontDefaults() {
  await updateSiteSettings(getDefaultSiteSettings());
}
