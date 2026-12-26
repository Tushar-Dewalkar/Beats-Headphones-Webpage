import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { addSubscriber, listSubscribers } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const subscriber = await addSubscriber(email);
    return NextResponse.json({ subscriber }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to subscribe.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (session.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  const subscribers = await listSubscribers();
  return NextResponse.json({ subscribers }, { status: 200 });
}
