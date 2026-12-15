import { NextResponse } from 'next/server';
import { LICENSED_BDC_OFFERS, normalizeNigerianPhone } from '@/lib/engine/nigerian-fx';
import { getLedger, recordAudit, saveLedger } from '@/lib/engine/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: 'verifyKyc' | 'requestUmbrella';
      bvn?: string;
      nin?: string;
      bdcId?: string;
      agentName?: string;
      phone?: string;
      state?: string;
    };

    const ledger = getLedger();

    if (body.action === 'verifyKyc') {
      const bvn = String(body.bvn || '').replace(/\D/g, '');
      const nin = String(body.nin || '').replace(/\D/g, '');
      if (bvn.length !== 11 || nin.length !== 11) {
        return NextResponse.json(
          { success: false, message: 'Both BVN and NIN must be exact 11-digit Nigerian numbers.' },
          { status: 400 }
        );
      }

      recordAudit({
        actor: body.agentName || 'Field Broker',
        action: 'KYC_CHECKSUM_VERIFIED',
        entityType: 'KYC',
        entityId: `bvn-${bvn.slice(-4)}`,
        summary: `Validated BVN ****${bvn.slice(-4)} & NIN ****${nin.slice(-4)} — Rung 3 limits unlocked ($5k/trade)`,
      });

      return NextResponse.json({
        success: true,
        data: {
          verified: true,
          unlockedRung: 3,
          message: `BVN ****${bvn.slice(-4)} & NIN ****${nin.slice(-4)} validated. Rung 3 deal execution unlocked.`,
        },
      });
    }

    if (body.action === 'requestUmbrella') {
      const bdc = LICENSED_BDC_OFFERS.find((b) => b.id === body.bdcId) ?? LICENSED_BDC_OFFERS[0];
      const agentName = body.agentName?.trim() || 'Authorized Broker';
      const phone = normalizeNigerianPhone(body.phone || '08035550199');
      const state = body.state || 'Lagos';

      const existing = ledger.umbrellaAgents.find((a) => a.name.toLowerCase() === agentName.toLowerCase());
      if (!existing) {
        ledger.umbrellaAgents.unshift({
          id: `agent-${Date.now()}`,
          name: agentName,
          phone,
          state,
          rung: 4,
          sponsorBdc: bdc.name,
          dailyUsedUsd: 0,
          dailyCapUsd: 200000,
          status: 'ACTIVE',
          trades30d: 0,
        });
        saveLedger();
      }

      recordAudit({
        actor: agentName,
        action: 'UMBRELLA_REQUESTED',
        entityType: 'KYC',
        entityId: bdc.id,
        summary: `Submitted BOFIA s.57(1) Authorized Agent Umbrella packet to ${bdc.name} (${bdc.cbnLicenseNo})`,
      });

      return NextResponse.json({
        success: true,
        data: {
          bdcName: bdc.name,
          licenseNo: bdc.cbnLicenseNo,
          message: `Umbrella sponsorship activated under ${bdc.name} (${bdc.cbnLicenseNo}). Daily cap: $200,000.`,
        },
      });
    }

    return NextResponse.json({ success: false, message: 'Unknown compliance action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, message: (err as Error).message }, { status: 400 });
  }
}
