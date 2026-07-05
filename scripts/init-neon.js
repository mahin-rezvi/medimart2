const { Client } = require('pg');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

async function main() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    await client.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        items JSONB NOT NULL,
        total NUMERIC(10,2) NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        shipping_name TEXT NOT NULL,
        shipping_email TEXT NOT NULL,
        shipping_address TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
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

    await client.query(`
      INSERT INTO products (slug, name, category, description, price, image, featured, stock, in_stock)
      VALUES
        ('wireless-headphones', 'Wireless Headphones', 'Audio', 'Immersive sound with 40 hours of battery life.', 129.99, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', TRUE, 8, TRUE),
        ('smart-watch', 'Smart Watch', 'Wearables', 'Track health, sleep, and workouts in style.', 199.99, 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80', TRUE, 12, TRUE),
        ('laptop-stand', 'Ergo Laptop Stand', 'Desk Setup', 'Adjustable aluminum stand for better posture.', 89.5, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80', FALSE, 15, TRUE),
        ('travel-bag', 'Travel Carry-On', 'Lifestyle', 'Lightweight carry-on with smart compartments.', 159.0, 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80', FALSE, 6, TRUE)
      ON CONFLICT (slug) DO NOTHING;
    `);

    await client.query(`
      INSERT INTO banners (title, description, image_url, link, product_slug, active)
      VALUES
        ('Flash Sale Weekend', 'Save on premium gadgets and lifestyle essentials.', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80', '/products', 'wireless-headphones', TRUE),
        ('New Smart Gear', 'Discover our latest wearable tech and smart accessories.', 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80', '/products/smart-watch', 'smart-watch', TRUE)
      ON CONFLICT DO NOTHING;
    `);

    console.log('Neon schema initialized successfully.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Neon initialization failed:', error.message);
  process.exit(1);
});
