import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { createProduct, listProducts } from '@/lib/db';
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/lib/types';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const category = url.searchParams.get('category')?.trim();
    const q = url.searchParams.get('q')?.trim().toLowerCase();

    let products = await listProducts();
    if (category && category !== 'All') {
      products = products.filter((item) => item.category.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      products = products.filter((item) =>
        [item.name, item.tagline, item.category, item.description]
          .join(' ')
          .toLowerCase()
          .includes(q)
      );
    }
    return NextResponse.json({ products }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load products.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const tagline = typeof body?.tagline === 'string' ? body.tagline.trim() : '';
    const category = body?.category as ProductCategory;
    const price = Number(body?.price);
    const originalPrice = Number(body?.originalPrice ?? body?.price);
    const stock = Number(body?.stock ?? 0);
    const description = typeof body?.description === 'string' ? body.description.trim() : '';
    const imageUrl = typeof body?.imageUrl === 'string' && body.imageUrl.trim()
      ? body.imageUrl.trim()
      : '/images/product1.svg';
    const badge = typeof body?.badge === 'string' && body.badge.trim() ? body.badge.trim() : undefined;
    const featured = Boolean(body?.featured);
    const colors = Array.isArray(body?.colors)
      ? body.colors.map((c: unknown) => String(c).trim()).filter(Boolean)
      : ['Matte Black'];
    const specs = Array.isArray(body?.specs)
      ? body.specs.map((s: unknown) => String(s).trim()).filter(Boolean)
      : ['Signature Bass', 'Bluetooth 5.3'];

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
    }
    if (!PRODUCT_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: 'Valid product category is required.' }, { status: 400 });
    }
    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json({ error: 'Price must be greater than 0.' }, { status: 400 });
    }
    if (!Number.isFinite(stock) || stock < 0) {
      return NextResponse.json({ error: 'Stock must be 0 or greater.' }, { status: 400 });
    }

    const product = await createProduct({
      name,
      tagline: tagline || 'Signature Wireless Audio',
      category,
      price: Math.round(price),
      originalPrice: Number.isFinite(originalPrice) && originalPrice >= price ? Math.round(originalPrice) : Math.round(price),
      badge,
      stock: Math.round(stock),
      colors: colors.length ? colors : ['Matte Black'],
      specs: specs.length ? specs : ['Signature Sound', 'Bluetooth 5.3'],
      description: description || `${name} engineered for deep punchy bass and all-day comfort.`,
      imageUrl,
      featured,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to create product.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
