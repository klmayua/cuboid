import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import { recordAudit } from '@/lib/engine/store';
import type { UserRole } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = cookies();
  const roleCookie = store.get('cuboid-demo-role')?.value as UserRole | undefined;
  const hasSession = store.get('cuboid-demo-session')?.value === 'true';

  if (!hasSession) {
    return NextResponse.json({ success: true, data: { authenticated: false, user: null } });
  }

  const persona = DEMO_PERSONAS.find((p) => p.role === roleCookie) ?? DEMO_PERSONAS[0];
  return NextResponse.json({
    success: true,
    data: { authenticated: true, user: persona },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      personaId?: string;
      role?: UserRole;
      email?: string;
      password?: string;
    };

    let persona = DEMO_PERSONAS.find(
      (p) =>
        (body.personaId && p.id === body.personaId) ||
        (body.role && p.role === body.role) ||
        (body.email && p.email.toLowerCase() === body.email.toLowerCase())
    );

    if (body.email && body.password && !persona) {
      return NextResponse.json(
        { success: false, message: 'Invalid demo credentials. Pick a pilot role card or use +234 OTP.' },
        { status: 401 }
      );
    }

    if (!persona) persona = DEMO_PERSONAS[0];

    recordAudit({
      actor: persona.name,
      action: 'SESSION_SWITCH',
      entityType: 'AUTH',
      entityId: persona.id,
      summary: `Activated ${persona.title} (Rung ${persona.complianceRung} · ${persona.state})`,
    });

    const res = NextResponse.json({
      success: true,
      data: { user: persona, redirectTo: persona.redirectTo },
    });
    res.cookies.set('cuboid-demo-session', 'true', { path: '/', maxAge: 86400, sameSite: 'lax' });
    res.cookies.set('cuboid-demo-role', persona.role, { path: '/', maxAge: 86400, sameSite: 'lax' });
    return res;
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set('cuboid-demo-session', '', { path: '/', maxAge: 0 });
  res.cookies.set('cuboid-demo-role', '', { path: '/', maxAge: 0 });
  return res;
}
