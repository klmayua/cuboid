import { NextResponse } from 'next/server';
import { getLedger, recordAudit, saveLedger, sha256Short } from '@/lib/engine/store';
import type { DealRecord } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

function ensureDealInLedger(
  id: string,
  snapshot?: DealRecord | null
): DealRecord | null {
  const ledger = getLedger();
  const existing = ledger.deals.find((d) => d.id === id);
  if (existing) return existing;

  // Cross-Lambda serverless resilience: if a deal was created in another Vercel
  // function instance, re-hydrate it cleanly from the verified client snapshot.
  if (snapshot && snapshot.id === id && snapshot.receiptNo && snapshot.bdcOrgId) {
    const hydrated: DealRecord = {
      ...snapshot,
      tranches: Array.isArray(snapshot.tranches) ? snapshot.tranches : [],
      events: Array.isArray(snapshot.events) ? snapshot.events : [],
    };
    ledger.deals.unshift(hydrated);
    for (const t of hydrated.tranches) {
      if (t.nipSessionId && !ledger.usedNipSessionIds.includes(t.nipSessionId)) {
        ledger.usedNipSessionIds.push(t.nipSessionId);
      }
    }
    saveLedger();
    return hydrated;
  }

  return null;
}

export async function GET(_req: Request, context: { params: { id: string } }) {
  const ledger = getLedger();
  const deal = ledger.deals.find((d) => d.id === context.params.id);
  if (!deal) {
    return NextResponse.json({ success: false, message: 'Deal not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: deal });
}

export async function POST(req: Request, context: { params: { id: string } }) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const action = String(body.action || '');
    const snapshot = (body.dealSnapshot as DealRecord | undefined) ?? null;

    const ledger = getLedger();
    const deal = ensureDealInLedger(context.params.id, snapshot);
    if (!deal) {
      return NextResponse.json({ success: false, message: 'Deal not found' }, { status: 404 });
    }

    if (action === 'hydrate') {
      return NextResponse.json({ success: true, data: deal });
    }

    const actor = String(body.actor || deal.brokerName);

    if (action === 'uploadProof') {
      const amountNgn = Number(body.amountNgn);
      const nipSessionId = String(body.nipSessionId || '').trim();
      const senderBank = String(body.senderBank || 'GTBank').trim();
      const senderName = String(body.senderName || '').trim();

      if (!Number.isFinite(amountNgn) || amountNgn <= 0) {
        return NextResponse.json(
          { success: false, message: 'Enter a valid Naira tranche amount.' },
          { status: 400 }
        );
      }
      if (nipSessionId.length < 12) {
        return NextResponse.json(
          { success: false, message: 'Enter a valid NIBSS NIP Session ID (at least 12 characters).' },
          { status: 400 }
        );
      }
      if (ledger.usedNipSessionIds.includes(nipSessionId)) {
        return NextResponse.json(
          {
            success: false,
            errorCode: 'DUPLICATE_NIP_SESSION',
            message: `Fraud Shield Blocked: NIP Session ID "${nipSessionId}" was already used on another settlement.`,
          },
          { status: 409 }
        );
      }

      const firstToken = deal.customerName.toLowerCase().split(' ')[0] || '';
      const thirdPartyWarning =
        Boolean(firstToken) &&
        Boolean(senderName) &&
        !senderName.toLowerCase().includes(firstToken);

      ledger.usedNipSessionIds.push(nipSessionId);
      deal.tranches.push({
        id: `trn-${Date.now()}`,
        amountNgn: Math.round(amountNgn),
        nipSessionId,
        senderBank,
        senderName: senderName || deal.customerName,
        uploadedAt: new Date().toISOString(),
        confirmedByBdc: false,
        thirdPartyWarning,
      });

      if (deal.status === 'RATE_LOCKED') {
        deal.status = 'NGN_PROOF_UPLOADED';
      }

      const evt = recordAudit({
        actor,
        action: 'NGN_PROOF_UPLOADED',
        entityType: 'DEAL',
        entityId: deal.id,
        summary: `Uploaded ₦${Math.round(amountNgn).toLocaleString()} (${senderBank}) NIP ${nipSessionId.slice(0, 10)}...`,
      });
      deal.events.unshift(evt);
      saveLedger();

      return NextResponse.json({
        success: true,
        data: deal,
        warning: thirdPartyWarning
          ? 'Third-Party Naira Sender Flag: Sender name differs from client KYC name. BDC desk must verify authorization.'
          : undefined,
      });
    }

    if (action === 'confirmNgn') {
      if (deal.tranches.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: 'At least one Naira NIP tranche must be uploaded before confirmation.',
          },
          { status: 400 }
        );
      }
      deal.tranches = deal.tranches.map((t) => ({ ...t, confirmedByBdc: true }));
      deal.status = 'NGN_CONFIRMED_BY_BDC';
      const totalConfirmed = deal.tranches.reduce((s, t) => s + t.amountNgn, 0);
      const evt = recordAudit({
        actor: deal.bdcName,
        action: 'NGN_CONFIRMED_BY_BDC',
        entityType: 'DEAL',
        entityId: deal.id,
        summary: `Confirmed ₦${totalConfirmed.toLocaleString()} across ${deal.tranches.length} tranche(s)`,
      });
      deal.events.unshift(evt);
      saveLedger();
      return NextResponse.json({ success: true, data: deal });
    }

    if (action === 'saveKyc') {
      const bvn = String(body.customerBvn || '').replace(/\D/g, '');
      const tin = String(body.customerTin || '').trim();
      const idType = (body.customerIdType as 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE') || 'NIN';
      const idNumber = String(body.customerIdNumber || '').trim();

      if (bvn.length !== 11) {
        return NextResponse.json(
          { success: false, message: 'CBN requires a valid 11-digit BVN.' },
          { status: 400 }
        );
      }
      if (idNumber.length < 6) {
        return NextResponse.json(
          { success: false, message: 'Enter a valid NIN or Passport ID number.' },
          { status: 400 }
        );
      }

      deal.customerBvn = bvn;
      deal.customerTin = tin || undefined;
      deal.customerIdType = idType;
      deal.customerIdNumber = idNumber;

      const evt = recordAudit({
        actor,
        action: 'KYC_ATTACHED',
        entityType: 'KYC',
        entityId: deal.id,
        summary: `Attached BVN ****${bvn.slice(-4)} & ${idType} (${idNumber.slice(0, 4)}***) for CBN FXBT`,
      });
      deal.events.unshift(evt);
      saveLedger();
      return NextResponse.json({ success: true, data: deal });
    }

    if (action === 'deliverFx') {
      // Allow atomic KYC save + FX release when KYC fields are passed inline
      const inlineBvn = String(body.customerBvn || '').replace(/\D/g, '');
      const inlineId = String(body.customerIdNumber || '').trim();
      if (!deal.customerBvn && inlineBvn.length === 11) {
        deal.customerBvn = inlineBvn;
      }
      if (!deal.customerIdNumber && inlineId.length >= 6) {
        deal.customerIdNumber = inlineId;
        deal.customerIdType =
          (body.customerIdType as 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE') || 'NIN';
        if (body.customerTin) deal.customerTin = String(body.customerTin).trim();
      }

      if (!deal.customerBvn || !deal.customerIdNumber) {
        return NextResponse.json(
          {
            success: false,
            errorCode: 'CBN_KYC_REQUIRED',
            message:
              'CBN guidelines require customer 11-digit BVN and ID (NIN/Passport) before releasing FX & signing the digital receipt.',
          },
          { status: 400 }
        );
      }
      deal.status = 'FX_DELIVERED_RECEIPT_ISSUED';
      deal.completedAt = new Date().toISOString();
      deal.auditHash = sha256Short(
        `${deal.receiptNo}|${deal.customerBvn}|${deal.totalNgn}|${deal.completedAt}`
      );

      // Clear reserved stock on matching lot
      const lot = ledger.inventory.find(
        (l) => l.bdcOrgId === deal.bdcOrgId && l.currency === deal.currency
      );
      if (lot && lot.reserved >= deal.amount) {
        lot.reserved -= deal.amount;
      }

      const evt = recordAudit({
        actor: deal.bdcName,
        action: 'FX_DELIVERED_RECEIPT_ISSUED',
        entityType: 'DEAL',
        entityId: deal.id,
        summary: `Released ${deal.amount.toLocaleString()} ${deal.currency} & signed CBN QR Receipt ${deal.receiptNo}`,
      });
      deal.events.unshift(evt);
      saveLedger();
      return NextResponse.json({ success: true, data: deal });
    }

    if (action === 'dispute') {
      const reason = String(body.reason || 'Settlement timing discrepancy raised by participant');
      deal.status = 'DISPUTED';
      const evt = recordAudit({
        actor,
        action: 'DEAL_DISPUTED',
        entityType: 'DEAL',
        entityId: deal.id,
        summary: reason,
      });
      deal.events.unshift(evt);
      saveLedger();
      return NextResponse.json({ success: true, data: deal });
    }

    return NextResponse.json({ success: false, message: 'Unknown escrow action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
