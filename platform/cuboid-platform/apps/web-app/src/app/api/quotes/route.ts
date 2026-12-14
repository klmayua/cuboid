export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { listLiveQuotes, createQuote } from '@cuboid/api-sdk';
import { ValidationError, idempotencyRepository, shouldUseMockData } from '@cuboid/domain-core';
import { z } from 'zod';
import crypto from 'crypto';

const CREATE_QUOTE_SCHEMA = z.object({
  organizationId: z.string().uuid(),
  pairId: z.string().uuid(),
  side: z.enum(['BUY', 'SELL']),
  amount: z.number().positive(),
  quotedRate: z.number().positive().optional(),
  rate: z.number().positive().optional(),
  expiresInMinutes: z.number().int().min(1).max(1440).optional(),
  createdBy: z.string().uuid().optional(),
  customerName: z.string().optional(),
  purposeCode: z.string().optional(),
  noteQuality: z.string().optional(),
}).refine((data) => (data.quotedRate ?? data.rate) !== undefined, {
  message: 'Either quotedRate or rate is required',
});

const MOCK_QUOTES: any[] = [
  {
    id: 'q-ng-2847',
    organizationId: '11111111-1111-4111-8111-111111111101',
    pairId: 'aaaa1111-1111-4111-8111-111111111101',
    pair: 'USD/NGN',
    side: 'BUY',
    amount: 5000,
    quotedRate: 1525,
    customerName: 'Adebayo Logistics',
    purposeCode: 'P01_SCHOOL_FEES',
    status: 'LIVE',
    expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 'q-ng-2846',
    organizationId: '11111111-1111-4111-8111-111111111101',
    pairId: 'aaaa1111-1111-4111-8111-111111111102',
    pair: 'GBP/NGN',
    side: 'BUY',
    amount: 3200,
    quotedRate: 1940,
    customerName: 'Dr. Chioma Okafor',
    purposeCode: 'P02_MEDICAL',
    status: 'LIVE',
    expiresAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
  },
];

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get('organizationId') ?? undefined;
    const quotes = await listLiveQuotes(orgId);
    return NextResponse.json({ success: true, data: quotes });
  } catch (err) {
    if (shouldUseMockData()) {
      return NextResponse.json({ success: true, mock: true, data: MOCK_QUOTES });
    }
    return NextResponse.json({ success: false, error: { code: 'QUOTE_ERROR', message: (err as Error).message } }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

  try {
    const body = await req.json();
    const parsed = CREATE_QUOTE_SCHEMA.parse(body);
    const effectiveRate = parsed.quotedRate ?? parsed.rate!;

    const clientIdemKey = req.headers.get('x-idempotency-key');
    const payloadDigest = crypto
      .createHash('sha256')
      .update(`${parsed.organizationId}:${parsed.pairId}:${parsed.side}:${parsed.amount}:${effectiveRate}:${Math.floor(Date.now() / 10000)}`)
      .digest('hex')
      .slice(0, 24);
    const idempotencyKey = clientIdemKey || `quote_${payloadDigest}`;

    if (shouldUseMockData()) {
      const mockQuote = {
        id: `q-${Date.now()}`,
        organizationId: parsed.organizationId,
        pairId: parsed.pairId,
        side: parsed.side,
        amount: parsed.amount,
        quotedRate: effectiveRate,
        customerName: parsed.customerName || 'Walk-in Client',
        purposeCode: parsed.purposeCode || 'P01_SCHOOL_FEES',
        noteQuality: parsed.noteQuality || 'Mint $100 Bills',
        status: 'LIVE',
        expiresAt: new Date(Date.now() + (parsed.expiresInMinutes ?? 15) * 60 * 1000).toISOString(),
        createdAt: new Date().toISOString(),
      };
      MOCK_QUOTES.unshift(mockQuote);
      return NextResponse.json({
        success: true,
        mock: true,
        data: mockQuote,
        requestId,
        timestamp: new Date().toISOString(),
      });
    }

    const existing = await idempotencyRepository.get(idempotencyKey);
    if (existing && existing.response) {
      return NextResponse.json({
        success: true,
        data: existing.response,
        idempotent: true,
        requestId,
        timestamp: new Date().toISOString(),
      });
    }

    if (!existing) {
      await idempotencyRepository.create(idempotencyKey, 'QUOTE', { ...parsed, quotedRate: effectiveRate, requestId });
    }

    const quote = await createQuote({
      organizationId: parsed.organizationId,
      pairId: parsed.pairId,
      side: parsed.side,
      amount: parsed.amount,
      quotedRate: effectiveRate,
      expiresInMinutes: parsed.expiresInMinutes ?? 15,
      createdBy: parsed.createdBy ?? parsed.organizationId,
    });

    await idempotencyRepository.updateResponse(idempotencyKey, quote.id, quote);

    return NextResponse.json({ success: true, data: quote, requestId, timestamp: new Date().toISOString() });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: (err as Error).message }, requestId, timestamp: new Date().toISOString() },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: { code: 'QUOTE_CREATE_FAILED', message: (err as Error).message }, requestId, timestamp: new Date().toISOString() },
      { status: 500 }
    );
  }
}
