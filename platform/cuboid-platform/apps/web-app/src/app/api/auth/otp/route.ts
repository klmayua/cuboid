import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { normalizeNigerianPhone } from '@/lib/nigerian-fx';

const OTP_SECRET = process.env.JWT_SECRET || 'cuboid-dev-otp-secret';

const SendOtpSchema = z.object({
  action: z.literal('send'),
  phone: z.string().min(10),
});

const VerifyOtpSchema = z.object({
  action: z.literal('verify'),
  phone: z.string().min(10),
  otp: z.string().length(6),
  challengeToken: z.string().min(10),
  role: z.enum(['BROKER', 'BDC_OPERATOR', 'USER']).optional(),
  state: z.string().optional(),
  firstName: z.string().optional(),
});

function signChallenge(phone: string, otp: string, exp: number): string {
  const payload = Buffer.from(JSON.stringify({ phone, otpHash: hashOtp(otp), exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(`${otp}:${OTP_SECRET}`).digest('hex');
}

function verifyChallenge(token: string, phone: string, otp: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', OTP_SECRET).update(payload).digest('base64url');
  if (sig !== expectedSig) return false;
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
    const body = await req.json();

    if (body.action === 'send') {
      const parsed = SendOtpSchema.parse(body);
      const phone = normalizeNigerianPhone(parsed.phone);
      const otp = process.env.TERMII_API_KEY
        ? String(Math.floor(100000 + Math.random() * 900000))
        : '202604';

      const challengeToken = signChallenge(phone, otp, Date.now() + 5 * 60 * 1000);

      // Optional Termii SMS hook if configured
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

    if (body.action === 'verify') {
      const parsed = VerifyOtpSchema.parse(body);
      const phone = normalizeNigerianPhone(parsed.phone);

      if (!verifyChallenge(parsed.challengeToken, phone, parsed.otp)) {
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_OTP', message: 'Invalid or expired OTP code' } },
          { status: 400 }
        );
      }

      const role = parsed.role || 'BROKER';
      const state = parsed.state || 'Lagos';
      const isBdc = role === 'BDC_OPERATOR';

      const user = {
        id: `usr_${crypto.createHash('sha256').update(phone).digest('hex').slice(0, 12)}`,
        orgId: isBdc ? '11111111-1111-4111-8111-111111111102' : '11111111-1111-4111-8111-111111111101',
        email: `${phone.replace('+', '')}@phone.cuboid.ng`,
        phone,
        firstName: parsed.firstName || (isBdc ? 'Desk' : 'Field'),
        lastName: isBdc ? 'Operator' : 'Broker',
        role,
        kycStatus: 'pending' as const,
        onboardingComplete: true,
        complianceRung: isBdc ? 5 : 3,
        state,
        partnerBdcId: isBdc ? undefined : '11111111-1111-4111-8111-111111111102',
        partnerBdcName: isBdc ? undefined : 'Abbufx BDC Ltd (CBN Tier 2)',
        bdcLicenseNumber: isBdc ? 'CBN/BDC/T2/LG/0042' : undefined,
        bdcTier: isBdc ? ('TIER_2' as const) : undefined,
        dailyLimitUsd: isBdc ? 1000000 : 20000,
      };

      const tokens = {
        accessToken: `otp-access-${Date.now()}`,
        refreshToken: `otp-refresh-${Date.now()}`,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };

      const response = NextResponse.json({
        success: true,
        data: { user, tokens },
      });
      response.cookies.set('cuboid-access-token', tokens.accessToken, {
        path: '/',
        maxAge: 86400,
        sameSite: 'lax',
      });
      return response;
    }

    return NextResponse.json({ success: false, error: { code: 'UNKNOWN_ACTION', message: 'Unsupported action' } }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: { code: 'OTP_ERROR', message: (err as Error).message } },
      { status: 400 }
    );
  }
}
