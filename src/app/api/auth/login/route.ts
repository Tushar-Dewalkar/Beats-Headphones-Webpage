import { NextResponse } from 'next/server';
import { findUserByEmail } from '@/lib/db';
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const stored = await findUserByEmail(email);
    if (!stored || !verifyPassword(password, stored.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const user = {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: stored.role,
      createdAt: stored.createdAt,
    };
    const token = signSessionToken(user);

    const res = NextResponse.json({ user }, { status: 200 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign-in failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
