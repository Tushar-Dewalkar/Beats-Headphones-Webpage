import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { User, UserRole } from './types';

export const SESSION_COOKIE_NAME = 'beats_session';

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'beats-audio-local-dev-secret-v2'
  );
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export interface SessionPayload {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function signSessionToken(user: User, ttlMs = 7 * 24 * 60 * 60 * 1000): string {
  const payload: SessionPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionPayload | null {
  if (!token) return null;
  const dot = token.indexOf('.');
  if (dot < 1) return null;
  const encoded = token.slice(0, dot);
  const actualSig = token.slice(dot + 1);
  const expectedSig = createHmac('sha256', getSecret()).update(encoded).digest('base64url');

  const aBuf = Buffer.from(actualSig);
  const bBuf = Buffer.from(expectedSig);
  if (aBuf.length !== bBuf.length || !timingSafeEqual(aBuf, bBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!decoded?.id || !decoded?.email || !decoded?.role || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getSessionUser(req?: Request): Promise<SessionPayload | null> {
  const headerToken = req?.headers.get('x-beats-session');
  if (headerToken) {
    return verifySessionToken(headerToken);
  }
  try {
    const { cookies } = await import('next/headers');
    const store = await cookies();
    const raw = store.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(raw);
  } catch {
    return null;
  }
}
