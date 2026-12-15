import { NextResponse } from 'next/server';
import { getLedger, recordAudit, saveLedger } from '@/lib/engine/store';
import type { BdcInventoryLot, FxCurrency } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ledger = getLedger();
  const now = Date.now();
  const enriched = ledger.inventory.map((lot) => {
    const hoursLeft = Math.max(
      0,
      Math.round(((new Date(lot.nfemExpiresAt).getTime() - now) / 3_600_000) * 10) / 10
    );
    return {
      ...lot,
      hoursLeft,
      urgency: hoursLeft <= 2 ? 'CRITICAL' : hoursLeft <= 6 ? 'EXPIRING' : 'SAFE',
    };
  });

  return NextResponse.json({
    success: true,
    data: enriched,
    summary: {
      totalLots: enriched.length,
      urgentCount: enriched.filter((l) => l.hoursLeft <= 6).length,
      cashCount: enriched.filter((l) => l.channel === 'CASH').length,
      wireCount: enriched.filter((l) => l.channel === 'WIRE_DOM').length,
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: 'addLot' | 'rebalance';
      currency?: FxCurrency;
      amount?: number;
      rate?: number;
      channel?: 'CASH' | 'WIRE_DOM';
      deskName?: string;
      city?: string;
      state?: string;
      noteQuality?: string;
      lotId?: string;
    };

    const ledger = getLedger();

    if (body.action === 'rebalance' && body.lotId) {
      const lot = ledger.inventory.find((l) => l.id === body.lotId);
      if (!lot) {
        return NextResponse.json({ success: false, message: 'Inventory lot not found' }, { status: 404 });
      }
      const liquidateAmt = Math.min(lot.available, Math.max(1000, Number(body.amount || 10000)));
      lot.available -= liquidateAmt;
      saveLedger();

      recordAudit({
        actor: lot.bdcName,
        action: 'INTER_BDC_REBALANCE',
        entityType: 'INVENTORY',
        entityId: lot.id,
        summary: `Rebalanced ${liquidateAmt.toLocaleString()} ${lot.currency} from ${lot.deskName} to Tier-1 wholesale pool`,
      });

      return NextResponse.json({ success: true, data: lot });
    }

    const currency = (body.currency || 'USD') as FxCurrency;
    const amount = Number(body.amount);
    const rate = Number(body.rate || 1524);

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ success: false, message: 'Enter a valid FX stock amount.' }, { status: 400 });
    }

    const now = Date.now();
    const newLot: BdcInventoryLot = {
      id: `inv-${currency.toLowerCase()}-${String(now).slice(-5)}`,
      bdcOrgId: '11111111-1111-4111-8111-111111111102',
      bdcName: 'Abbufx BDC Ltd',
      deskName: body.deskName?.trim() || 'Allen Avenue Vault',
      city: body.city?.trim() || 'Ikeja',
      state: body.state || 'Lagos',
      currency,
      available: Math.round(amount),
      reserved: 0,
      minimumThreshold: Math.round(amount * 0.15),
      rate,
      nfemCostRate: currency === 'GBP' ? 1780 : currency === 'EUR' ? 1495 : 1392,
      channel: body.channel === 'WIRE_DOM' ? 'WIRE_DOM' : 'CASH',
      noteQuality:
        body.noteQuality?.trim() ||
        (body.channel === 'WIRE_DOM' ? 'Domiciliary Wire' : 'Mint $100 Bills'),
      nfemAcquiredAt: new Date(now).toISOString(),
      nfemExpiresAt: new Date(now + 24 * 3600_000).toISOString(),
      batchRef: `NFEM-2026-${String(now).slice(-4)}`,
    };

    ledger.inventory.unshift(newLot);
    saveLedger();

    recordAudit({
      actor: newLot.bdcName,
      action: 'NFEM_LOT_LOGGED',
      entityType: 'INVENTORY',
      entityId: newLot.id,
      summary: `Logged ${newLot.available.toLocaleString()} ${newLot.currency} (${newLot.channel}). 24h CBN resale clock started.`,
    });

    return NextResponse.json({ success: true, data: newLot }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
