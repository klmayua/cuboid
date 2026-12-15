import type { DemoPersona, FxCurrency, LicensedBdcOffer } from './types';

export const CBN_PURPOSE_CODES = [
  { code: 'P01_SCHOOL_FEES', label: 'School Fees / Tuition', short: 'School Fees' },
  { code: 'P02_MEDICAL', label: 'Medical / Health Travel', short: 'Medical' },
  { code: 'P03_PTA', label: 'Personal Travel Allowance (PTA)', short: 'PTA' },
  { code: 'P04_BTA', label: 'Business Travel Allowance (BTA)', short: 'BTA' },
  { code: 'P05_SME_IMPORT', label: 'SME Merchandise / Supplier', short: 'SME Import' },
  { code: 'P06_UPKEEP', label: 'Family Upkeep / Remittance', short: 'Upkeep' },
] as const;

export const NIGERIAN_STATES = ['Lagos', 'FCT', 'Kano', 'Rivers', 'Oyo'] as const;

export const NIGERIAN_BANKS = [
  'GTBank',
  'Zenith Bank',
  'Access Bank',
  'UBA',
  'First Bank',
  'Providus Bank',
  'Stanbic IBTC',
  'Fidelity Bank',
  'Kuda MFB',
  'OPay / Moniepoint',
] as const;

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    orgId: '11111111-1111-4111-8111-111111111101',
    role: 'BROKER',
    title: 'Broker / Agent OS',
    shortTitle: 'Broker',
    name: 'Tunde Bakare',
    email: 'demo+broker@cuboid.app',
    phone: '+2348035550101',
    password: 'Cuboid@2026',
    redirectTo: '/app/trade',
    accent: '#5E8DFF',
    description: 'Chat-to-trade, WhatsApp quotes & client book (Rung 4)',
    complianceRung: 4,
    state: 'Lagos',
    partnerBdcId: '11111111-1111-4111-8111-111111111102',
    partnerBdcName: 'Abbufx BDC Ltd (CBN Tier 2)',
    bdcLicenseNumber: 'CBN/BDC/T2/LG/0042',
    bdcTier: 'TIER_2',
    dailyLimitUsd: 200000,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    orgId: '11111111-1111-4111-8111-111111111102',
    role: 'BDC_OPERATOR',
    title: 'Licensed BDC Tower',
    shortTitle: 'BDC Tower',
    name: 'Alhaji Musa Ibrahim',
    email: 'demo+bdc@cuboid.app',
    phone: '+2348035550102',
    password: 'Cuboid@2026',
    redirectTo: '/app/bdc',
    accent: '#17C964',
    description: '24h NFEM stock clock, rate publishing & FXBT/goAML',
    complianceRung: 5,
    state: 'Lagos',
    partnerBdcId: '11111111-1111-4111-8111-111111111102',
    partnerBdcName: 'Abbufx BDC Ltd',
    bdcLicenseNumber: 'CBN/BDC/T2/LG/0042',
    bdcTier: 'TIER_2',
    dailyLimitUsd: 1000000,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    orgId: '11111111-1111-4111-8111-111111111103',
    role: 'TREASURY',
    title: 'Tier 1 Treasury Desk',
    shortTitle: 'Treasury',
    name: 'Chinedu Eze',
    email: 'demo+treasury@cuboid.app',
    phone: '+2348035550103',
    password: 'Cuboid@2026',
    redirectTo: '/app/bdc',
    accent: '#F5A524',
    description: 'Nationwide Tier 1 liquidity & multi-state rebalancing',
    complianceRung: 5,
    state: 'Lagos',
    partnerBdcId: '11111111-1111-4111-8111-111111111103',
    partnerBdcName: 'Trurate Global BDC Ltd (Tier 1)',
    bdcLicenseNumber: 'CBN/BDC/T1/HQ/0002',
    bdcTier: 'TIER_1',
    dailyLimitUsd: 5000000,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    orgId: '11111111-1111-4111-8111-111111111104',
    role: 'USER',
    title: 'End Customer',
    shortTitle: 'Customer',
    name: 'Adebayo Ogunleye',
    email: 'demo+customer@cuboid.app',
    phone: '+2348035550104',
    password: 'Cuboid@2026',
    redirectTo: '/app/customer',
    accent: '#00B8D9',
    description: 'Verify quotes, upload NIP proof & scan CBN QR receipts',
    complianceRung: 3,
    state: 'Lagos',
    dailyLimitUsd: 20000,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    orgId: '11111111-1111-4111-8111-111111111105',
    role: 'ADMIN',
    title: 'Compliance & Ops',
    shortTitle: 'Compliance',
    name: 'Amina Bello',
    email: 'demo+ops@cuboid.app',
    phone: '+2348035550105',
    password: 'Cuboid@2026',
    redirectTo: '/app/compliance',
    accent: '#F31260',
    description: 'CBN FXBT CSV, NFIU goAML XML & umbrella oversight',
    complianceRung: 5,
    state: 'FCT',
    bdcLicenseNumber: 'CBN/SUP/COMP/2026',
    bdcTier: 'TIER_1',
    dailyLimitUsd: 5000000,
  },
];

export const LICENSED_BDC_OFFERS: LicensedBdcOffer[] = [
  {
    id: 'bdc_trurate',
    orgId: '11111111-1111-4111-8111-111111111103',
    name: 'Trurate Global BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T1/HQ/0002',
    tier: 'TIER_1',
    licensedState: 'NATIONWIDE',
    city: 'Lagos / Abuja / Kano',
    address: '14 Adeola Odeku St, Victoria Island, Lagos',
    distanceKm: 1.4,
    trustScore: 98,
    medianSettlementMins: 8,
    completedTrades: 1420,
    branchesUsed: 11,
    branchesCap: null,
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
    address: 'Plot 418 Ademola Adetokunbo, Wuse Zone 4, FCT',
    distanceKm: 3.2,
    trustScore: 97,
    medianSettlementMins: 10,
    completedTrades: 1185,
    branchesUsed: 9,
    branchesCap: null,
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
    branchesUsed: 2,
    branchesCap: 3,
    rates: {
      USD: { buy: 1515, sell: 1524, available: 260000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 4.5 },
      GBP: { buy: 1924, sell: 1938, available: 75000, noteQuality: 'Polymer £50s', nfemHoursLeft: 1.8 },
      EUR: { buy: 1607, sell: 1621, available: 60000, noteQuality: 'Vault Cash', nfemHoursLeft: 9.5 },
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
    address: '27 Murtala Mohammed Way, Kano',
    distanceKm: 4.8,
    trustScore: 94,
    medianSettlementMins: 12,
    completedTrades: 512,
    branchesUsed: 2,
    branchesCap: 3,
    rates: {
      USD: { buy: 1512, sell: 1528, available: 175000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 7.5 },
      GBP: { buy: 1918, sell: 1942, available: 45000, noteQuality: 'Cash', nfemHoursLeft: 13 },
      EUR: { buy: 1602, sell: 1624, available: 40000, noteQuality: 'Cash', nfemHoursLeft: 15 },
    },
  },
  {
    id: 'bdc_rivertide',
    orgId: '11111111-1111-4111-8111-111111111108',
    name: 'Rivertide Exchange BDC Ltd',
    cbnLicenseNo: 'CBN/BDC/T2/RV/0031',
    tier: 'TIER_2',
    licensedState: 'Rivers',
    city: 'Port Harcourt',
    address: '112 Olu Obasanjo Rd, GRA Phase 2, Port Harcourt',
    distanceKm: 2.9,
    trustScore: 95,
    medianSettlementMins: 9,
    completedTrades: 634,
    branchesUsed: 3,
    branchesCap: 3,
    rates: {
      USD: { buy: 1514, sell: 1526, available: 210000, noteQuality: 'Mint $100 Bills', nfemHoursLeft: 5.2 },
      GBP: { buy: 1921, sell: 1941, available: 62000, noteQuality: 'Polymer £50s', nfemHoursLeft: 10.5 },
      EUR: { buy: 1606, sell: 1622, available: 55000, noteQuality: 'Domiciliary Wire', nfemHoursLeft: 17 },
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
  currency: FxCurrency;
  purposeCode: string;
  purposeLabel: string;
  state: string;
  channel: 'CASH' | 'WIRE_DOM';
  rawText: string;
}

export function parseFxChatIntent(text: string, defaultState = 'Lagos'): ParsedFxIntent {
  const lower = text.toLowerCase();
  const side: 'BUY' | 'SELL' = /\b(sell|selling|offload|have|got|supply)\b/.test(lower)
    ? 'SELL'
    : 'BUY';

  let currency: FxCurrency = 'USD';
  if (/£|\b(gbp|pound|pounds|sterling)\b/.test(lower)) currency = 'GBP';
  else if (/€|\b(eur|euro|euros)\b/.test(lower)) currency = 'EUR';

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
  else if (/\b(ph|port harcourt|rivers|gra)\b/.test(lower)) state = 'Rivers';
  else if (/\b(ibadan|oyo)\b/.test(lower)) state = 'Oyo';
  else if (/\b(lagos|ikeja|vi|victoria island|lekki|ikoyi|marina|allen)\b/.test(lower)) {
    state = 'Lagos';
  }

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
      return {
        label: 'Rung 2 · Phone Verified (Tools Only)',
        maxTradeUsd: 1000,
        dailyLimitUsd: 0,
        canExecute: false,
      };
    case 3:
      return {
        label: 'Rung 3 · NIN/BVN Verified',
        maxTradeUsd: 5000,
        dailyLimitUsd: 20000,
        canExecute: true,
      };
    case 4:
      return {
        label: 'Rung 4 · BDC Umbrella Partner',
        maxTradeUsd: 50000,
        dailyLimitUsd: 200000,
        canExecute: true,
      };
    case 5:
    default:
      return {
        label: 'Rung 5 · CBN-Licensed BDC',
        maxTradeUsd: 1000000,
        dailyLimitUsd: 1000000,
        canExecute: true,
      };
  }
}
