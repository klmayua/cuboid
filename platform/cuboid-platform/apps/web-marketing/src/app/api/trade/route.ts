import { NextResponse } from 'next/server';
import {
  LICENSED_BDC_OFFERS,
  getComplianceRungLimits,
  matchLicensedBdcs,
  parseFxChatIntent,
} from '@/lib/engine/nigerian-fx';
import { createDealInLedger, getLedger } from '@/lib/engine/store';
import type { FxCurrency } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') || '';
  const state = searchParams.get('state') || 'Lagos';
  const ledger = getLedger();

  // Merge live published rates into BDC catalog
  const liveBdcs = LICENSED_BDC_OFFERS.map((bdc) => {
    const updatedRates = { ...bdc.rates };
    for (const r of ledger.rates) {
      if (bdc.orgId === '11111111-1111-4111-8111-111111111102') {
        updatedRates[r.currency] = {
          ...updatedRates[r.currency],
          buy: r.buy,
          sell: r.sell,
        };
      }
    }
    return { ...bdc, rates: updatedRates };
  });

  if (query) {
    const parsed = parseFxChatIntent(query, state);
    const matches = matchLicensedBdcs(parsed);
    return NextResponse.json({
      success: true,
      data: { parsed, matches, bdcs: liveBdcs, deals: ledger.deals },
    });
  }

  return NextResponse.json({
    success: true,
    data: { bdcs: liveBdcs, deals: ledger.deals, rates: ledger.rates },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      brokerOrgId?: string;
      brokerName?: string;
      bdcOrgId?: string;
      side?: 'BUY' | 'SELL';
      currency?: FxCurrency;
      amount?: number;
      rate?: number;
      purposeCode?: string;
      channel?: 'CASH' | 'WIRE_DOM';
      customerName?: string;
      customerPhone?: string;
      complianceRung?: number;
      state?: string;
    };

    const amount = Number(body.amount);
    const rate = Number(body.rate);
    const currency = body.currency || 'USD';
    const side = body.side || 'BUY';
    const state = body.state || 'Lagos';
    const complianceRung = Number(body.complianceRung ?? 4);

    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(rate) || rate <= 0) {
      return NextResponse.json({ success: false, message: 'Valid positive amount and rate required.' }, { status: 400 });
    }

    // 1. Hard CBN Licensed BDC Counterparty Rule
    const bdc = LICENSED_BDC_OFFERS.find(
      (b) => b.orgId === body.bdcOrgId || b.id === body.bdcOrgId
    );
    if (!bdc) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'LICENSED_BDC_REQUIRED',
          message: 'Every FX trade on Cuboid must settle through a verified CBN-licensed BDC counterparty.',
        },
        { status: 403 }
      );
    }

    // 2. CBN Tier 2 Single-State Geographic Boundary Rule
    if (bdc.tier === 'TIER_2' && bdc.licensedState.toLowerCase() !== state.toLowerCase()) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'TIER_2_STATE_BOUNDARY',
          message: `${bdc.name} is a CBN Tier 2 BDC licensed only in ${bdc.licensedState}. Select a Tier 1 nationwide BDC or a ${state} desk.`,
        },
        { status: 403 }
      );
    }

    // 3. 5-Rung Progressive Compliance Ladder Limit Enforcement
    const limits = getComplianceRungLimits(complianceRung);
    if (!limits.canExecute) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'RUNG_UPGRADE_REQUIRED',
          message: `Current tier (${limits.label}) is quote-only. Verify NIN/BVN (Rung 3) or activate a BDC Umbrella (Rung 4).`,
        },
        { status: 403 }
      );
    }
    if (amount > limits.maxTradeUsd) {
      return NextResponse.json(
        {
          success: false,
          errorCode: 'TRADE_LIMIT_EXCEEDED',
          message: `Max trade limit for ${limits.label} is $${limits.maxTradeUsd.toLocaleString()}. Switch to Rung 4/5 to execute larger tickets.`,
        },
        { status: 403 }
      );
    }

    const deal = createDealInLedger({
      brokerOrgId: body.brokerOrgId || '11111111-1111-4111-8111-111111111101',
      brokerName: body.brokerName || 'Tunde Bakare (Rung 4)',
      bdcOrgId: bdc.orgId,
      bdcName: bdc.name,
      bdcLicenseNo: bdc.cbnLicenseNo,
      bdcTier: bdc.tier,
      side,
      currency,
      amount,
      rate,
      purposeCode: body.purposeCode || 'P01_SCHOOL_FEES',
      channel: body.channel || 'CASH',
      customerName: body.customerName?.trim() || 'Walk-in Client',
      customerPhone: body.customerPhone,
      state,
    });

    return NextResponse.json({ success: true, data: deal }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
