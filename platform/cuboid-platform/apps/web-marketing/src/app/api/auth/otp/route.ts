import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { DEMO_PERSONAS, normalizeNigerianPhone } from '@/lib/engine/nigerian-fx';
import { recordAudit } from '@/lib/engine/store';
import type { UserRole } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

const OTP_SECRET = process.env.JWT_SECRET || 'cuboid-ng-2026-otp-secret';

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(`${otp}:${OTP_SECRET}`).digest('hex');
}

function signChallenge(phone: string, otp: string, exp: number): string {
  const payload = Buffer.from(JSON.stringify({ phone, otpHash: hashOtp(otp), exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyChallenge(token: string, phone: string, otp: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      phone: string;
      otpHash: string;
      exp: number;
    };
    if (Date.now() > decoded.exp) return false;
    if (decoded.phone !== phone) return false;
    return decoded.otpHash === hashOtp(otp);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || '');
    const rawPhone = String(body.phone || '');
    const phone = normalizeNigerianPhone(rawPhone);

    if (phone.length < 11) {
      return NextResponse.json(
        { success: false, message: 'Enter a valid Nigerian phone number (e.g. 0803 555 0101).' },
        { status: 400 }
      );
    }

    if (action === 'send') {
      const otp = process.env.TERMII_API_KEY
        ? String(Math.floor(100000 + Math.random() * 900000))
        : '202604';
      const challengeToken = signChallenge(phone, otp, Date.now() + 5 * 60_000);

      if (process.env.TERMII_API_KEY) {
        await fetch('https://api.ng.termii.com/api/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: phone.replace('+', ''),
            from: process.env.TERMII_SENDER_ID || 'Cuboid',
            sms: `Your Cuboid FX verification code is ${otp}. Valid for 5 minutes.`,
            type: 'plain',
            channel: 'generic',
            api_key: process.env.TERMII_API_KEY,
          }),
        }).catch(() => undefined);
      }

      return NextResponse.json({
        success: true,
        data: {
          phone,
          challengeToken,
          expiresInSeconds: 300,
          devOtpPreview: process.env.TERMII_API_KEY ? undefined : otp,
        },
      });
    }

    if (action === 'verify') {
      const otp = String(body.otp || '').trim();
      const challengeToken = String(body.challengeToken || '');
      const requestedRole = (body.role as UserRole | undefined) || 'BROKER';
      const state = String(body.state || 'Lagos');

      if (!verifyChallenge(challengeToken, phone, otp)) {
        return NextResponse.json(
          { success: false, message: 'Invalid or expired 6-digit OTP code.' },
          { status: 400 }
        );
      }

      const template = DEMO_PERSONAS.find((p) => p.role === requestedRole) ?? DEMO_PERSONAS[0];
      const user = {
        ...template,
        phone,
        state,
        name: String(body.name || template.name),
      };

      recordAudit({
        actor: user.name,
        action: 'OTP_VERIFIED',
        entityType: 'AUTH',
        entityId: user.id,
        summary: `Verified +234 OTP login (${phone}) as ${user.title} (${state})`,
      });

      const res = NextResponse.json({ success: true, data: { user } });
      res.cookies.set('cuboid-demo-session', 'true', { path: '/', maxAge: 86400, sameSite: 'lax' });
      res.cookies.set('cuboid-demo-role', user.role, { path: '/', maxAge: 86400, sameSite: 'lax' });
      return res;
    }

    return NextResponse.json({ success: false, message: 'Unsupported OTP action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
