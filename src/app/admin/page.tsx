import { getSessionUser } from '@/lib/auth';
import {
  getAdminStats,
  listAllOrders,
  listProducts,
  listSubscribers,
} from '@/lib/db';
import { AdminDashboard } from '@/components/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getSessionUser();

  const initialUser = session
    ? {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.role,
        createdAt: 0,
      }
    : null;

  const initialData =
    session?.role === 'admin'
      ? await (async () => {
          const [stats, products, orders, subscribers] = await Promise.all([
            getAdminStats(),
            listProducts(),
            listAllOrders(),
            listSubscribers(),
          ]);
          return { stats, products, orders, subscribers };
        })()
      : null;

  return <AdminDashboard initialUser={initialUser} initialData={initialData} />;
}
