import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { deleteProduct, updateProduct } from '@/lib/db';
import { PRODUCT_CATEGORIES, type ProductCategory } from '@/lib/types';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const patch: Record<string, unknown> = {};

    if (typeof body?.name === 'string' && body.name.trim()) patch.name = body.name.trim();
    if (typeof body?.tagline === 'string') patch.tagline = body.tagline.trim();
    if (typeof body?.category === 'string') {
      if (!PRODUCT_CATEGORIES.includes(body.category as ProductCategory)) {
        return NextResponse.json({ error: 'Invalid category.' }, { status: 400 });
      }
      patch.category = body.category;
    }
    if (body?.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p <= 0) {
        return NextResponse.json({ error: 'Price must be positive.' }, { status: 400 });
      }
      patch.price = Math.round(p);
    }
    if (body?.originalPrice !== undefined) {
      const op = Number(body.originalPrice);
      if (!Number.isFinite(op) || op <= 0) {
        return NextResponse.json({ error: 'Original price must be positive.' }, { status: 400 });
      }
      patch.originalPrice = Math.round(op);
    }
    if (body?.stock !== undefined) {
      const st = Number(body.stock);
      if (!Number.isFinite(st) || st < 0) {
        return NextResponse.json({ error: 'Stock cannot be negative.' }, { status: 400 });
      }
      patch.stock = Math.round(st);
    }
    if (body?.badge !== undefined) {
      patch.badge = typeof body.badge === 'string' && body.badge.trim() ? body.badge.trim() : undefined;
    }
    if (body?.featured !== undefined) patch.featured = Boolean(body.featured);
    if (typeof body?.description === 'string') patch.description = body.description.trim();
    if (typeof body?.imageUrl === 'string' && body.imageUrl.trim()) patch.imageUrl = body.imageUrl.trim();
    if (Array.isArray(body?.colors)) {
      patch.colors = body.colors.map((c: unknown) => String(c).trim()).filter(Boolean);
    }
    if (Array.isArray(body?.specs)) {
      patch.specs = body.specs.map((s: unknown) => String(s).trim()).filter(Boolean);
    }

    const updated = await updateProduct(id, patch);
    if (!updated) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }
    return NextResponse.json({ product: updated }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update product.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const { id } = await params;
  const deleted = await deleteProduct(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true }, { status: 200 });
}
