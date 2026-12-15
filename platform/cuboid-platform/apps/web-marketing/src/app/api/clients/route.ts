import { NextResponse } from 'next/server';
import { normalizeNigerianPhone } from '@/lib/engine/nigerian-fx';
import { getLedger, recordAudit, saveLedger } from '@/lib/engine/store';
import type { ClientRecord, FxCurrency } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const ledger = getLedger();

  const items = q
    ? ledger.clients.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.includes(q) ||
          c.state.toLowerCase().includes(q)
      )
    : ledger.clients;

  return NextResponse.json({
    success: true,
    data: items,
    meta: { count: items.length },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      type?: 'INDIVIDUAL' | 'SME' | 'CORPORATE';
      phone?: string;
      state?: string;
      bvn?: string;
      tin?: string;
      preferredCurrency?: FxCurrency;
      preferredChannel?: 'CASH' | 'WIRE_DOM';
    };

    const name = body.name?.trim();
    if (!name || name.length < 2) {
      return NextResponse.json({ success: false, message: 'Client full name or business name is required.' }, { status: 400 });
    }

    const phone = normalizeNigerianPhone(body.phone || '08035550199');
    const bvnDigits = (body.bvn || '').replace(/\D/g, '');
    const kycStatus: ClientRecord['kycStatus'] =
      bvnDigits.length === 11
        ? body.type === 'SME' || body.type === 'CORPORATE'
          ? body.tin
            ? 'VERIFIED'
            : 'PENDING_TIN'
          : 'VERIFIED'
        : 'PENDING_BVN';

    const ledger = getLedger();
    const client: ClientRecord = {
      id: `cli-${Date.now()}`,
      name,
      type: body.type || 'INDIVIDUAL',
      phone,
      state: body.state || 'Lagos',
      kycStatus,
      bvnLast4: bvnDigits.length === 11 ? bvnDigits.slice(-4) : undefined,
      tin: body.tin?.trim() || undefined,
      preferredCurrency: body.preferredCurrency || 'USD',
      preferredChannel: body.preferredChannel || 'CASH',
      lastQuotedRate: ledger.rates.find((r) => r.currency === (body.preferredCurrency || 'USD'))?.sell ?? 1524,
      lifetimeVolumeUsd: 0,
      dealsCount: 0,
      lastActiveAt: new Date().toISOString(),
    };

    ledger.clients.unshift(client);
    saveLedger();

    recordAudit({
      actor: 'Broker CRM',
      action: 'CLIENT_CREATED',
      entityType: 'CLIENT',
      entityId: client.id,
      summary: `Onboarded ${client.name} (${client.type} · ${client.state} · ${client.kycStatus})`,
    });

    return NextResponse.json({ success: true, data: client }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
