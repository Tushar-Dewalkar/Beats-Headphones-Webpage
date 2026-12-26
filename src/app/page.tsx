import { getSessionUser } from '@/lib/auth';
import { listProducts } from '@/lib/db';
import { StorefrontApp } from '@/components/StorefrontApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [products, session] = await Promise.all([listProducts(), getSessionUser()]);

  const initialUser = session
    ? {
        id: session.id,
        name: session.name,
        email: session.email,
        role: session.role,
        createdAt: 0,
      }
    : null;

  return <StorefrontApp initialProducts={products} initialUser={initialUser} />;
}
