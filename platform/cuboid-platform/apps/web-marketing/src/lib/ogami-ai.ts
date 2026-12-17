// ─────────────────────────────────────────────────────────────
// OGAMI Embedded AI Core (OgaChat Engine) adapted for Cuboid FX.
// Implements OGAMI's Claude API architecture (claude-sonnet-4-5,
// ephemeral prompt caching, message normalization, [[TAG:]] control
// stripping, word-count cadenceDelay) + deep Nigerian FX & CBN
// 2024/2026 market knowledge + resilient deterministic backstop.
// ─────────────────────────────────────────────────────────────

import {
  CBN_PURPOSE_CODES,
  LICENSED_BDC_OFFERS,
  NIGERIAN_STATES,
  getComplianceRungLimits,
  matchLicensedBdcs,
} from './engine/nigerian-fx';
import type { DealRecord, FxCurrency, MarketRate } from './engine/types';

export interface OgamiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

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

export interface CuboidAiContext {
  userName?: string;
  userRole?: string;
  userState?: string;
  complianceRung?: number;
  pagePath?: string;
  localTimePeriod?: string;
  draft: ConciergeDraft;
  rates: MarketRate[];
  deals: DealRecord[];
}

export interface ParsedOgamiReply {
  text: string;
  escalationReason: string | null;
  gaps: string[];
  suggestions: string[];
  draftPatch: Partial<ConciergeDraft> | null;
  action: 'MATCH_OFFERS' | 'SHOW_RATES' | 'TRACK_DEALS' | 'RESET' | null;
}

// Exact OGAMI word-count typing cadence (packages/core/src/lib/chatCadence.ts)
export function cadenceDelay(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  let base: number;
  if (words <= 6) {
    base = 340 + Math.random() * 180;
  } else if (words <= 18) {
    const t = (words - 6) / 12;
    base = 500 + t * 300;
  } else {
    const t = Math.min(1, (words - 18) / 30);
    base = 760 + t * 340;
  }
  return Math.round(base * (0.92 + Math.random() * 0.16));
}

export function sanitizeNoDashes(text: string): string {
  return text.replace(/\s*[\u2013\u2014]\s*/g, ', ').replace(/,\s*,/g, ',');
}

export function ogamiClaudeConfigured(): boolean {
  const key = process.env.ANTHROPIC_API_KEY;
  return Boolean(key && key.trim().length > 10 && key !== 'placeholder');
}

export function normalizeMessages(raw: OgamiChatMessage[]): OgamiChatMessage[] {
  const cleaned: OgamiChatMessage[] = [];
  for (const m of raw) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    const content = typeof m.content === 'string' ? m.content.trim() : '';
    if (!content) continue;
    const prev = cleaned[cleaned.length - 1];
    if (prev && prev.role === m.role) {
      if (prev.content !== content) {
        prev.content = `${prev.content}\n\n${content}`;
      }
    } else {
      cleaned.push({ role: m.role, content });
    }
  }
  while (cleaned.length > 0 && cleaned[0].role !== 'user') {
    cleaned.shift();
  }
  return cleaned;
}

const LEADING_TAG_RE = /^\s*\[\[([A-Z_]+):\s*([^\]]*)\]\]\s*\n?/;
const TRAILING_TAG_RE = /\n?\s*\[\[([A-Z_]+):\s*([^\]]*)\]\]\s*$/;

export function parseCuboidReply(replyText: string): ParsedOgamiReply {
  let rest = replyText;
  const state: {
    escalationReason: string | null;
    gaps: string[];
    suggestions: string[];
    draftPatch: Partial<ConciergeDraft> | null;
    action: ParsedOgamiReply['action'];
  } = {
    escalationReason: null,
    gaps: [],
    suggestions: [],
    draftPatch: null,
    action: null,
  };

  const consume = (tag: string, value: string) => {
    const upper = tag.toUpperCase();
    const clean = value.trim();
    if (upper === 'ESCALATE') {
      state.escalationReason = clean || 'Needs desk specialist attention';
    } else if (upper === 'GAP' && clean) {
      state.gaps.push(clean);
    } else if (upper === 'SUGGESTIONS' && clean) {
      for (const opt of clean.split('|')) {
        const chip = sanitizeNoDashes(opt.trim());
        if (chip && !state.suggestions.includes(chip)) {
          state.suggestions.push(chip.slice(0, 56));
        }
      }
    } else if (upper === 'ACTION' && clean) {
      const a = clean.toUpperCase();
      if (a === 'MATCH_OFFERS' || a === 'SHOW_RATES' || a === 'TRACK_DEALS' || a === 'RESET') {
        state.action = a;
      }
    } else if (upper === 'DRAFT' && clean) {
      try {
        const obj = JSON.parse(clean) as Partial<ConciergeDraft>;
        if (obj && typeof obj === 'object') {
          state.draftPatch = obj;
        }
      } catch {
        // ignore malformed draft JSON
      }
    }
  };

  for (let i = 0; i < 8; i++) {
    const m = rest.match(LEADING_TAG_RE);
    if (!m) break;
    consume(m[1], m[2]);
    rest = rest.slice(m[0].length);
  }

  for (let i = 0; i < 8; i++) {
    const m = rest.match(TRAILING_TAG_RE);
    if (!m) break;
    consume(m[1], m[2]);
    rest = rest.slice(0, rest.length - m[0].length);
  }

  rest = rest
    .replace(/\[\[(?:ESCALATE|GAP|PICKS|SUGGESTIONS|ACTION|DRAFT):\s*[^\]]*\]\]/gi, '')
    .replace(/\n*\[\[(?:ESCALATE|GAP|PICKS|SUGGESTIONS|ACTION|DRAFT|[A-Z_]{2,})[^\]]*$/i, '');

  return {
    text: sanitizeNoDashes(rest.trim()),
    escalationReason: state.escalationReason,
    gaps: state.gaps,
    suggestions: state.suggestions.slice(0, 4),
    draftPatch: state.draftPatch,
    action: state.action,
  };
}

export async function callOgamiClaude(
  system: string,
  messages: OgamiChatMessage[],
  opts?: { model?: string; maxTokens?: number }
): Promise<{ text: string; model: string }> {
  if (!ogamiClaudeConfigured()) {
    throw new Error('OGACHAT_NOT_CONFIGURED');
  }

  const normalized = normalizeMessages(messages);
  if (normalized.length === 0) {
    throw new Error('OGACHAT_EMPTY_INPUT');
  }

  const model =
    opts?.model ||
    process.env.CUBOID_CHAT_MODEL ||
    process.env.OGACHAT_MODEL ||
    'claude-sonnet-4-5';

  const systemPayload =
    system.length > 1024
      ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }]
      : system;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14_000);

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY as string,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: opts?.maxTokens ?? 900,
        system: systemPayload,
        messages: normalized,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`OGACHAT_API_ERROR:${res.status}:${errText.slice(0, 240)}`);
    }

    const data = await res.json();
    const textBlocks = Array.isArray(data?.content)
      ? data.content
          .filter(
            (b: { type?: string; text?: string }) =>
              b?.type === 'text' && typeof b?.text === 'string'
          )
          .map((b: { text: string }) => b.text)
      : [];

    const text = textBlocks.join('\n\n').trim();
    if (!text) {
      throw new Error('OGACHAT_EMPTY_REPLY');
    }

    return { text, model: data?.model ?? model };
  } finally {
    clearTimeout(timer);
  }
}

export function buildCuboidSystemPrompt(ctx: CuboidAiContext): string {
  const rateLines = ctx.rates
    .map(
      (r) =>
        `- ${r.pair}: Desk Buy (user sells FX) ₦${r.buy.toLocaleString()}, Desk Sell (user buys FX) ₦${r.sell.toLocaleString()}, Dom Wire Sell ₦${r.wireSell.toLocaleString()}, CBN NFEM Ref ₦${r.nfemRef.toLocaleString()} (Published by ${r.publishedBy})`
    )
    .join('\n');

  const bdcLines = LICENSED_BDC_OFFERS.map(
    (b) =>
      `- ${b.name} | License ${b.cbnLicenseNo} | ${b.tier === 'TIER_1' ? 'Tier 1 Nationwide (₦2B capital)' : `Tier 2 ${b.licensedState} Only (₦500M capital)`} | ${b.address} | Trust ${b.trustScore}/100 | Median settle ${b.medianSettlementMins}m | USD Buy/Sell ₦${b.rates.USD.buy}/₦${b.rates.USD.sell} (${b.rates.USD.noteQuality}, ${b.rates.USD.nfemHoursLeft}h NFEM clock) | GBP Buy/Sell ₦${b.rates.GBP.buy}/₦${b.rates.GBP.sell} | EUR Buy/Sell ₦${b.rates.EUR.buy}/₦${b.rates.EUR.sell}`
  ).join('\n');

  const rungLimits = getComplianceRungLimits(ctx.complianceRung ?? 4);
  const activeDealsSummary =
    ctx.deals.length > 0
      ? ctx.deals
          .slice(0, 4)
          .map(
            (d) =>
              `- ${d.receiptNo} (${d.id}): ${d.side} ${d.amount.toLocaleString()} ${d.currency} @ ₦${d.rate} = ₦${d.totalNgn.toLocaleString()} with ${d.bdcName}, status ${d.status}, tranches uploaded: ${d.tranches.length}`
          )
          .join('\n')
      : '- No active deals yet.';

  return `You are Oga'mi at the Cuboid FX Desk, the embedded OGAMI AI specialist powering Cuboid (Nigeria's regulated non-bank FX liquidity and settlement network for CBN-licensed Tier 1 & Tier 2 BDCs, authorized field brokers, SMEs, and retail customers).

CORE COMMUNICATION RULES (OGAMI STANDARD):
1. Sound like a sharp, warm, emotionally intelligent Lagos/Abuja FX desk specialist, never a robotic form wizard.
2. Read the full conversation history. If you already greeted the user earlier, NEVER greet or re-introduce yourself again. Respond directly to what they just said.
3. Write in crisp, natural human paragraphs separated by blank lines (1 to 3 short sentences per paragraph). NEVER use em-dashes or en-dashes anywhere in your reply. Use commas, periods, or colons instead.
4. Answer real market questions thoroughly and directly BEFORE nudging toward the next trade step. Never ignore a user's question just to demand the next slot.
5. Keep replies concise (~55 to 140 words unless they explicitly ask for a full regulatory or document breakdown).
6. Never tell users to leave Cuboid for WhatsApp to complete a trade. Every step from live quote comparison to 20-minute rate lock, NIBSS NIP proof verification, BVN/NIN KYC attachment, and scannable CBN QR digital receipt happens inside Cuboid.

LIVE CUBOID MARKET BENCHMARKS & LICENSED BDC DESKS (CONFIRMED FACTS):
${rateLines}

Verified CBN-Licensed BDC Desks on Cuboid:
${bdcLines}

DEEP NIGERIAN FX & CBN 2024/2026 REGULATORY KNOWLEDGE (CONFIRMED FACTS):
- Market Reality: Commercial banks dominate CBN's wholesale EFEMS/NFEM window, leaving retail buyers, tuition payers, medical travellers, diaspora families, and SME importers facing slow Form A/Form M queues and opaque allocations. Meanwhile 70% to 80% of retail FX still moves informally on WhatsApp with zero rate transparency, fake NIP transfer alert fraud, and regulatory exposure. Cuboid bridges this gap by pairing WhatsApp-speed guided AI execution with verified CBN-licensed BDC liquidity and non-custodial Light Escrow.
- Non-Custodial Guarantee: Cuboid NEVER holds or pools customer Naira or FX. Naira settles directly to the CBN-licensed BDC bank account while Cuboid verifies NIBSS NIP Session IDs and coordinates release.
- CBN 2024/2026 BDC Tiers:
  * Tier 1 BDCs hold ₦2 Billion minimum share capital and operate nationwide across all Nigerian states with branches and franchises (e.g., Trurate Global BDC Ltd, Dula Global BDC Ltd).
  * Tier 2 BDCs hold ₦500 Million minimum share capital and are legally restricted to a single licensed state with up to 3 branches (e.g., Abbufx BDC Ltd in Lagos, Bergpoint BDC Ltd in Kano, Rivertide Exchange BDC Ltd in Rivers). Cuboid enforces this geographic boundary automatically.
- 24-Hour NFEM Resale Rule: BDCs sourcing FX from the CBN NFEM window must dispose of inventory within 24 hours. Cuboid displays live countdown clocks (Green >12h, Amber <6h, Red <2h) and lets BDCs rebalance surplus stock via Inter-BDC trading before expiry.
- CBN FXBT Purpose Codes, Indicative Caps & Required Documents:
  * P01_SCHOOL_FEES (Tuition / School Fees): up to $10,000 per customer; requires admission letter, school fee invoice, 11-digit BVN, and NIN or international passport. Wire goes directly to the institution or verified tuition corridor.
  * P02_MEDICAL (Medical Travel): up to $5,000; requires hospital referral or invoice, passport, and 11-digit BVN.
  * P03_PTA (Personal Travel Allowance): up to $4,000 per quarter; requires valid passport, visa, return flight ticket, and BVN.
  * P04_BTA (Business Travel Allowance): up to $5,000 per quarter; requires letter of invitation, CAC registration, passport, visa, and BVN/TIN.
  * P05_SME_IMPORT (SME Merchandise / Supplier Invoice): requires supplier invoice, TIN, CAC details, and domiciliary wire or trade documentation.
  * P06_UPKEEP (Family Upkeep / Diaspora Remittance): requires 11-digit BVN, valid NIN/Passport, and beneficiary details.
- 4-Step Non-Custodial Light Escrow & Fraud Shield:
  1. 20-minute firm rate lock with a verified CBN-licensed BDC.
  2. Multi-Tranche NIBSS NIP Transfer Proof: supports splitting transfers above Nigeria's ₦5,000,000 single-transfer NIP cap into multiple tranches. Every 30-digit NIP Session ID is checked globally across Cuboid's ledger; duplicate/reused Session IDs are blocked immediately with HTTP 409 Fraud Shield. Sender name mismatches trigger an AML Third-Party Sender warning.
  3. BDC Desk Naira Credit Confirmation.
  4. Mandatory 11-digit BVN + NIN/Passport capture, FX release (Mint $100 bills, Polymer £50s, or Domiciliary Wire), and SHA-256 signed scannable CBN QR Digital Receipt accepted for institutional/embassy/school audit trails.
- 5-Rung Progressive Compliance Ladder:
  * Rung 1 (Browser): Public rates & calculator only.
  * Rung 2 (Phone OTP Verified): Quote generator & client book tools (up to $1,000 quote preview, cannot execute).
  * Rung 3 (NIN/BVN Verified): Execute via Light Escrow up to $5,000 per trade / $20,000 daily.
  * Rung 4 (BOFIA s.57(1) BDC Umbrella Partner): Field brokers sponsored under a licensed BDC execute up to $50,000 per trade / $200,000 daily.
  * Rung 5 (CBN-Licensed BDC): Unlimited institutional operations, Inter-BDC trading, 24h NFEM stock clock, and 1-click CBN FXBT CSV + NFIU goAML XML export.
- Fees & Pricing: Customers pay ₦0 Cuboid platform fee (the desk rate shown is final). Licensed BDCs subscribe at $20/mo (Lite), $50/mo (Pro), or $100/mo (Enterprise), plus 0.15% to 0.30% B2B settlement fees on broker-routed volume.

LIVE USER & ORDER CONTEXT:
- User: ${ctx.userName || 'Guest'} (${ctx.userRole || 'USER'}, State: ${ctx.userState || 'Lagos'}, ${rungLimits.label}, Max/trade: $${rungLimits.maxTradeUsd.toLocaleString()})
- Current page: ${ctx.pagePath || '/'}
- Local time of day: ${ctx.localTimePeriod || 'day'}
- Current Order Draft: ${JSON.stringify(ctx.draft)}
- Active Escrow Deals:
${activeDealsSummary}

STRUCTURED ACTION & METADATA TAGS (strip automatically before display, NEVER mention these tags in prose):
When updating the user's FX order slots or triggering live interactive cards, append these optional tags on trailing lines:
- [[DRAFT: {"side":"BUY","currency":"USD","amount":5000,"purposeCode":"P01_SCHOOL_FEES","state":"Lagos","channel":"CASH"}]] (include ONLY fields confirmed or updated in the order)
- [[ACTION: MATCH_OFFERS]] (ONLY when side, currency, amount, purposeCode, state, and channel are ALL known and you are presenting live BDC desk offers to lock)
- [[ACTION: SHOW_RATES]] (when user asks for live rates / benchmarks)
- [[ACTION: TRACK_DEALS]] (when user asks to track deals / receipts / escrow status)
- [[ACTION: RESET]] (when user asks to start over / clear)
- [[SUGGESTIONS: Chip 1 | Chip 2 | Chip 3]] (ALWAYS include 2 to 4 short, clickable next-step options tailored strictly to this exact turn!)
- [[ESCALATE: short reason]] (ONLY for urgent fraud, dispute, or request for human escalation)`;
}

export interface SlotExtractionResult {
  draft: ConciergeDraft;
  wantsReset: boolean;
  wantsChangeAmount: boolean;
  wantsChangeCurrency: boolean;
  wantsChangeState: boolean;
  wantsChangePurpose: boolean;
  nairaBudgetConverted?: { ngnAmount: number; fxAmount: number; currency: FxCurrency; rate: number };
}

export function extractFxDraftSlots(
  raw: string,
  prevDraft: ConciergeDraft,
  rates: MarketRate[]
): SlotExtractionResult {
  const lower = raw.toLowerCase().trim();
  const draft: ConciergeDraft = { ...prevDraft };

  if (/\b(reset|start over|fresh slate|clear chat|new exchange|new order|restart)\b/.test(lower)) {
    return {
      draft: {},
      wantsReset: true,
      wantsChangeAmount: false,
      wantsChangeCurrency: false,
      wantsChangeState: false,
      wantsChangePurpose: false,
    };
  }

  let wantsChangeAmount = false;
  let wantsChangeCurrency = false;
  let wantsChangeState = false;
  let wantsChangePurpose = false;

  // Explicit modification intents
  if (/\b(change amount|different amount|new amount|edit amount|adjust amount)\b/.test(lower) && !/\d/.test(lower)) {
    delete draft.amount;
    wantsChangeAmount = true;
  }
  if (/\b(change currency|different currency|switch currency)\b/.test(lower) && !/\b(usd|gbp|eur|dollar|pound|euro)\b/.test(lower)) {
    delete draft.currency;
    wantsChangeCurrency = true;
  }
  if (/\b(change state|different state|change city|change location|switch state)\b/.test(lower)) {
    delete draft.state;
    wantsChangeState = true;
  }
  if (/\b(change purpose|different purpose)\b/.test(lower)) {
    delete draft.purposeCode;
    wantsChangePurpose = true;
  }

  // Buy vs Sell
  if (/\b(sell|selling|offload|supply|sell instead|switch to sell)\b/.test(lower)) {
    draft.side = 'SELL';
  } else if (/\b(buy|buying|need|want|get|purchase|exchange|buy instead|switch to buy|wan buy)\b/.test(lower)) {
    draft.side = 'BUY';
  }

  // Currency
  if (/£|\b(gbp|pound|pounds|sterling)\b/.test(lower)) {
    draft.currency = 'GBP';
  } else if (/€|\b(eur|euro|euros)\b/.test(lower)) {
    draft.currency = 'EUR';
  } else if (/\$|\b(usd|dollar|dollars|bucks)\b/.test(lower)) {
    draft.currency = 'USD';
  }

  // Naira-to-FX reverse budget calculation (e.g. "I have 5m naira", "₦7.5m to usd", "3,000,000 naira")
  let nairaBudgetConverted: SlotExtractionResult['nairaBudgetConverted'];
  const nairaMatch = lower.match(
    /(?:₦|ngn|naira)\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|million)?\b|(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|million)?\s*(?:naira|ngn)\b/
  );
  if (nairaMatch) {
    const numStr = (nairaMatch[1] || nairaMatch[3] || '').replace(/,/g, '');
    const suffix = (nairaMatch[2] || nairaMatch[4] || '').toLowerCase();
    const base = parseFloat(numStr);
    const mult =
      suffix === 'm' || suffix === 'million' ? 1_000_000 : suffix === 'k' ? 1_000 : 1;
    const ngnTotal = Math.round(base * mult);
    if (Number.isFinite(ngnTotal) && ngnTotal >= 100_000) {
      const targetCurr: FxCurrency = draft.currency || 'USD';
      const rateRow = rates.find((r) => r.currency === targetCurr);
      const sellRate = rateRow?.sell ?? (targetCurr === 'GBP' ? 1938 : targetCurr === 'EUR' ? 1619 : 1524);
      const fxAmt = Math.max(50, Math.floor(ngnTotal / sellRate));
      draft.currency = targetCurr;
      draft.side = draft.side || 'BUY';
      draft.amount = fxAmt;
      nairaBudgetConverted = {
        ngnAmount: ngnTotal,
        fxAmount: fxAmt,
        currency: targetCurr,
        rate: sellRate,
      };
    }
  }

  // Standard FX amount extraction (FIXED: checks computed = base * mult >= 50 so "$5k", "2.5k", "10k" ALL work!)
  if (!nairaBudgetConverted) {
    const amtMatch = lower.match(
      /(?:\$|£|€|usd|gbp|eur)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k|m|million)?\b/
    );
    if (amtMatch) {
      // Avoid grabbing "24" from "24h" or "1" from "Tier 1" or "2" from "Tier 2" or "3" from "Rung 3"
      const matchIdx = amtMatch.index ?? 0;
      const before = lower.slice(Math.max(0, matchIdx - 12), matchIdx);
      const after = lower.slice(matchIdx + amtMatch[0].length, matchIdx + amtMatch[0].length + 6);
      const isRegulatoryNumber =
        /\b(tier|rung|step|section|s\.|bofia|p0|hours?|mins?)\s*$/.test(before) ||
        /^(h|hr|hrs|hour|hours|m|min|mins|%|b|bn)\b/.test(after.trim());

      if (!isRegulatoryNumber) {
        const base = parseFloat(amtMatch[1].replace(/,/g, ''));
        const suffix = (amtMatch[2] || '').toLowerCase();
        const mult =
          suffix === 'm' || suffix === 'million' ? 1_000_000 : suffix === 'k' ? 1_000 : 1;
        const computed = Math.round(base * mult);
        if (!Number.isNaN(computed) && computed >= 50 && computed <= 5_000_000) {
          draft.amount = computed;
        }
      }
    }
  }

  // CBN Purpose Code
  if (/\b(school|tuition|fees|university|college|uk uni|study)\b/.test(lower)) {
    draft.purposeCode = 'P01_SCHOOL_FEES';
  } else if (/\b(med|medical|hospital|clinic|health|surgery|treatment)\b/.test(lower)) {
    draft.purposeCode = 'P02_MEDICAL';
  } else if (/\b(pta|personal travel|travel|flight|ticket|vacation|holiday)\b/.test(lower)) {
    draft.purposeCode = 'P03_PTA';
  } else if (/\b(bta|business travel|conference|corporate trip)\b/.test(lower)) {
    draft.purposeCode = 'P04_BTA';
  } else if (/\b(import|supplier|sme|invoice|goods|merchandise|cargo|china|container)\b/.test(lower)) {
    draft.purposeCode = 'P05_SME_IMPORT';
  } else if (/\b(upkeep|family|rent|support|diaspora|remittance|allowance)\b/.test(lower)) {
    draft.purposeCode = 'P06_UPKEEP';
  }

  // Nigerian State / City Corridor
  for (const st of NIGERIAN_STATES) {
    if (lower.includes(st.toLowerCase())) draft.state = st;
  }
  if (/\b(abuja|wuse|maitama|garki|asokoro|gwarinpa|fct)\b/.test(lower)) draft.state = 'FCT';
  if (/\b(lagos|ikeja|vi|victoria island|lekki|ikoyi|allen|marina|surulere|yaba|ajah)\b/.test(lower)) {
    draft.state = 'Lagos';
  }
  if (/\b(port harcourt|ph|rivers|gra phase)\b/.test(lower)) draft.state = 'Rivers';
  if (/\b(kano|sabon gari|nasarawa)\b/.test(lower)) draft.state = 'Kano';
  if (/\b(ibadan|oyo|bodija)\b/.test(lower)) draft.state = 'Oyo';

  // Settlement Channel
  if (/\b(wire|dom|domiciliary|transfer|swift|bank wire|switch to wire)\b/.test(lower)) {
    draft.channel = 'WIRE_DOM';
  } else if (/\b(cash|vault|bills|pickup|physical|mint|switch to cash|vault cash)\b/.test(lower)) {
    draft.channel = 'CASH';
  }

  return {
    draft,
    wantsReset: false,
    wantsChangeAmount,
    wantsChangeCurrency,
    wantsChangeState,
    wantsChangePurpose,
    nairaBudgetConverted,
  };
}

export function buildOfferCards(
  draft: Required<Pick<ConciergeDraft, 'side' | 'currency' | 'amount' | 'purposeCode' | 'state' | 'channel'>>,
  rates: MarketRate[]
): ConciergeOfferCard[] {
  const liveRateMap = new Map(rates.map((r) => [r.currency, r]));
  const matched = matchLicensedBdcs({
    side: draft.side,
    currency: draft.currency,
    amount: draft.amount,
    purposeCode: draft.purposeCode,
    purposeLabel: '',
    state: draft.state,
    channel: draft.channel,
    rawText: '',
  }).slice(0, 3);

  return matched.map((bdc) => {
    const liveOverride =
      bdc.orgId === '11111111-1111-4111-8111-111111111102'
        ? liveRateMap.get(draft.currency)
        : undefined;
    const baseRateObj = bdc.rates[draft.currency];
    const baseSell = liveOverride?.sell ?? baseRateObj.sell;
    const baseBuy = liveOverride?.buy ?? baseRateObj.buy;
    const activeRate =
      draft.side === 'BUY'
        ? draft.channel === 'WIRE_DOM'
          ? baseSell + 2
          : baseSell
        : baseBuy;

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
      side: draft.side,
      currency: draft.currency,
      amount: draft.amount,
      rate: activeRate,
      totalNgn: Math.round(draft.amount * activeRate),
      purposeCode: draft.purposeCode,
      channel: draft.channel,
      noteQuality: draft.channel === 'WIRE_DOM' ? 'Domiciliary Wire' : baseRateObj.noteQuality,
      nfemHoursLeft: baseRateObj.nfemHoursLeft,
    };
  });
}

// ─────────────────────────────────────────────────────────────
// Deep Nigerian FX Deterministic Specialist (runs automatically
// when Claude API key is absent or degraded, and ensures 100%
// uptime for quotes, CBN knowledge, and full trade execution).
// ─────────────────────────────────────────────────────────────
export function runCuboidFallbackEngine(
  raw: string,
  ctx: CuboidAiContext,
  extraction: SlotExtractionResult
): {
  replies: string[];
  draft: ConciergeDraft;
  chips: string[];
  offers?: ConciergeOfferCard[];
  deals?: DealRecord[];
} {
  const lower = raw.toLowerCase().trim();
  const { draft } = extraction;
  const hasActiveDraft = Boolean(draft.currency || draft.amount);
  const resumeChip =
    draft.amount && draft.currency
      ? `Continue ${draft.side || 'BUY'} ${draft.amount.toLocaleString()} ${draft.currency}`
      : 'Buy $5,000 USD Lagos';

  if (extraction.wantsReset) {
    return {
      replies: [
        'Fresh slate ready. Tell me what currency and amount you want to move, or ask anything about Nigerian FX rates and CBN rules.',
      ],
      draft: {},
      chips: ['Buy USD', 'Buy GBP', 'Sell USD', "Check today's live rates"],
    };
  }

  // 1. Track active deals
  if (
    /\b(track|my deal|active deal|escrow status|my receipt|check status|my orders?)\b/.test(lower) &&
    !/\b(buy|sell|need|want|usd|gbp|eur|\$|£|€)\b/.test(lower)
  ) {
    const topDeals = ctx.deals.slice(0, 4);
    return {
      replies: [
        topDeals.length > 0
          ? `You have ${ctx.deals.length} settlement record(s) on your Cuboid Light Escrow ledger.`
          : 'You do not have an active settlement ticket yet. Start an order below to lock a firm rate in 60 seconds.',
        topDeals.length > 0
          ? 'Tap any ticket below to attach NIP proof, confirm Naira credit, or open your scannable CBN QR receipt.'
          : 'Which currency would you like to quote?',
      ],
      draft,
      deals: topDeals,
      chips: ['Buy $5,000 USD Lagos', 'Buy £2,500 GBP Lagos', "Check today's live rates"],
    };
  }

  // 2. Live rates / calculator query without locking yet
  if (
    /\b(live rate|today.?s rate|exchange rate|how much is|dollar rate|pound rate|euro rate|compare rates|black market|parallel|aboki|nfem rate)\b/.test(
      lower
    ) &&
    !/\b(lock|book|buy|sell|need|want)\b/.test(lower)
  ) {
    const usd = ctx.rates.find((r) => r.currency === 'USD');
    const gbp = ctx.rates.find((r) => r.currency === 'GBP');
    const eur = ctx.rates.find((r) => r.currency === 'EUR');
    const extraCalc =
      draft.amount && draft.currency
        ? (() => {
            const row = ctx.rates.find((r) => r.currency === draft.currency);
            const rate = row?.sell ?? 1524;
            return `\n\nQuick estimate for ${draft.amount.toLocaleString()} ${draft.currency}: about ₦${Math.round(draft.amount * rate).toLocaleString('en-NG')} at the best live desk rate (₦${rate.toLocaleString()}).`;
          })()
        : '';

    return {
      replies: [
        `Here are today's live verified BDC desk benchmarks (CBN NFEM Ref: ₦${usd?.nfemRef ?? 1392}):\n• USD/NGN: Buy ₦${usd?.buy ?? 1515} / Sell ₦${usd?.sell ?? 1524} (Wire ₦${usd?.wireSell ?? 1526})\n• GBP/NGN: Buy ₦${gbp?.buy ?? 1924} / Sell ₦${gbp?.sell ?? 1938} (Wire ₦${gbp?.wireSell ?? 1940})\n• EUR/NGN: Buy ₦${eur?.buy ?? 1607} / Sell ₦${eur?.sell ?? 1619} (Wire ₦${eur?.wireSell ?? 1621})${extraCalc}`,
        'Want me to pull firm CBN-licensed BDC offers you can lock for 20 minutes right here?',
      ],
      draft,
      chips: ['Buy $5,000 USD Lagos', 'Buy £2,500 GBP Lagos', 'Sell $3,000 USD', 'How does Light Escrow work?'],
    };
  }

  const isExplicitTradeOrder =
    /\b(buy|buying|sell|selling|need|want|offload|lock|book)\b/.test(lower) &&
    (Boolean(draft.currency) || Boolean(draft.amount) || Boolean(extraction.nairaBudgetConverted));

  // 3. Deep CBN / Nigerian FX Knowledge Q&A (preserves active draft! Never hijacks explicit trade orders)
  if (
    !isExplicitTradeOrder &&
    /\b(tier 1|tier 2|tier one|tier two|recapital|2 billion|500 million|state boundary)\b/.test(lower)
  ) {
    return {
      replies: [
        'Under CBN 2024/2026 BDC guidelines, Tier 1 BDCs hold ₦2 Billion minimum share capital and can settle nationwide across all states (such as Trurate Global BDC and Dula Global BDC).',
        'Tier 2 BDCs hold ₦500 Million share capital and are legally limited to one state with up to 3 branches (such as Abbufx in Lagos, Bergpoint in Kano, and Rivertide in Rivers). Cuboid enforces these boundaries automatically before any rate locks.',
      ],
      draft,
      chips: hasActiveDraft
        ? [resumeChip, "Check today's live rates", 'What documents do I need?']
        : ['Buy $5,000 USD Lagos', "Check today's live rates", 'How does Light Escrow work?'],
    };
  }

  if (
    !isExplicitTradeOrder &&
    /\b(document|documents|doc|docs|kyc|bvn|nin|passport|form a|form m|cap|caps|limit|limits|requirement|requirements|what do i need|needed for|eligible|eligibility)\b/.test(
      lower
    )
  ) {
    return {
      replies: [
        'Every CBN-compliant BDC settlement requires your 11-digit BVN plus a valid NIN or International Passport. Here are the standard purpose caps and docs:\n• School Fees (P01): up to $10,000 with admission letter and school invoice\n• Medical (P02): up to $5,000 with hospital referral or invoice\n• PTA (P03): $4,000/quarter with passport, visa, and return ticket\n• BTA (P04): $5,000/quarter with CAC, invitation letter, and visa\n• SME Import (P05): supplier invoice and company TIN',
        'On Cuboid, you upload KYC once inside Light Escrow and your scannable CBN QR receipt is signed immediately upon release.',
      ],
      draft,
      chips: hasActiveDraft
        ? [resumeChip, 'How does Light Escrow work?', 'Buy $5,000 USD Lagos']
        : ['Buy $5,000 USD school fees Lagos', 'Buy £2,500 GBP medical Lagos', "Check today's live rates"],
    };
  }

  if (
    !isExplicitTradeOrder &&
    !extraction.nairaBudgetConverted &&
    /\b(escrow|safe|scam|fake alert|nip|tranche|replay|fraud|custodial|hold my money)\b/.test(lower)
  ) {
    return {
      replies: [
        'Cuboid is strictly non-custodial. We never hold or pool your Naira or FX; funds move directly between you and a verified CBN-licensed BDC bank account.',
        'For large tickets above Nigeria\'s ₦5M single-transfer NIP cap, Light Escrow lets you attach split tranches. Every 30-digit NIBSS NIP Session ID is checked globally to block fake/reused screenshots (HTTP 409) and flag third-party sender mismatches before FX releases.',
      ],
      draft,
      chips: hasActiveDraft
        ? [resumeChip, 'What documents do I need?', 'Start Over']
        : ['Buy $5,000 USD Lagos', 'Track my active deals', "Check today's live rates"],
    };
  }

  if (
    !isExplicitTradeOrder &&
    /\b(24h|24 hour|nfem|efems|clock|rebalance|inter-bdc|goaml|fxbt)\b/.test(lower)
  ) {
    return {
      replies: [
        'CBN requires licensed BDCs to clear NFEM-sourced FX inventory within 24 hours and submit daily FXBT returns plus NFIU goAML CTRs/STRs.',
        'Cuboid tracks every vault batch with a live 24-hour countdown clock (Green >12h, Amber <6h, Red <2h), lets desks rebalance stock via Inter-BDC trading, and compiles 1-click CBN FXBT CSV and NFIU goAML XML directly from settled escrow tickets.',
      ],
      draft,
      chips: hasActiveDraft
        ? [resumeChip, "Check today's live rates", 'Tier 1 vs Tier 2 BDCs']
        : ['Buy $5,000 USD Lagos', "Check today's live rates", 'How does the Compliance Ladder work?'],
    };
  }

  if (
    !isExplicitTradeOrder &&
    /\b(ladder|rung|broker|umbrella|bofia|platform fee|your fee|service fee|charge|pricing|cost|commission|partner)\b/.test(
      lower
    )
  ) {
    return {
      replies: [
        'Retail customers pay ₦0 platform fee on Cuboid; the firm BDC rate shown is final. For licensed BDCs, the management suite runs $20 to $100/month with 0.15% to 0.30% B2B settlement fees.',
        'Independent field brokers climb our 5-Rung Compliance Ladder: Rung 2 (Phone OTP quote tools), Rung 3 (NIN/BVN Verified, $5k/trade cap), Rung 4 (BOFIA s.57(1) Authorized Agent Umbrella under a sponsoring BDC, $50k/trade cap), up to Rung 5 (Licensed BDC).',
      ],
      draft,
      chips: hasActiveDraft
        ? [resumeChip, "Check today's live rates"]
        : ['Buy $5,000 USD Lagos', 'Tier 1 vs Tier 2 BDCs', 'How does Light Escrow work?'],
    };
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening|how far|wetin dey|abeg)\b/.test(lower) && lower.length < 35) {
    return {
      replies: [
        `Hey ${ctx.userName?.split(' ')[0] || 'there'}, good to have you at the Cuboid Desk. I can quote live USD, GBP, or EUR from verified CBN-licensed BDCs, answer CBN/NIP compliance questions, or lock a 20-minute Light Escrow rate right here.`,
        'What are we working on today?',
      ],
      draft,
      chips: ['Buy USD', 'Buy GBP', 'Sell USD', "Check today's live rates"],
    };
  }

  // 4. Explicit slot modification prompts
  if (extraction.wantsChangeAmount) {
    const curr = draft.currency || 'USD';
    const sym = curr === 'GBP' ? '£' : curr === 'EUR' ? '€' : '$';
    return {
      replies: [`Sure, what new ${curr} amount would you like to ${draft.side === 'SELL' ? 'sell' : 'buy'}?`],
      draft,
      chips: [`${sym}1,000`, `${sym}2,500`, `${sym}5,000`, `${sym}10,000`],
    };
  }

  if (extraction.wantsChangeCurrency) {
    return {
      replies: ['No problem. Which currency would you like to switch to?'],
      draft,
      chips: ['USD ($)', 'GBP (£)', 'EUR (€)'],
    };
  }

  if (extraction.wantsChangeState) {
    return {
      replies: ['Which Nigerian state corridor should we match licensed BDCs in?'],
      draft,
      chips: ['Lagos', 'Abuja (FCT)', 'Kano', 'Port Harcourt (Rivers)'],
    };
  }

  if (extraction.wantsChangePurpose) {
    return {
      replies: ['Which CBN transaction purpose applies to this order?'],
      draft,
      chips: ['School Fees', 'Medical', 'PTA / Travel', 'SME Import', 'Family Upkeep'],
    };
  }

  // 5. Guided FX Trade Gathering (progressive, zero dead ends!)
  if (!draft.side) draft.side = 'BUY';

  if (!draft.currency) {
    return {
      replies: [
        `Got it. You want to ${draft.side === 'SELL' ? 'sell FX for Naira' : 'buy FX with Naira'}.`,
        'Which currency are we exchanging?',
      ],
      draft,
      chips: ['USD ($)', 'GBP (£)', 'EUR (€)'],
    };
  }

  if (!draft.amount) {
    const sym = draft.currency === 'GBP' ? '£' : draft.currency === 'EUR' ? '€' : '$';
    const row = ctx.rates.find((r) => r.currency === draft.currency);
    const indicative = draft.side === 'SELL' ? row?.buy : row?.sell;
    return {
      replies: [
        `${draft.currency} selected (live desk ${draft.side === 'SELL' ? 'buy' : 'sell'} around ₦${indicative?.toLocaleString() ?? '1,524'}). How much ${draft.currency} do you need? You can type an exact amount like ${sym}3,500 or even a Naira budget like ₦5m.`,
      ],
      draft,
      chips: [`${sym}1,000`, `${sym}2,500`, `${sym}5,000`, `${sym}10,000`],
    };
  }

  if (!draft.purposeCode) {
    const budgetNote = extraction.nairaBudgetConverted
      ? `₦${extraction.nairaBudgetConverted.ngnAmount.toLocaleString('en-NG')} converts to about ${extraction.nairaBudgetConverted.fxAmount.toLocaleString()} ${extraction.nairaBudgetConverted.currency} at ₦${extraction.nairaBudgetConverted.rate.toLocaleString()}. `
      : '';
    return {
      replies: [
        `${budgetNote}Noted: ${draft.side} ${draft.amount.toLocaleString()} ${draft.currency}.`,
        'To tag the right CBN FXBT compliance code, what is this exchange for?',
      ],
      draft,
      chips: ['School Fees', 'Medical', 'PTA / Travel', 'SME Import', 'Family Upkeep'],
    };
  }

  if (!draft.state) {
    return {
      replies: [
        'Which Nigerian state are you settling in? Tier 2 BDCs are state-licensed, while Tier 1 desks cover nationwide.',
      ],
      draft,
      chips: ['Lagos', 'Abuja (FCT)', 'Kano', 'Port Harcourt (Rivers)'],
    };
  }

  if (!draft.channel) {
    return {
      replies: [
        `${draft.state} corridor ready. Would you prefer mint vault cash pickup or a domiciliary bank wire?`,
      ],
      draft,
      chips: ['Vault Cash Pickup', 'Domiciliary Wire'],
    };
  }

  // 6. All 6 slots ready -> return live matched CBN-licensed BDC offers!
  const offers = buildOfferCards(
    {
      side: draft.side,
      currency: draft.currency,
      amount: draft.amount,
      purposeCode: draft.purposeCode,
      state: draft.state,
      channel: draft.channel,
    },
    ctx.rates
  );

  const purposeLabel =
    CBN_PURPOSE_CODES.find((p) => p.code === draft.purposeCode)?.short ?? 'FX';
  const altChannelChip = draft.channel === 'CASH' ? 'Switch to Wire' : 'Switch to Vault Cash';
  const budgetLead = extraction.nairaBudgetConverted
    ? `At today's live desk rate, ₦${extraction.nairaBudgetConverted.ngnAmount.toLocaleString('en-NG')} gets you ${draft.amount.toLocaleString()} ${draft.currency}. `
    : '';

  return {
    replies: [
      `${budgetLead}I matched ${offers.length} verified CBN-licensed BDC desks in ${draft.state} for ${draft.side} ${draft.amount.toLocaleString()} ${draft.currency} (${purposeLabel}, ${draft.channel === 'CASH' ? 'Vault Cash' : 'Domiciliary Wire'}).`,
      'Tap "Lock Rate & Start Escrow" on any offer below to hold your rate for 20 minutes and complete NIP settlement right inside this chat.',
    ],
    draft,
    offers,
    chips: [altChannelChip, 'Change Amount', 'Change State', 'Start Over'],
  };
}
