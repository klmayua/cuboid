import { NextResponse } from 'next/server';
import {
  CBN_PURPOSE_CODES,
  LICENSED_BDC_OFFERS,
  NIGERIAN_STATES,
  matchLicensedBdcs,
  parseFxChatIntent,
} from '@/lib/engine/nigerian-fx';
import { getLedger } from '@/lib/engine/store';
import type { FxCurrency } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export interface ConciergeDraft {
  side?: 'BUY' | 'SELL';
  currency?: FxCurrency;
  amount?: number;
  purposeCode?: string;
  state?: string;
  channel?: 'CASH' | 'WIRE_DOM';
  customerName?: string;
}

export interface ConciergeOfferCard {
  bdcId: string;
  bdcOrgId: string;
  bdcName: string;
  cbnLicenseNo: string;
  tier: 'TIER_1' | 'TIER_2';
  licensedState: string;
  address: string;
  trustScore: number;
  medianSettlementMins: number;
  side: 'BUY' | 'SELL';
  currency: FxCurrency;
  amount: number;
  rate: number;
  totalNgn: number;
  purposeCode: string;
  channel: 'CASH' | 'WIRE_DOM';
  noteQuality: string;
  nfemHoursLeft: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      draft?: ConciergeDraft;
      userState?: string;
    };

    const raw = String(body.message || '').trim();
    const lower = raw.toLowerCase();
    const draft: ConciergeDraft = { ...(body.draft || {}) };
    const ledger = getLedger();

    // Informational / status intents first
    if (/\b(track|my deal|active deal|escrow status|receipt)\b/.test(lower) && !/\b(buy|sell|need|want|usd|gbp|eur|\$|£|€)\b/.test(lower)) {
      const topDeals = ledger.deals.slice(0, 3);
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `You currently have ${ledger.deals.length} active settlement record(s) in the Cuboid Light Escrow ledger.`,
            'Tap any deal card below to inspect NIP tranches, attach KYC, or open your scannable CBN QR receipt.',
          ],
          draft,
          deals: topDeals,
          chips: ['Buy USD', 'Buy GBP', 'Check today’s live rates'],
        },
      });
    }

    if (/\b(live rate|today.?s rate|nfem|parallel|exchange rate)\b/.test(lower) && !/\d/.test(lower)) {
      const usd = ledger.rates.find((r) => r.currency === 'USD');
      const gbp = ledger.rates.find((r) => r.currency === 'GBP');
      const eur = ledger.rates.find((r) => r.currency === 'EUR');
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `Here are today’s live Nigerian desk benchmarks (CBN NFEM Ref: ₦${usd?.nfemRef ?? 1392}):\n• USD/NGN: Buy ₦${usd?.buy ?? 1515} / Sell ₦${usd?.sell ?? 1524}\n• GBP/NGN: Buy ₦${gbp?.buy ?? 1924} / Sell ₦${gbp?.sell ?? 1938}\n• EUR/NGN: Buy ₦${eur?.buy ?? 1607} / Sell ₦${eur?.sell ?? 1619}`,
            'Which currency would you like to exchange right now? Everything settles inside Cuboid — no leaving the platform.',
          ],
          draft,
          chips: ['Buy USD', 'Buy GBP', 'Buy EUR', 'Sell USD'],
        },
      });
    }

    if (/\b(how does|light escrow|safe|licensed|cbn|bofia)\b/.test(lower)) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            'Cuboid is non-custodial. Every trade routes strictly through a CBN-licensed Tier 1 (nationwide) or Tier 2 (same-state) BDC desk.',
            'Once you lock a rate in this chat, Light Escrow verifies your NIBSS NIP Session ID against replay fraud, attaches CBN-required BVN/ID, and signs a scannable QR digital receipt — all without leaving Cuboid.',
          ],
          draft,
          chips: ['Buy $5,000 USD', 'Buy £2,500 GBP', 'Check today’s live rates'],
        },
      });
    }

    if (/\b(reset|start over|new exchange|clear)\b/.test(lower)) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            'Fresh slate! What would you like to do today?',
          ],
          draft: {},
          chips: ['Buy USD', 'Buy GBP', 'Buy EUR', 'Sell FX'],
        },
      });
    }

    // Slot extraction from natural text or chip selection
    const parsed = parseFxChatIntent(raw, draft.state || body.userState || 'Lagos');

    if (/\b(sell|selling|offload|supply)\b/.test(lower)) draft.side = 'SELL';
    else if (/\b(buy|buying|need|want|get|exchange)\b/.test(lower)) draft.side = 'BUY';

    if (/£|\b(gbp|pound|pounds)\b/.test(lower)) draft.currency = 'GBP';
    else if (/€|\b(eur|euro|euros)\b/.test(lower)) draft.currency = 'EUR';
    else if (/\$|\b(usd|dollar|dollars)\b/.test(lower)) draft.currency = 'USD';

    const amtMatch = lower.match(/(?:\$|£|€|usd|gbp|eur)?\s*(\d+(?:[.,]\d+)?)\s*(k|m)?\b/);
    if (amtMatch) {
      const base = parseFloat(amtMatch[1].replace(/,/g, ''));
      const mult = amtMatch[2] === 'm' ? 1_000_000 : amtMatch[2] === 'k' ? 1_000 : 1;
      if (!Number.isNaN(base) && base >= 50) {
        draft.amount = Math.round(base * mult);
      }
    }

    if (/\b(school|tuition|fees|university)\b/.test(lower)) draft.purposeCode = 'P01_SCHOOL_FEES';
    else if (/\b(med|hospital|clinic|health)\b/.test(lower)) draft.purposeCode = 'P02_MEDICAL';
    else if (/\b(pta|travel|flight|ticket)\b/.test(lower)) draft.purposeCode = 'P03_PTA';
    else if (/\b(bta|business|conference)\b/.test(lower)) draft.purposeCode = 'P04_BTA';
    else if (/\b(import|supplier|sme|invoice|goods)\b/.test(lower)) draft.purposeCode = 'P05_SME_IMPORT';
    else if (/\b(upkeep|family|rent|support)\b/.test(lower)) draft.purposeCode = 'P06_UPKEEP';

    for (const st of NIGERIAN_STATES) {
      if (lower.includes(st.toLowerCase())) draft.state = st;
    }
    if (/\b(abuja|wuse|maitama)\b/.test(lower)) draft.state = 'FCT';
    if (/\b(ikeja|vi|victoria island|lekki|ikoyi|allen)\b/.test(lower)) draft.state = 'Lagos';
    if (/\b(port harcourt|ph)\b/.test(lower)) draft.state = 'Rivers';

    if (/\b(wire|dom|domiciliary|transfer|swift)\b/.test(lower)) draft.channel = 'WIRE_DOM';
    else if (/\b(cash|vault|bills|pickup|physical)\b/.test(lower)) draft.channel = 'CASH';

    // Progressive guided questions (OGAMI style — gather options one step at a time!)
    if (!draft.side) draft.side = 'BUY';

    if (!draft.currency) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `Got it — you want to ${draft.side === 'SELL' ? 'sell FX for Naira' : 'buy FX with Naira'}.`,
            'Which currency do you need?',
          ],
          draft,
          chips: ['USD ($)', 'GBP (£)', 'EUR (€)'],
        },
      });
    }

    if (!draft.amount) {
      const sym = draft.currency === 'GBP' ? '£' : draft.currency === 'EUR' ? '€' : '$';
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `${draft.currency} selected. How much ${draft.currency} are we ${draft.side === 'SELL' ? 'selling' : 'buying'}?`,
          ],
          draft,
          chips: [`${sym}1,000`, `${sym}2,500`, `${sym}5,000`, `${sym}10,000`],
        },
      });
    }

    if (!draft.purposeCode) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `Noted: ${draft.side} ${draft.amount.toLocaleString()} ${draft.currency}.`,
            'To match CBN FXBT compliance requirements, what is the transaction purpose?',
          ],
          draft,
          chips: ['School Fees', 'Medical', 'PTA / Travel', 'SME Import', 'Family Upkeep'],
        },
      });
    }

    if (!draft.state) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            'Which Nigerian state are you transacting from? (CBN Tier 2 BDCs are state-licensed; Tier 1 desks cover nationwide.)',
          ],
          draft,
          chips: ['Lagos', 'Abuja (FCT)', 'Kano', 'Port Harcourt (Rivers)'],
        },
      });
    }

    if (!draft.channel) {
      return NextResponse.json({
        success: true,
        data: {
          replies: [
            `Great — ${draft.state} corridor selected. How would you like settlement fulfilled?`,
          ],
          draft,
          chips: ['Vault Cash Pickup', 'Domiciliary Wire'],
        },
      });
    }

    // All slots gathered -> match live CBN-licensed BDCs with latest published rates!
    const intent = {
      ...parsed,
      side: draft.side,
      currency: draft.currency,
      amount: draft.amount,
      purposeCode: draft.purposeCode,
      state: draft.state,
      channel: draft.channel,
    };

    const liveRateMap = new Map(ledger.rates.map((r) => [r.currency, r]));
    const matched = matchLicensedBdcs(intent).slice(0, 3);
    const offers: ConciergeOfferCard[] = matched.map((bdc) => {
      const liveOverride =
        bdc.orgId === '11111111-1111-4111-8111-111111111102'
          ? liveRateMap.get(intent.currency)
          : undefined;
      const baseRateObj = bdc.rates[intent.currency];
      const activeRate =
        intent.side === 'BUY'
          ? liveOverride?.sell ?? baseRateObj.sell
          : liveOverride?.buy ?? baseRateObj.buy;
      return {
        bdcId: bdc.id,
        bdcOrgId: bdc.orgId,
        bdcName: bdc.name,
        cbnLicenseNo: bdc.cbnLicenseNo,
        tier: bdc.tier,
        licensedState: bdc.licensedState,
        address: bdc.address,
        trustScore: bdc.trustScore,
        medianSettlementMins: bdc.medianSettlementMins,
        side: intent.side,
        currency: intent.currency,
        amount: intent.amount,
        rate: activeRate,
        totalNgn: Math.round(intent.amount * activeRate),
        purposeCode: intent.purposeCode,
        channel: intent.channel,
        noteQuality: baseRateObj.noteQuality,
        nfemHoursLeft: baseRateObj.nfemHoursLeft,
      };
    });

    const purposeLabel =
      CBN_PURPOSE_CODES.find((p) => p.code === intent.purposeCode)?.short ?? 'FX';

    return NextResponse.json({
      success: true,
      data: {
        replies: [
          `Matched ${offers.length} verified CBN-licensed BDC desks in ${intent.state} for ${intent.side} ${intent.amount.toLocaleString()} ${intent.currency} (${purposeLabel} · ${intent.channel === 'CASH' ? 'Vault Cash' : 'Domiciliary Wire'}).`,
          'Tap "Lock Rate & Start Escrow" on any offer below to reserve your FX right here on Cuboid.',
        ],
        draft,
        offers,
        chips: ['Switch to Wire', 'Change Amount', 'Start Over'],
      },
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: (err as Error).message },
      { status: 400 }
    );
  }
}
