import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createProduct, deleteProduct, getProductById, getProducts, updateProduct } from "@/lib/store";

export async function GET(request: Request) {
  await requireAdmin();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const product = await getProductById(id);
    return NextResponse.json(product);
  }

  const products = await getProducts();
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  await requireAdmin();

  try {
    const body = await request.json();
    const product = await createProduct({
      slug: body.slug,
      name: body.name,
      category: body.category,
      description: body.description ?? "",
      price: Number(body.price ?? 0),
      image: body.images?.[0] ?? body.image ?? "",
      images: Array.isArray(body.images) ? body.images : [],
      featured: Boolean(body.featured || body.isFeatured),
      isActive: Boolean(body.isActive),
      isFeatured: Boolean(body.isFeatured || body.featured),
      isFlashSale: Boolean(body.isFlashSale),
      stock: Number(body.stock ?? 0),
      in_stock: body.in_stock ?? body.isActive !== false,
      sku: body.sku ?? null,
      details: body.details ?? body.specs ?? {},
      commentsEnabled: body.commentsEnabled ?? true,
      reviewsEnabled: body.reviewsEnabled ?? true,
      shortDesc: body.shortDesc ?? body.description ?? "",
      brand: body.brand ?? "",
      tags: Array.isArray(body.tags) ? body.tags : [],
      specs: body.specs ?? {},
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create product" }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  await requireAdmin();

  try {
    const body = await request.json();
    const product = await updateProduct({
      id: body.id,
      slug: body.slug,
      name: body.name,
      category: body.category,
      description: body.description ?? "",
      price: Number(body.price ?? 0),
      image: body.images?.[0] ?? body.image ?? "",
      images: Array.isArray(body.images) ? body.images : [],
      featured: Boolean(body.featured || body.isFeatured),
      isActive: body.isActive,
      isFeatured: Boolean(body.isFeatured || body.featured),
      isFlashSale: Boolean(body.isFlashSale),
      stock: Number(body.stock ?? 0),
      in_stock: body.in_stock ?? body.isActive !== false,
      sku: body.sku ?? null,
      details: body.details ?? body.specs ?? {},
      commentsEnabled: body.commentsEnabled ?? true,
      reviewsEnabled: body.reviewsEnabled ?? true,
      shortDesc: body.shortDesc ?? body.description ?? "",
      brand: body.brand ?? "",
      tags: Array.isArray(body.tags) ? body.tags : [],
      specs: body.specs ?? {},
    });

    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update product" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  await requireAdmin();

  try {
    const body = await request.json().catch(() => ({}));
    if (!body.id) {
      return NextResponse.json({ error: "Product id is required" }, { status: 400 });
    }

    await deleteProduct(body.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to delete product" }, { status: 400 });
  }
}
