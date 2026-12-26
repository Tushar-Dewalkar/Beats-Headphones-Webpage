import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { createOrder, listAllOrders, listOrdersForUser } from '@/lib/db';
import type { CartItemInput, PaymentMethod, ShippingAddress } from '@/lib/types';

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Please sign in to view orders.' }, { status: 401 });
  }

  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');
  if (scope === 'admin') {
    if (session.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }
    const orders = await listAllOrders();
    return NextResponse.json({ orders }, { status: 200 });
  }

  const orders = await listOrdersForUser(session.id);
  return NextResponse.json({ orders }, { status: 200 });
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Please sign in to complete your order.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    const items: CartItemInput[] = rawItems.map((it: Record<string, unknown>) => ({
      productId: typeof it?.productId === 'string' ? it.productId.trim() : '',
      color: typeof it?.color === 'string' && it.color.trim() ? it.color.trim() : 'Obsidian Black',
      quantity: Number(it?.quantity ?? 0),
    }));

    if (!items.length || items.some((i) => !i.productId || !Number.isFinite(i.quantity) || i.quantity < 1)) {
      return NextResponse.json({ error: 'Your cart has invalid or empty items.' }, { status: 400 });
    }

    const paymentMethod: PaymentMethod = ['UPI', 'Card', 'COD'].includes(body?.paymentMethod)
      ? body.paymentMethod
      : 'UPI';

    const addr = body?.address ?? {};
    const address: ShippingAddress = {
      fullName: typeof addr.fullName === 'string' ? addr.fullName.trim() : '',
      phone: typeof addr.phone === 'string' ? addr.phone.trim() : '',
      line1: typeof addr.line1 === 'string' ? addr.line1.trim() : '',
      city: typeof addr.city === 'string' ? addr.city.trim() : '',
      state: typeof addr.state === 'string' ? addr.state.trim() : '',
      pincode: typeof addr.pincode === 'string' ? addr.pincode.trim() : '',
    };

    if (!address.fullName || !address.phone || !address.line1 || !address.city || !address.state || !address.pincode) {
      return NextResponse.json({ error: 'Please fill out all shipping address fields.' }, { status: 400 });
    }

    const order = await createOrder({
      user: { id: session.id, name: session.name, email: session.email },
      items,
      promoCode: typeof body?.promoCode === 'string' ? body.promoCode : undefined,
      paymentMethod,
      address,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to place order.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
