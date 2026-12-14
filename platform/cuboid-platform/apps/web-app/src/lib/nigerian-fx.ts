export const CBN_PURPOSE_CODES = [
  { code: 'P01_SCHOOL_FEES', label: 'School Fees / Tuition', short: 'School Fees' },
  { code: 'P02_MEDICAL', label: 'Medical / Health Travel', short: 'Medical' },
  { code: 'P03_PTA', label: 'Personal Travel Allowance (PTA)', short: 'PTA' },
  { code: 'P04_BTA', label: 'Business Travel Allowance (BTA)', short: 'BTA' },
  { code: 'P05_SME_IMPORT', label: 'SME Merchandise / Supplier', short: 'SME Import' },
  { code: 'P06_UPKEEP', label: 'Family Upkeep / Remittance', short: 'Upkeep' },
] as const;

export const NIGERIAN_STATES = ['Lagos', 'FCT', 'Kano', 'Rivers', 'Oyo'] as const;

export interface LicensedBdcOffer {
  id: string;
  orgId: string;
  name: string;
  cbnLicenseNo: string;
  tier: 'TIER_1' | 'TIER_2';
  licensedState: string; // 'NATIONWIDE' for Tier 1, specific state for Tier 2
  city: string;
  address: string;
  distanceKm: number;
  trustScore: number;
  medianSettlementMins: number;
  completedTrades: number;
  rates: Record<string, { buy: number; sell: number; available: number; noteQuality: string; nfemHoursLeft: number }>;
}

export const LICENSED_BDC_OFFERS: LicensedBdcOffer[] = [
  {
    id: 'bdc_trurate',
    orgId: '11111111-1111-4111-8111-111111111103',
    name: 'Trurate Global BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T1/HQ/0002',
    tier: 'TIER_1',
    licensedState: 'NATIONWIDE',
    city: 'Lagos / Abuja / Kano',
    address: 'Adeola Odeku, Victoria Island, Lagos',
    distanceKm: 1.4,
    trustScore: 98,
    medianSettlementMins: 8,
    completedTrades: 1420,
    rates: {
      USD: { buy: 1514, sell: 1525, available: 480000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 6.5 },
      GBP: { buy: 1922, sell: 1939, available: 145000, noteQuality: 'Polymer £50s', nfemHoursLeft: 11 },
      EUR: { buy: 1605, sell: 1619, available: 190000, noteQuality: 'Domiciliary Wire', nfemHoursLeft: 16 },
    },
  },
  {
    id: 'bdc_dula',
    orgId: '11111111-1111-4111-8111-111111111106',
    name: 'Dula Global BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T1/HQ/0001',
    tier: 'TIER_1',
    licensedState: 'NATIONWIDE',
    city: 'Abuja / Lagos',
    address: 'Wuse Zone 4, FCT Abuja',
    distanceKm: 3.2,
    trustScore: 97,
    medianSettlementMins: 10,
    completedTrades: 1185,
    rates: {
      USD: { buy: 1513, sell: 1526, available: 390000, noteQuality: 'Domiciliary Wire', nfemHoursLeft: 14 },
      GBP: { buy: 1920, sell: 1940, available: 98000, noteQuality: 'Cash / Wire', nfemHoursLeft: 8 },
      EUR: { buy: 1604, sell: 1620, available: 120000, noteQuality: 'Mixed Bills', nfemHoursLeft: 19 },
    },
  },
  {
    id: 'bdc_abbuffx',
    orgId: '11111111-1111-4111-8111-111111111102',
    name: 'Abbufx BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T2/LG/0042',
    tier: 'TIER_2',
    licensedState: 'Lagos',
    city: 'Lagos',
    address: '84 Allen Avenue, Ikeja, Lagos',
    distanceKm: 2.1,
    trustScore: 96,
    medianSettlementMins: 7,
    completedTrades: 842,
    rates: {
      USD: { buy: 1515, sell: 1524, available: 260000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 4.5 },
      GBP: { buy: 1924, sell: 1938, available: 75000, noteQuality: 'Polymer £50s', nfemHoursLeft: 3.0 },
      EUR: { buy: 1607, sell: 1621, available: 60000, noteQuality: 'Cash', nfemHoursLeft: 9.5 },
    },
  },
  {
    id: 'bdc_bergpoint',
    orgId: '11111111-1111-4111-8111-111111111107',
    name: 'Bergpoint BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T2/KN/0019',
    tier: 'TIER_2',
    licensedState: 'Kano',
    city: 'Kano',
    address: 'Murtala Mohammed Way, Kano',
    distanceKm: 4.8,
    trustScore: 94,
    medianSettlementMins: 12,
    completedTrades: 512,
    rates: {
      USD: { buy: 1512, sell: 1528, available: 175000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 7.5 },
      GBP: { buy: 1918, sell: 1942, available: 45000, noteQuality: 'Cash', nfemHoursLeft: 13 },
      EUR: { buy: 1602, sell: 1624, available: 40000, noteQuality: 'Cash', nfemHoursLeft: 15 },
    },
  },
];

export function normalizeNigerianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('234') && digits.length >= 13) return `+${digits.slice(0, 13)}`;
  if (digits.startsWith('0') && digits.length >= 11) return `+234${digits.slice(1, 11)}`;
  if (digits.length === 10 && /^[789]/.test(digits)) return `+234${digits}`;
  return `+${digits}`;
}

export interface ParsedFxIntent {
  side: 'BUY' | 'SELL';
  amount: number;
  currency: 'USD' | 'GBP' | 'EUR';
  purposeCode: string;
  purposeLabel: string;
  state: string;
  channel: 'CASH' | 'WIRE_DOM';
  rawText: string;
}

export function parseFxChatIntent(text: string, defaultState = 'Lagos'): ParsedFxIntent {
  const lower = text.toLowerCase();

  const side: 'BUY' | 'SELL' =
    /\b(sell|selling|offload|have|got|supply)\b/.test(lower) ? 'SELL' : 'BUY';

  let currency: 'USD' | 'GBP' | 'EUR' = 'USD';
  if (/£|\b(gbp|pound|pounds|sterling)\b/.test(lower)) currency = 'GBP';
  else if (/€|\b(eur|euro|euros)\b/.test(lower)) currency = 'EUR';

  // Parse amounts like $5k, 5,000, 2.5k, 10000
  let amount = 5000;
  const amountMatch = lower.match(/(?:\$|£|€|usd|gbp|eur)?\s*(\d+(?:[.,]\d+)?)\s*(k|m)?\b/);
  if (amountMatch) {
    const base = parseFloat(amountMatch[1].replace(/,/g, ''));
    const mult = amountMatch[2] === 'm' ? 1_000_000 : amountMatch[2] === 'k' ? 1_000 : 1;
    if (!Number.isNaN(base) && base > 0) {
      amount = Math.round(base * mult);
    }
  }

  let purposeCode = 'P01_SCHOOL_FEES';
  let purposeLabel = 'School Fees';
  if (/\b(med|hospital|clinic|doctor|health)\b/.test(lower)) {
    purposeCode = 'P02_MEDICAL';
    purposeLabel = 'Medical';
  } else if (/\b(pta|travel|ticket|flight|holiday)\b/.test(lower)) {
    purposeCode = 'P03_PTA';
    purposeLabel = 'PTA';
  } else if (/\b(bta|business|conference)\b/.test(lower)) {
    purposeCode = 'P04_BTA';
    purposeLabel = 'BTA';
  } else if (/\b(import|supplier|invoice|goods|container|sme)\b/.test(lower)) {
    purposeCode = 'P05_SME_IMPORT';
    purposeLabel = 'SME Import';
  } else if (/\b(upkeep|family|rent|support)\b/.test(lower)) {
    purposeCode = 'P06_UPKEEP';
    purposeLabel = 'Upkeep';
  }

  let state = defaultState;
  if (/\b(abuja|wuse|fct|maitama)\b/.test(lower)) state = 'FCT';
  else if (/\b(kano|sabon)\b/.test(lower)) state = 'Kano';
  else if (/\b(ph|port harcourt|rivers)\b/.test(lower)) state = 'Rivers';
  else if (/\b(lagos|ikeja|vi|victoria island|lekki|ikoyi|marina)\b/.test(lower)) state = 'Lagos';

  const channel: 'CASH' | 'WIRE_DOM' = /\b(wire|dom|domiciliary|transfer|swift)\b/.test(lower)
    ? 'WIRE_DOM'
    : 'CASH';

  return {
    side,
    amount,
    currency,
    purposeCode,
    purposeLabel,
    state,
    channel,
    rawText: text,
  };
}

export function matchLicensedBdcs(intent: ParsedFxIntent): LicensedBdcOffer[] {
  return LICENSED_BDC_OFFERS.filter(
    (bdc) => bdc.tier === 'TIER_1' || bdc.licensedState.toLowerCase() === intent.state.toLowerCase()
  ).sort((a, b) => {
    const rateA = a.rates[intent.currency]?.sell ?? 9999;
    const rateB = b.rates[intent.currency]?.sell ?? 9999;
    return intent.side === 'BUY' ? rateA - rateB : rateB - rateA;
  });
}

export function getComplianceRungLimits(rung: number) {
  switch (rung) {
    case 1:
      return { label: 'Rung 1 · Browser', maxTradeUsd: 0, dailyLimitUsd: 0, canExecute: false };
    case 2:
      return { label: 'Rung 2 · Phone Verified (Tools Only)', maxTradeUsd: 1000, dailyLimitUsd: 0, canExecute: false };
    case 3:
      return { label: 'Rung 3 · NIN/BVN Verified', maxTradeUsd: 5000, dailyLimitUsd: 20000, canExecute: true };
    case 4:
      return { label: 'Rung 4 · BDC Umbrella Partner', maxTradeUsd: 50000, dailyLimitUsd: 200000, canExecute: true };
    case 5:
    default:
      return { label: 'Rung 5 · CBN-Licensed BDC', maxTradeUsd: 1000000, dailyLimitUsd: 1000000, canExecute: true };
  }
}
