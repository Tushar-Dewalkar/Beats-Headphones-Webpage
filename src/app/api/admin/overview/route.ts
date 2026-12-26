import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getAdminStats, listAllOrders, listProducts, listSubscribers } from '@/lib/db';

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const [stats, products, orders, subscribers] = await Promise.all([
    getAdminStats(),
    listProducts(),
    listAllOrders(),
    listSubscribers(),
  ]);

  return NextResponse.json({ stats, products, orders, subscribers }, { status: 200 });
}
