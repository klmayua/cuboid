import { NextResponse } from 'next/server';
import { getLedger, recordAudit, saveLedger } from '@/lib/engine/store';
import type { FxCurrency } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ledger = getLedger();
  return NextResponse.json({
    success: true,
    data: {
      rates: ledger.rates,
      benchmark: {
        nfemUsd: 1392,
        retailMidUsd: Math.round((ledger.rates[0].buy + ledger.rates[0].sell) / 2),
        updatedAt: ledger.rates[0]?.updatedAt ?? new Date().toISOString(),
      },
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      currency?: FxCurrency;
      buy?: number;
      sell?: number;
      wireSell?: number;
      publishedBy?: string;
    };

    const currency = body.currency;
    const buy = Number(body.buy);
    const sell = Number(body.sell);

    if (!currency || !['USD', 'GBP', 'EUR'].includes(currency)) {
      return NextResponse.json({ success: false, message: 'Valid currency (USD, GBP, EUR) required.' }, { status: 400 });
    }
    if (!Number.isFinite(buy) || !Number.isFinite(sell) || buy <= 0 || sell <= buy) {
      return NextResponse.json(
        { success: false, message: 'Sell rate must be strictly greater than buy rate.' },
        { status: 400 }
      );
    }

    const spreadPct = ((sell - buy) / buy) * 100;
    const ledger = getLedger();
    const rateObj = ledger.rates.find((r) => r.currency === currency);
    if (!rateObj) {
      return NextResponse.json({ success: false, message: 'Currency desk not found' }, { status: 404 });
    }

    rateObj.buy = Math.round(buy * 100) / 100;
    rateObj.sell = Math.round(sell * 100) / 100;
    rateObj.wireSell = Number.isFinite(Number(body.wireSell))
      ? Math.round(Number(body.wireSell) * 100) / 100
      : rateObj.sell + 2;
    rateObj.spreadNgn = Math.round((rateObj.sell - rateObj.buy) * 100) / 100;
    rateObj.updatedAt = new Date().toISOString();
    rateObj.publishedBy = body.publishedBy || 'Abbufx BDC Ltd';
    saveLedger();

    recordAudit({
      actor: rateObj.publishedBy,
      action: 'RATE_PUBLISHED',
      entityType: 'RATE',
      entityId: rateObj.pair,
      summary: `Published ${rateObj.pair} Buy ₦${rateObj.buy} / Sell ₦${rateObj.sell} (${spreadPct.toFixed(2)}% spread)`,
    });

    return NextResponse.json({
      success: true,
      data: rateObj,
      warning:
        spreadPct > 1.5
          ? `CBN Advisory: Published spread (${spreadPct.toFixed(2)}%) exceeds the 1.5% BDC reference spread guideline.`
          : undefined,
    });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
