import { NextResponse } from 'next/server';
import { getLedger, recordAudit, saveLedger } from '@/lib/engine/store';
import type { FxCurrency, QuoteRecord } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ledger = getLedger();
  return NextResponse.json({
    success: true,
    data: ledger.quotes,
    meta: { count: ledger.quotes.length },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      organizationId?: string;
      currency?: FxCurrency;
      side?: 'BUY' | 'SELL';
      amount?: number;
      baseRate?: number;
      marginNgn?: number;
      quotedRate?: number;
      expiresInMinutes?: number;
      customerName?: string;
      purposeCode?: string;
      channel?: 'CASH' | 'WIRE_DOM';
    };

    const currency = (body.currency || 'USD') as FxCurrency;
    const amount = Number(body.amount);
    const quotedRate = Number(body.quotedRate ?? body.baseRate);

    if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(quotedRate) || quotedRate <= 0) {
      return NextResponse.json(
        { success: false, message: 'Valid positive amount and quoted rate are required.' },
        { status: 400 }
      );
    }

    const ledger = getLedger();
    const expiresIn = Math.min(1440, Math.max(5, Number(body.expiresInMinutes ?? 15)));
    const now = Date.now();
    const customerName = body.customerName?.trim() || 'Walk-in Client';
    const side = body.side === 'SELL' ? 'SELL' : 'BUY';

    const quote: QuoteRecord = {
      id: `q-ng-${String(now).slice(-5)}`,
      organizationId: body.organizationId || '11111111-1111-4111-8111-111111111101',
      currency,
      pair: `${currency}/NGN`,
      side,
      amount: Math.round(amount),
      baseRate: Number(body.baseRate ?? quotedRate),
      marginNgn: Number(body.marginNgn ?? 0),
      quotedRate: Math.round(quotedRate * 100) / 100,
      totalNgn: Math.round(amount * quotedRate),
      customerName,
      purposeCode: body.purposeCode || 'P01_SCHOOL_FEES',
      channel: body.channel === 'WIRE_DOM' ? 'WIRE_DOM' : 'CASH',
      status: 'LIVE',
      expiresAt: new Date(now + expiresIn * 60_000).toISOString(),
      createdAt: new Date(now).toISOString(),
    };

    ledger.quotes.unshift(quote);

    // Update client's last quoted rate memory if client exists
    const existingClient = ledger.clients.find(
      (c) => c.name.toLowerCase() === customerName.toLowerCase()
    );
    if (existingClient) {
      existingClient.lastQuotedRate = quote.quotedRate;
      existingClient.lastActiveAt = quote.createdAt;
    }

    saveLedger();

    recordAudit({
      actor: 'Broker Desk',
      action: 'QUOTE_ISSUED',
      entityType: 'QUOTE',
      entityId: quote.id,
      summary: `Quoted ${customerName}: ${side} ${quote.amount.toLocaleString()} ${currency} @ ₦${quote.quotedRate}`,
    });

    return NextResponse.json({ success: true, data: quote }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
