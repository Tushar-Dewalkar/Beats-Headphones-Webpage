import { NextResponse } from 'next/server';
import { evaluatePromo } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = typeof body?.code === 'string' ? body.code : '';
    const subtotal = Number(body?.subtotal ?? 0);
    if (!Number.isFinite(subtotal) || subtotal < 0) {
      return NextResponse.json({ error: 'Valid subtotal is required.' }, { status: 400 });
    }
    const result = evaluatePromo(code, Math.round(subtotal));
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Promo evaluation failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
