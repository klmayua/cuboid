export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  LICENSED_BDC_OFFERS,
  parseFxChatIntent,
  matchLicensedBdcs,
  getComplianceRungLimits,
} from '@/lib/nigerian-fx';
import { getDealStore, createDealRecord } from '@/lib/deal-store';

const TradeRequestSchema = z.object({
  organizationId: z.string().min(1),
  actorId: z.string().min(1),
  bdcOrgId: z.string().min(1),
  side: z.enum(['BUY', 'SELL']),
  currency: z.enum(['USD', 'GBP', 'EUR']),
  amount: z.number().positive(),
  rate: z.number().positive(),
  purposeCode: z.string().min(2),
  channel: z.enum(['CASH', 'WIRE_DOM']).default('CASH'),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  complianceRung: z.number().int().min(1).max(5).default(3),
  state: z.string().default('Lagos'),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') || '';
  const state = searchParams.get('state') || 'Lagos';

  if (query) {
    const parsed = parseFxChatIntent(query, state);
    const matches = matchLicensedBdcs(parsed);
    return NextResponse.json({
      success: true,
      data: { parsed, matches, deals: getDealStore() },
    });
  }

  return NextResponse.json({
    success: true,
    data: {
      bdcs: LICENSED_BDC_OFFERS,
      deals: getDealStore(),
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = TradeRequestSchema.parse(body);

    // 1. Hard Licensed Counterparty Rule: counterparty must be a CBN-licensed BDC
    const bdc = LICENSED_BDC_OFFERS.find((b) => b.orgId === parsed.bdcOrgId || b.id === parsed.bdcOrgId);
    if (!bdc) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'LICENSED_BDC_REQUIRED',
          message: 'Every FX trade on Cuboid must involve a verified CBN-licensed BDC counterparty.',
        },
        { status: 403 }
      );
    }

    // 2. Tier 2 Single-State Boundary Rule
    if (bdc.tier === 'TIER_2' && bdc.licensedState.toLowerCase() !== parsed.state.toLowerCase()) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'TIER_2_STATE_BOUNDARY',
          message: `${bdc.name} is a CBN Tier 2 BDC licensed only in ${bdc.licensedState}. Choose a Tier 1 nationwide BDC or a ${parsed.state} desk.`,
        },
        { status: 403 }
      );
    }

    // 3. Compliance Ladder Limit Check
    const limits = getComplianceRungLimits(parsed.complianceRung);
    if (!limits.canExecute) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'RUNG_UPGRADE_REQUIRED',
          message: `You are at ${limits.label}. Verify your NIN/BVN (Rung 3) or partner with a licensed BDC (Rung 4) to execute trades.`,
        },
        { status: 403 }
      );
    }
    if (parsed.amount > limits.maxTradeUsd) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'TRADE_LIMIT_EXCEEDED',
          message: `Max per-trade limit for ${limits.label} is $${limits.maxTradeUsd.toLocaleString()}. Partner with a licensed BDC to unlock $50,000+ limits.`,
        },
        { status: 403 }
      );
    }

    const deal = createDealRecord({
      brokerOrgId: parsed.organizationId,
      brokerActorId: parsed.actorId,
      bdcOrgId: bdc.orgId,
      bdcName: bdc.name,
      bdcLicenseNo: bdc.cbnLicenseNo,
      bdcTier: bdc.tier,
      side: parsed.side,
      currency: parsed.currency,
      amount: parsed.amount,
      rate: parsed.rate,
      purposeCode: parsed.purposeCode,
      channel: parsed.channel,
      customerName: parsed.customerName || 'Walk-in Client',
      customerPhone: parsed.customerPhone,
      state: parsed.state,
    });

    return NextResponse.json({ success: true, data: deal });
  } catch (err) {
    return NextResponse.json(
      { success: false, errorCode: 'TRADE_REQUEST_ERROR', message: (err as Error).message },
      { status: 400 }
    );
  }
}
