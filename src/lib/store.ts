import { comparePassword, hashPassword } from "./auth";
import { query } from "./db";

const CACHE_TTL_MS = 60_000;

type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

const cache = new Map<string, CacheEntry<unknown>>();
let schemaReady: Promise<void> | null = null;

const initialProducts = [
  {
    slug: "wireless-headphones",
    name: "Wireless Headphones",
    category: "Audio",
    description: "Immersive sound with 40 hours of battery life.",
    price: 129.99,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    featured: true,
    stock: 8,
    in_stock: true,
  },
  {
    slug: "smart-watch",
    name: "Smart Watch",
    category: "Wearables",
    description: "Track health, sleep, and workouts in style.",
    price: 199.99,
    image:
      "https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80",
    featured: true,
    stock: 12,
    in_stock: true,
  },
  {
    slug: "laptop-stand",
    name: "Ergo Laptop Stand",
    category: "Desk Setup",
    description: "Adjustable aluminum stand for better posture.",
    price: 89.5,
    image:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    featured: false,
    stock: 15,
    in_stock: true,
  },
  {
    slug: "travel-bag",
    name: "Travel Carry-On",
    category: "Lifestyle",
    description: "Lightweight carry-on with smart compartments.",
    price: 159,
    image:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    featured: false,
    stock: 6,
    in_stock: true,
  },
] as const;

const initialBanners = [
  {
    title: "Flash Sale Weekend",
    description: "Save on premium gadgets and lifestyle essentials.",
    image_url:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80",
    link: "/products",
    product_slug: "wireless-headphones",
    active: true,
  },
  {
    title: "New Smart Gear",
    description: "Discover our latest wearable tech and smart accessories.",
    image_url:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
    link: "/products/smart-watch",
    product_slug: "smart-watch",
    active: true,
  },
] as const;

const initialCategories = [
  { name: "Audio", slug: "audio", description: "Headphones, speakers, and listening gear." },
  { name: "Wearables", slug: "wearables", description: "Smart watches and everyday tech." },
  { name: "Desk Setup", slug: "desk-setup", description: "Workstation essentials." },
  { name: "Lifestyle", slug: "lifestyle", description: "Travel and daily carry products." },
] as const;

const defaultSettings = {
  store: {
    name: "Anikka Shop",
    tagline: "Premium products with fast checkout and real-time order tracking.",
    footerNote: "Powered by Neon Postgres.",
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
    heroEyebrow: "Neon-powered storefront",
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

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number | string;
  image: string;
  images: string[];
  featured: boolean;
  stock: number;
  in_stock: boolean;
  sku: string | null;
  details: Record<string, string>;
  comments_enabled: boolean;
  reviews_enabled: boolean;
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

export function getDefaultSiteSettings(): SiteSettings {
  return structuredClone(defaultSettings);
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
    schemaReady = setupStoreSchema().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }

  return schemaReady;
}

async function setupStoreSchema() {
  await query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    ALTER TABLE users
      ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS products (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price NUMERIC(10,2) NOT NULL,
      image TEXT NOT NULL,
      featured BOOLEAN DEFAULT FALSE,
      stock INTEGER DEFAULT 10,
      in_stock BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    ALTER TABLE products
      ADD COLUMN IF NOT EXISTS images JSONB NOT NULL DEFAULT '[]'::jsonb,
      ADD COLUMN IF NOT EXISTS sku TEXT,
      ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb,
      ADD COLUMN IF NOT EXISTS comments_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS reviews_enabled BOOLEAN NOT NULL DEFAULT TRUE;
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS orders (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      items JSONB NOT NULL,
      total NUMERIC(10,2) NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      shipping_name TEXT NOT NULL,
      shipping_email TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS banners (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '/products',
      product_slug TEXT,
      active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS categories (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS coupons (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL DEFAULT 'percentage',
      value NUMERIC(10,2) NOT NULL,
      min_order NUMERIC(10,2) NOT NULL DEFAULT 0,
      max_uses INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at DATE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await query(`
    ALTER TABLE site_settings
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
  `);

  try {
    await query(`ALTER TABLE orders ALTER COLUMN user_id DROP NOT NULL;`);
    await query(`
      ALTER TABLE orders 
        ADD COLUMN IF NOT EXISTS shipping_cost NUMERIC(10,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS shipping_phone TEXT,
        ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'COD';
    `);
  } catch (e) {
    // Ignore if already dropped or errors
  }

  await seedSuperAdmin();
  await seedInitialData();
}

async function seedSuperAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return;
  }

  const email = normalizeEmail(adminEmail);
  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);

  if (existing.rowCount) {
    await query(
      "UPDATE users SET role = 'super_admin', email_verified = TRUE WHERE email = $1",
      [email]
    );
    return;
  }

  const passwordHash = await hashPassword(adminPassword);
  await query(
    `INSERT INTO users (name, email, password_hash, role, email_verified)
     VALUES ($1, $2, $3, 'super_admin', TRUE)`,
    ["Super Admin", email, passwordHash]
  );
}

async function seedInitialData() {
  for (const category of initialCategories) {
    await query(
      `INSERT INTO categories (name, slug, description, active)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (slug) DO NOTHING`,
      [category.name, category.slug, category.description]
    );
  }

  for (const product of initialProducts) {
    await query(
      `INSERT INTO products (slug, name, category, description, price, image, featured, stock, in_stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (slug) DO NOTHING`,
      [
        product.slug,
        product.name,
        product.category,
        product.description,
        product.price,
        product.image,
        product.featured,
        product.stock,
        product.in_stock,
      ]
    );
  }

  for (const banner of initialBanners) {
    await query(
      `INSERT INTO banners (title, description, image_url, link, product_slug, active)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT DO NOTHING`,
      [
        banner.title,
        banner.description,
        banner.image_url,
        banner.link,
        banner.product_slug,
        banner.active,
      ]
    );
  }

  await query(
    `INSERT INTO site_settings (key, value)
     VALUES ('site', $1::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(defaultSettings)]
  );
}

export async function authenticateUser(email: string, password: string) {
  await ensureStoreSchema();

  const result = await query(
    `SELECT id, name, email, password_hash, role, email_verified
     FROM users WHERE email = $1`,
    [normalizeEmail(email)]
  );
  const row = result.rows[0];

  if (!row) {
    return null;
  }

  const valid = await comparePassword(password, row.password_hash);
  if (!valid) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    email_verified: row.email_verified,
  } as AdminUser;
}

export async function createCustomer(input: { name: string; email: string; password: string }) {
  await ensureStoreSchema();

  try {
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, 'customer', TRUE)
       RETURNING id, name, email, role, email_verified, created_at`,
      [input.name.trim(), normalizeEmail(input.email), await hashPassword(input.password)]
    );

    invalidateStoreCache("users");
    invalidateStoreCache("customers");
    invalidateStoreCache("admin");
    return result.rows[0] as AdminUser;
  } catch (error: any) {
    if (error.code === '23505' || error.message?.includes('users_email_key') || error.message?.includes('unique constraint')) {
      return null;
    }
    throw error;
  }
}

export async function getUserCount() {
  return cached("users:count", async () => {
    await ensureStoreSchema();
    const result = await query("SELECT COUNT(*)::int AS count FROM users");
    return result.rows[0].count as number;
  });
}

export async function getAdminUsers() {
  return cached("users:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, name, email, role, email_verified, created_at
       FROM users ORDER BY created_at DESC`
    );
    return result.rows as AdminUser[];
  });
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
  const existing = await query("SELECT id FROM users WHERE email = $1", [email]);

  if (existing.rowCount) {
    const params: unknown[] = [
      input.name.trim(),
      input.role,
      input.emailVerified ?? true,
      email,
    ];
    let passwordSql = "";

    if (input.password.trim()) {
      params.splice(3, 0, await hashPassword(input.password));
      passwordSql = ", password_hash = $4";
      params[4] = email;
    }

    await query(
      `UPDATE users
       SET name = $1, role = $2, email_verified = $3${passwordSql}
       WHERE email = $${params.length}`,
      params
    );
  } else {
    if (!input.password.trim()) {
      throw new Error("Password is required for a new admin.");
    }

    await query(
      `INSERT INTO users (name, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        input.name.trim(),
        email,
        await hashPassword(input.password),
        input.role,
        input.emailVerified ?? true,
      ]
    );
  }

  invalidateStoreCache("users");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
}

export async function verifyUserEmail(userId: string, verified: boolean) {
  await ensureStoreSchema();
  await query("UPDATE users SET email_verified = $1 WHERE id = $2", [verified, userId]);
  invalidateStoreCache("users");
  invalidateStoreCache("customers");
}

export async function deleteAdminUser(userId: string) {
  await ensureStoreSchema();
  await query("DELETE FROM users WHERE id = $1 AND role <> 'super_admin'", [userId]);
  invalidateStoreCache("users");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
}

export async function getProducts() {
  return cached("products:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, slug, name, category, description, price, image,
              COALESCE(images, '[]'::jsonb) AS images, featured, stock, in_stock,
              sku, COALESCE(details, '{}'::jsonb) AS details,
              comments_enabled, reviews_enabled, created_at
       FROM products ORDER BY featured DESC, created_at DESC`
    );
    return result.rows as Product[];
  });
}

export async function getProductBySlug(slug: string) {
  return cached(`products:slug:${slug}`, async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, slug, name, category, description, price, image,
              COALESCE(images, '[]'::jsonb) AS images, featured, stock, in_stock,
              sku, COALESCE(details, '{}'::jsonb) AS details,
              comments_enabled, reviews_enabled, created_at
       FROM products WHERE slug = $1`,
      [slug]
    );
    return (result.rows[0] as Product | undefined) ?? null;
  });
}

export async function getProductById(id: string) {
  return cached(`products:id:${id}`, async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, slug, name, category, description, price, image,
              COALESCE(images, '[]'::jsonb) AS images, featured, stock, in_stock,
              sku, COALESCE(details, '{}'::jsonb) AS details,
              comments_enabled, reviews_enabled, created_at
       FROM products WHERE id = $1`,
      [id]
    );
    return (result.rows[0] as Product | undefined) ?? null;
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
  stock?: number;
  in_stock?: boolean;
  sku?: string | null;
  details?: Record<string, string>;
  commentsEnabled?: boolean;
  reviewsEnabled?: boolean;
}) {
  await ensureStoreSchema();

  const slug = normalizeSlug(input.slug || input.name);
  const images = (input.images ?? []).map((url) => url.trim()).filter(Boolean);
  const image = input.image.trim() || images[0] || initialProducts[0].image;
  const result = await query(
    `INSERT INTO products (
       slug, name, category, description, price, image, images, featured,
       stock, in_stock, sku, details, comments_enabled, reviews_enabled
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12::jsonb, $13, $14)
     RETURNING id, slug, name, category, description, price, image,
               images, featured, stock, in_stock, sku, details, comments_enabled, reviews_enabled`,
    [
      slug,
      input.name.trim(),
      input.category.trim(),
      input.description.trim(),
      input.price,
      image,
      JSON.stringify(images),
      input.featured ?? false,
      input.stock ?? 10,
      input.in_stock ?? true,
      input.sku?.trim() || null,
      JSON.stringify(input.details ?? {}),
      input.commentsEnabled ?? true,
      input.reviewsEnabled ?? true,
    ]
  );

  invalidateStoreCache("products");
  invalidateStoreCache("admin");
  return result.rows[0] as Product;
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
  stock?: number;
  in_stock?: boolean;
  sku?: string | null;
  details?: Record<string, string>;
  commentsEnabled?: boolean;
  reviewsEnabled?: boolean;
}) {
  await ensureStoreSchema();

  const images = (input.images ?? []).map((url) => url.trim()).filter(Boolean);
  const image = input.image.trim() || images[0] || initialProducts[0].image;
  const result = await query(
    `UPDATE products
     SET slug = $2, name = $3, category = $4, description = $5, price = $6,
         image = $7, images = $8::jsonb, featured = $9, stock = $10,
         in_stock = $11, sku = $12, details = $13::jsonb,
         comments_enabled = $14, reviews_enabled = $15
     WHERE id = $1
     RETURNING id, slug, name, category, description, price, image,
               images, featured, stock, in_stock, sku, details, comments_enabled, reviews_enabled`,
    [
      input.id,
      normalizeSlug(input.slug || input.name),
      input.name.trim(),
      input.category.trim(),
      input.description.trim(),
      input.price,
      image,
      JSON.stringify(images),
      input.featured ?? false,
      input.stock ?? 0,
      input.in_stock ?? false,
      input.sku?.trim() || null,
      JSON.stringify(input.details ?? {}),
      input.commentsEnabled ?? true,
      input.reviewsEnabled ?? true,
    ]
  );

  invalidateStoreCache("products");
  invalidateStoreCache("admin");
  return result.rows[0] as Product;
}

export async function deleteProduct(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM products WHERE id = $1", [id]);
  invalidateStoreCache("products");
  invalidateStoreCache("admin");
}

export async function getActiveBanners() {
  return cached("banners:active", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, title, description, image_url, link, product_slug, active, created_at
       FROM banners WHERE active = TRUE ORDER BY created_at DESC`
    );
    return result.rows as Banner[];
  });
}

export async function getBanners() {
  return cached("banners:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, title, description, image_url, link, product_slug, active, created_at
       FROM banners ORDER BY created_at DESC`
    );
    return result.rows as Banner[];
  });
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

  const result = await query(
    `INSERT INTO banners (title, description, image_url, link, product_slug, active)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, title, description, image_url, link, product_slug, active`,
    [
      input.title.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      input.link.trim() || "/products",
      input.productSlug?.trim() || null,
      input.active ?? true,
    ]
  );

  invalidateStoreCache("banners");
  return result.rows[0] as Banner;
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

  const result = await query(
    `UPDATE banners
     SET title = $2, description = $3, image_url = $4, link = $5, product_slug = $6, active = $7
     WHERE id = $1
     RETURNING id, title, description, image_url, link, product_slug, active`,
    [
      input.id,
      input.title.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      input.link.trim() || "/products",
      input.productSlug?.trim() || null,
      input.active ?? false,
    ]
  );

  invalidateStoreCache("banners");
  return result.rows[0] as Banner;
}

export async function deleteBanner(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM banners WHERE id = $1", [id]);
  invalidateStoreCache("banners");
}

export async function getCategories() {
  return cached("categories:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, name, slug, description, active, created_at
       FROM categories ORDER BY name ASC`
    );
    return result.rows as Category[];
  });
}

export async function createCategory(input: { name: string; slug?: string; description: string; active?: boolean }) {
  await ensureStoreSchema();

  const result = await query(
    `INSERT INTO categories (name, slug, description, active)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, slug, description, active, created_at`,
    [
      input.name.trim(),
      normalizeSlug(input.slug || input.name),
      input.description.trim(),
      input.active ?? true,
    ]
  );

  invalidateStoreCache("categories");
  return result.rows[0] as Category;
}

export async function updateCategory(input: {
  id: string;
  name: string;
  slug: string;
  description: string;
  active?: boolean;
}) {
  await ensureStoreSchema();
  await query(
    `UPDATE categories
     SET name = $2, slug = $3, description = $4, active = $5
     WHERE id = $1`,
    [
      input.id,
      input.name.trim(),
      normalizeSlug(input.slug || input.name),
      input.description.trim(),
      input.active ?? false,
    ]
  );

  invalidateStoreCache("categories");
}

export async function deleteCategory(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM categories WHERE id = $1", [id]);
  invalidateStoreCache("categories");
}

export async function getCoupons() {
  return cached("coupons:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, code, discount_type, value, min_order, max_uses, used_count, expires_at, active, created_at
       FROM coupons ORDER BY created_at DESC`
    );
    return result.rows as Coupon[];
  });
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

  const result = await query(
    `INSERT INTO coupons (code, discount_type, value, min_order, max_uses, expires_at, active)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, code, discount_type, value, min_order, max_uses, used_count, expires_at, active, created_at`,
    [
      input.code.trim().toUpperCase(),
      input.discountType,
      input.value,
      input.minOrder,
      input.maxUses ?? null,
      input.expiresAt || null,
      input.active ?? true,
    ]
  );

  invalidateStoreCache("coupons");
  return result.rows[0] as Coupon;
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
  await query(
    `UPDATE coupons
     SET code = $2, discount_type = $3, value = $4, min_order = $5,
         max_uses = $6, expires_at = $7, active = $8
     WHERE id = $1`,
    [
      input.id,
      input.code.trim().toUpperCase(),
      input.discountType,
      input.value,
      input.minOrder,
      input.maxUses ?? null,
      input.expiresAt || null,
      input.active ?? false,
    ]
  );

  invalidateStoreCache("coupons");
}

export async function deleteCoupon(id: string) {
  await ensureStoreSchema();
  await query("DELETE FROM coupons WHERE id = $1", [id]);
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

  const result = await query(
    `INSERT INTO orders (user_id, items, total, shipping_name, shipping_email, shipping_address, shipping_cost, shipping_phone, payment_method)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, user_id, items, total, status, shipping_name, shipping_email, shipping_address, shipping_cost, shipping_phone, payment_method, created_at`,
    [
      input.userId || null,
      JSON.stringify(input.items),
      input.total,
      input.shippingName,
      input.shippingEmail,
      input.shippingAddress,
      input.shippingCost ?? 0,
      input.shippingPhone || null,
      input.paymentMethod || 'COD',
    ]
  );

  invalidateStoreCache("orders");
  invalidateStoreCache("customers");
  invalidateStoreCache("admin");
  return result.rows[0] as StoreOrder;
}

function mapOrder(row: Record<string, unknown>) {
  const rawItems = row.items;
  const items =
    typeof rawItems === "string"
      ? (JSON.parse(rawItems) as StoreOrder["items"])
      : (rawItems as StoreOrder["items"]);

  return {
    ...row,
    items,
  } as StoreOrder;
}

export async function getOrdersByUser(userId: string) {
  return cached(`orders:user:${userId}`, async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT id, user_id, items, total, status, shipping_name, shipping_email, shipping_address, shipping_cost, shipping_phone, payment_method, created_at,
              shipping_name AS customer_name, shipping_email AS customer_email
       FROM orders WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows.map(mapOrder);
  });
}

export async function getAllOrders() {
  return cached("orders:all", async () => {
    await ensureStoreSchema();
    const result = await query(
      `SELECT o.id, o.user_id, o.items, o.total, o.status, o.shipping_name, o.shipping_email,
              o.shipping_address, o.shipping_cost, o.shipping_phone, o.payment_method, o.created_at,
              COALESCE(u.name, o.shipping_name) AS customer_name,
              COALESCE(u.email, o.shipping_email) AS customer_email
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       ORDER BY o.created_at DESC`
    );
    return result.rows.map(mapOrder);
  });
}

export async function updateOrderStatus(orderId: string, status: string) {
  await ensureStoreSchema();
  await query("UPDATE orders SET status = $1 WHERE id = $2", [status, orderId]);
  invalidateStoreCache("orders");
  invalidateStoreCache("admin");
  invalidateStoreCache("customers");
}

export async function getAdminStats() {
  return cached("admin:stats", async () => {
    await ensureStoreSchema();
    const result = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS products,
        (SELECT COUNT(*)::int FROM orders) AS orders,
        (SELECT COUNT(*)::int FROM users) AS users,
        COALESCE((SELECT SUM(total)::numeric FROM orders), 0) AS revenue
    `);
    return result.rows[0] as {
      products: number;
      orders: number;
      users: number;
      revenue: number | string;
    };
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
    await ensureStoreSchema();

    const [statsResult, monthlyResult, categoryResult, orders] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM products) AS products,
          (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS customers,
          COUNT(o.id)::int AS total_orders,
          COUNT(o.id) FILTER (WHERE LOWER(o.status) = ANY($1))::int AS successful_orders,
          COUNT(o.id) FILTER (WHERE LOWER(o.status) = ANY($2))::int AS unsuccessful_orders,
          COUNT(o.id) FILTER (WHERE LOWER(o.status) <> ALL($1) AND LOWER(o.status) <> ALL($2))::int AS pending_orders,
          COUNT(DISTINCT LOWER(NULLIF(o.shipping_email, '')))::int AS customer_reach,
          COALESCE(SUM(o.total), 0)::numeric AS revenue,
          COUNT(o.id) FILTER (WHERE o.created_at >= NOW() - INTERVAL '30 days')::int AS current_orders,
          COUNT(o.id) FILTER (
            WHERE o.created_at < NOW() - INTERVAL '30 days'
              AND o.created_at >= NOW() - INTERVAL '60 days'
          )::int AS previous_orders
        FROM orders o
      `, [successfulOrderStatuses, unsuccessfulOrderStatuses]),
      query(`
        SELECT
          TO_CHAR(month_bucket, 'Mon') AS label,
          COUNT(o.id)::int AS orders,
          COALESCE(SUM(o.total), 0)::numeric AS revenue
        FROM generate_series(
          DATE_TRUNC('month', NOW()) - INTERVAL '5 months',
          DATE_TRUNC('month', NOW()),
          INTERVAL '1 month'
        ) AS month_bucket
        LEFT JOIN orders o ON DATE_TRUNC('month', o.created_at) = month_bucket
        GROUP BY month_bucket
        ORDER BY month_bucket ASC
      `),
      query(`
        SELECT category, COUNT(*)::int AS products
        FROM products
        GROUP BY category
        ORDER BY products DESC, category ASC
        LIMIT 8
      `),
      getAllOrders(),
    ]);

    const stats = statsResult.rows[0] ?? {};
    const currentOrders = Number(stats.current_orders ?? 0);
    const previousOrders = Number(stats.previous_orders ?? 0);
    const orderGrowth =
      previousOrders === 0
        ? currentOrders > 0
          ? 100
          : 0
        : ((currentOrders - previousOrders) / previousOrders) * 100;

    return {
      products: Number(stats.products ?? 0),
      customers: Number(stats.customers ?? 0),
      customerReach: Number(stats.customer_reach ?? 0),
      totalOrders: Number(stats.total_orders ?? 0),
      orderGrowth,
      successfulOrders: Number(stats.successful_orders ?? 0),
      unsuccessfulOrders: Number(stats.unsuccessful_orders ?? 0),
      pendingOrders: Number(stats.pending_orders ?? 0),
      revenue: Number(stats.revenue ?? 0),
      recentOrders: orders.slice(0, 6),
      monthlyOrders: monthlyResult.rows.map((row) => ({
        label: String(row.label),
        orders: Number(row.orders ?? 0),
        revenue: Number(row.revenue ?? 0),
      })),
      categoryReach: categoryResult.rows.map((row) => ({
        category: String(row.category),
        products: Number(row.products ?? 0),
      })),
    };
  });
}

export async function getCustomerProfiles(): Promise<CustomerProfile[]> {
  return cached("customers:profiles", async () => {
    const [users, orders] = await Promise.all([getAdminUsers(), getAllOrders()]);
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
      const profile =
        existing ??
        ({
          id: order.user_id ?? `guest-${order.id}`,
          name: order.shipping_name || order.customer_name || "Guest customer",
          email: order.shipping_email || order.customer_email || "Guest checkout",
          phone: "",
          address: "",
          orderCount: 0,
          totalSpent: 0,
          lastOrderAt: null,
          purchaseHistory: [],
        } satisfies CustomerProfile);

      profile.name = order.shipping_name || profile.name;
      profile.email = order.shipping_email || profile.email;
      profile.phone = order.shipping_phone || profile.phone;
      profile.address = order.shipping_address || profile.address;
      profile.orderCount += 1;
      profile.totalSpent += Number(order.total);
      profile.lastOrderAt =
        !profile.lastOrderAt || new Date(order.created_at) > new Date(profile.lastOrderAt)
          ? order.created_at
          : profile.lastOrderAt;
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
        purchaseHistory: profile.purchaseHistory.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ),
      }))
      .sort((a, b) => {
        const aTime = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
        const bTime = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
        return bTime - aTime;
      });
  });
}

export async function getSiteSettings() {
  return cached("settings:site", async () => {
    await ensureStoreSchema();
    const result = await query("SELECT value FROM site_settings WHERE key = 'site'");
    const saved = (result.rows[0]?.value ?? {}) as Partial<SiteSettings>;

    return {
      store: { ...defaultSettings.store, ...saved.store },
      contact: { ...defaultSettings.contact, ...saved.contact },
      theme: { ...defaultSettings.theme, ...saved.theme },
      home: { ...defaultSettings.home, ...saved.home },
      catalog: { ...defaultSettings.catalog, ...saved.catalog },
      reset: { ...defaultSettings.reset, ...saved.reset },
    } as SiteSettings;
  });
}

export async function updateSiteSettings(settings: SiteSettings) {
  await ensureStoreSchema();
  await query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('site', $1::jsonb, NOW())
     ON CONFLICT (key)
     DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [JSON.stringify(settings)]
  );

  invalidateStoreCache("settings");
}

export async function resetStorefrontDefaults() {
  await ensureStoreSchema();

  await query("DELETE FROM banners");
  await query("DELETE FROM categories");

  for (const category of initialCategories) {
    await query(
      `INSERT INTO categories (name, slug, description, active)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (slug) DO UPDATE
       SET name = EXCLUDED.name, description = EXCLUDED.description, active = TRUE`,
      [category.name, category.slug, category.description]
    );
  }

  for (const banner of initialBanners) {
    await query(
      `INSERT INTO banners (title, description, image_url, link, product_slug, active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        banner.title,
        banner.description,
        banner.image_url,
        banner.link,
        banner.product_slug,
        banner.active,
      ]
    );
  }

  await updateSiteSettings(getDefaultSiteSettings());
  invalidateStoreCache();
}
