import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { updateOrderStatus } from '@/lib/db';
import { ORDER_STATUSES, type OrderStatus } from '@/lib/types';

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
    const status = body?.status as OrderStatus;
    if (!ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 });
    }

    const updated = await updateOrderStatus(id, status);
    if (!updated) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }
    return NextResponse.json({ order: updated }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update order.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
