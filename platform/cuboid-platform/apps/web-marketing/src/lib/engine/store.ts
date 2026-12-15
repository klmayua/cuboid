import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type {
  AuditEvent,
  BdcInventoryLot,
  ClientRecord,
  DealRecord,
  FxCurrency,
  MarketRate,
  QuoteRecord,
  UmbrellaAgent,
} from './types';

interface LedgerState {
  deals: DealRecord[];
  usedNipSessionIds: string[];
  quotes: QuoteRecord[];
  clients: ClientRecord[];
  inventory: BdcInventoryLot[];
  rates: MarketRate[];
  umbrellaAgents: UmbrellaAgent[];
  auditLog: AuditEvent[];
}

const LEDGER_FILE = path.join(os.tmpdir(), 'cuboid-os-ledger-v2.json');

export function sha256Short(payload: string): string {
  return `sha256:${crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16)}`;
}

function buildSeedState(): LedgerState {
  const now = Date.now();
  const seedAudit: AuditEvent[] = [
    {
      id: 'evt-seed-1',
      timestamp: new Date(now - 3.5 * 3600_000).toISOString(),
      actor: 'Trurate Global BDC Ltd',
      action: 'RECEIPT_ISSUED',
      entityType: 'DEAL',
      entityId: 'deal-ng-9000',
      summary: 'FX delivered (£3,200 GBP) & CBN QR receipt RCP-CBN-2026-9000 signed',
      hash: sha256Short('deal-ng-9000:FX_DELIVERED_RECEIPT_ISSUED'),
    },
    {
      id: 'evt-seed-2',
      timestamp: new Date(now - 18 * 60_000).toISOString(),
      actor: 'Abbufx BDC Ltd',
      action: 'NIP_TRANCHE_CONFIRMED',
      entityType: 'DEAL',
      entityId: 'deal-ng-9001',
      summary: 'Tranche #1 ₦5,000,000 confirmed via GTBank NIP 00001326...19283746',
      hash: sha256Short('deal-ng-9001:trn-1'),
    },
  ];

  const deals: DealRecord[] = [
    {
      id: 'deal-ng-9001',
      receiptNo: 'RCP-CBN-2026-9001',
      brokerOrgId: '11111111-1111-4111-8111-111111111101',
      brokerName: 'Tunde Bakare (Rung 4)',
      bdcOrgId: '11111111-1111-4111-8111-111111111102',
      bdcName: 'Abbufx BDC Ltd',
      bdcLicenseNo: 'CBN/BDC/T2/LG/0042',
      bdcTier: 'TIER_2',
      side: 'BUY',
      currency: 'USD',
      amount: 5000,
      rate: 1524,
      totalNgn: 7620000,
      purposeCode: 'P01_SCHOOL_FEES',
      channel: 'CASH',
      customerName: 'Adebayo Ogunleye',
      customerPhone: '+2348035550911',
      customerBvn: '22345678910',
      customerTin: '10492837-0001',
      customerIdType: 'NIN',
      customerIdNumber: '64829103847',
      state: 'Lagos',
      status: 'NGN_PROOF_UPLOADED',
      tranches: [
        {
          id: 'trn-1',
          amountNgn: 5000000,
          nipSessionId: '000013261214102245000019283746',
          senderBank: 'GTBank',
          senderName: 'Adebayo Ogunleye',
          uploadedAt: new Date(now - 18 * 60_000).toISOString(),
          confirmedByBdc: true,
        },
      ],
      events: [
        {
          id: 'evt-9001-a',
          timestamp: new Date(now - 25 * 60_000).toISOString(),
          actor: 'Tunde Bakare',
          action: 'RATE_LOCKED',
          entityType: 'DEAL',
          entityId: 'deal-ng-9001',
          summary: 'Locked $5,000 USD @ ₦1,524 with Abbufx BDC Ltd (Lagos Tier 2)',
          hash: sha256Short('deal-ng-9001:lock'),
        },
        seedAudit[1],
      ],
      rateLockExpiresAt: new Date(now + 25 * 60_000).toISOString(),
      createdAt: new Date(now - 25 * 60_000).toISOString(),
      auditHash: sha256Short('RCP-CBN-2026-9001:7620000'),
    },
    {
      id: 'deal-ng-9000',
      receiptNo: 'RCP-CBN-2026-9000',
      brokerOrgId: '11111111-1111-4111-8111-111111111101',
      brokerName: 'Tunde Bakare (Rung 4)',
      bdcOrgId: '11111111-1111-4111-8111-111111111103',
      bdcName: 'Trurate Global BDC Ltd',
      bdcLicenseNo: 'CBN/BDC/T1/HQ/0002',
      bdcTier: 'TIER_1',
      side: 'BUY',
      currency: 'GBP',
      amount: 3200,
      rate: 1939,
      totalNgn: 6204800,
      purposeCode: 'P02_MEDICAL',
      channel: 'WIRE_DOM',
      customerName: 'Dr. Chioma Okafor',
      customerPhone: '+2348025550442',
      customerBvn: '22198765432',
      customerTin: '20481920-0001',
      customerIdType: 'PASSPORT',
      customerIdNumber: 'A50928174',
      state: 'Lagos',
      status: 'FX_DELIVERED_RECEIPT_ISSUED',
      tranches: [
        {
          id: 'trn-0',
          amountNgn: 6204800,
          nipSessionId: '000015261214091500000084726152',
          senderBank: 'Zenith Bank',
          senderName: 'Chioma Okafor',
          uploadedAt: new Date(now - 3 * 3600_000).toISOString(),
          confirmedByBdc: true,
        },
      ],
      events: [seedAudit[0]],
      rateLockExpiresAt: new Date(now - 2 * 3600_000).toISOString(),
      createdAt: new Date(now - 3.5 * 3600_000).toISOString(),
      completedAt: new Date(now - 2.8 * 3600_000).toISOString(),
      auditHash: sha256Short('RCP-CBN-2026-9000:6204800'),
    },
  ];

  const quotes: QuoteRecord[] = [
    {
      id: 'q-ng-2847',
      organizationId: '11111111-1111-4111-8111-111111111101',
      currency: 'USD',
      pair: 'USD/NGN',
      side: 'BUY',
      amount: 5000,
      baseRate: 1524,
      marginNgn: 5,
      quotedRate: 1529,
      totalNgn: 7645000,
      customerName: 'Adebayo Ogunleye',
      purposeCode: 'P01_SCHOOL_FEES',
      channel: 'CASH',
      status: 'LIVE',
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
      createdAt: new Date(now - 5 * 60_000).toISOString(),
    },
    {
      id: 'q-ng-2846',
      organizationId: '11111111-1111-4111-8111-111111111101',
      currency: 'GBP',
      pair: 'GBP/NGN',
      side: 'BUY',
      amount: 3200,
      baseRate: 1938,
      marginNgn: 4,
      quotedRate: 1942,
      totalNgn: 6214400,
      customerName: 'Dr. Chioma Okafor',
      purposeCode: 'P02_MEDICAL',
      channel: 'WIRE_DOM',
      status: 'CONVERTED',
      expiresAt: new Date(now - 45 * 60_000).toISOString(),
      createdAt: new Date(now - 65 * 60_000).toISOString(),
    },
  ];

  const clients: ClientRecord[] = [
    {
      id: 'cli-1',
      name: 'Adebayo Ogunleye',
      type: 'INDIVIDUAL',
      phone: '+2348035550911',
      state: 'Lagos',
      kycStatus: 'VERIFIED',
      bvnLast4: '8910',
      tin: '10492837-0001',
      preferredCurrency: 'USD',
      preferredChannel: 'CASH',
      lastQuotedRate: 1524,
      lifetimeVolumeUsd: 42500,
      dealsCount: 9,
      lastActiveAt: new Date(now - 25 * 60_000).toISOString(),
    },
    {
      id: 'cli-2',
      name: 'Dr. Chioma Okafor',
      type: 'INDIVIDUAL',
      phone: '+2348025550442',
      state: 'Lagos',
      kycStatus: 'VERIFIED',
      bvnLast4: '5432',
      tin: '20481920-0001',
      preferredCurrency: 'GBP',
      preferredChannel: 'WIRE_DOM',
      lastQuotedRate: 1939,
      lifetimeVolumeUsd: 28400,
      dealsCount: 6,
      lastActiveAt: new Date(now - 3 * 3600_000).toISOString(),
    },
    {
      id: 'cli-3',
      name: 'Mansa Logistics & Imports Ltd',
      type: 'SME',
      phone: '+2348095550773',
      state: 'Lagos',
      kycStatus: 'VERIFIED',
      bvnLast4: '3321',
      tin: '31094821-0001',
      preferredCurrency: 'USD',
      preferredChannel: 'WIRE_DOM',
      lastQuotedRate: 1525,
      lifetimeVolumeUsd: 185000,
      dealsCount: 14,
      lastActiveAt: new Date(now - 22 * 3600_000).toISOString(),
    },
    {
      id: 'cli-4',
      name: 'Kano Agro Commodities',
      type: 'CORPORATE',
      phone: '+2348065550318',
      state: 'Kano',
      kycStatus: 'PENDING_TIN',
      bvnLast4: '7740',
      preferredCurrency: 'EUR',
      preferredChannel: 'WIRE_DOM',
      lastQuotedRate: 1622,
      lifetimeVolumeUsd: 64000,
      dealsCount: 5,
      lastActiveAt: new Date(now - 48 * 3600_000).toISOString(),
    },
  ];

  const inventory: BdcInventoryLot[] = [
    {
      id: 'inv-usd-ikeja',
      bdcOrgId: '11111111-1111-4111-8111-111111111102',
      bdcName: 'Abbufx BDC Ltd',
      deskName: 'Allen Avenue Vault',
      city: 'Ikeja',
      state: 'Lagos',
      currency: 'USD',
      available: 245000,
      reserved: 18500,
      minimumThreshold: 35000,
      rate: 1524,
      nfemCostRate: 1392,
      channel: 'CASH',
      noteQuality: 'Mint $100 Bills',
      nfemAcquiredAt: new Date(now - 19.5 * 3600_000).toISOString(),
      nfemExpiresAt: new Date(now + 4.5 * 3600_000).toISOString(),
      batchRef: 'NFEM-2026-1215-A1',
    },
    {
      id: 'inv-gbp-vi',
      bdcOrgId: '11111111-1111-4111-8111-111111111102',
      bdcName: 'Abbufx BDC Ltd',
      deskName: 'Victoria Island Desk',
      city: 'Victoria Island',
      state: 'Lagos',
      currency: 'GBP',
      available: 72000,
      reserved: 8400,
      minimumThreshold: 15000,
      rate: 1938,
      nfemCostRate: 1780,
      channel: 'CASH',
      noteQuality: 'Polymer £50s',
      nfemAcquiredAt: new Date(now - 22.2 * 3600_000).toISOString(),
      nfemExpiresAt: new Date(now + 1.8 * 3600_000).toISOString(),
      batchRef: 'NFEM-2026-1215-B2',
    },
    {
      id: 'inv-eur-vi',
      bdcOrgId: '11111111-1111-4111-8111-111111111103',
      bdcName: 'Trurate Global BDC Ltd',
      deskName: 'VI Corporate Domiciliary',
      city: 'Victoria Island',
      state: 'Lagos',
      currency: 'EUR',
      available: 190000,
      reserved: 12000,
      minimumThreshold: 20000,
      rate: 1619,
      nfemCostRate: 1495,
      channel: 'WIRE_DOM',
      noteQuality: 'Domiciliary Wire',
      nfemAcquiredAt: new Date(now - 8 * 3600_000).toISOString(),
      nfemExpiresAt: new Date(now + 16 * 3600_000).toISOString(),
      batchRef: 'NFEM-2026-1215-C3',
    },
    {
      id: 'inv-usd-abuja',
      bdcOrgId: '11111111-1111-4111-8111-111111111106',
      bdcName: 'Dula Global BDC Ltd',
      deskName: 'Wuse Zone 4 Treasury',
      city: 'Abuja',
      state: 'FCT',
      currency: 'USD',
      available: 390000,
      reserved: 42000,
      minimumThreshold: 50000,
      rate: 1526,
      nfemCostRate: 1392,
      channel: 'WIRE_DOM',
      noteQuality: 'Domiciliary Wire',
      nfemAcquiredAt: new Date(now - 10 * 3600_000).toISOString(),
      nfemExpiresAt: new Date(now + 14 * 3600_000).toISOString(),
      batchRef: 'NFEM-2026-1215-D4',
    },
  ];

  const rates: MarketRate[] = [
    {
      currency: 'USD',
      pair: 'USD/NGN',
      nfemRef: 1392,
      buy: 1515,
      sell: 1524,
      wireSell: 1526,
      change24hPct: 0.42,
      spreadNgn: 9,
      updatedAt: new Date(now - 4 * 60_000).toISOString(),
      publishedBy: 'Abbufx BDC Ltd',
    },
    {
      currency: 'GBP',
      pair: 'GBP/NGN',
      nfemRef: 1780,
      buy: 1924,
      sell: 1938,
      wireSell: 1940,
      change24hPct: 0.18,
      spreadNgn: 14,
      updatedAt: new Date(now - 4 * 60_000).toISOString(),
      publishedBy: 'Trurate Global BDC Ltd',
    },
    {
      currency: 'EUR',
      pair: 'EUR/NGN',
      nfemRef: 1495,
      buy: 1607,
      sell: 1619,
      wireSell: 1621,
      change24hPct: -0.15,
      spreadNgn: 12,
      updatedAt: new Date(now - 7 * 60_000).toISOString(),
      publishedBy: 'Dula Global BDC Ltd',
    },
  ];

  const umbrellaAgents: UmbrellaAgent[] = [
    {
      id: 'agent-1',
      name: 'Tunde Bakare',
      phone: '+2348035550101',
      state: 'Lagos',
      rung: 4,
      sponsorBdc: 'Abbufx BDC Ltd',
      dailyUsedUsd: 18500,
      dailyCapUsd: 200000,
      status: 'ACTIVE',
      trades30d: 48,
    },
    {
      id: 'agent-2',
      name: 'Sadiq Abdullahi',
      phone: '+2348065550199',
      state: 'FCT',
      rung: 4,
      sponsorBdc: 'Dula Global BDC Ltd',
      dailyUsedUsd: 42000,
      dailyCapUsd: 200000,
      status: 'ACTIVE',
      trades30d: 63,
    },
    {
      id: 'agent-3',
      name: 'Ngozi Eze',
      phone: '+2348095550244',
      state: 'Rivers',
      rung: 3,
      sponsorBdc: 'Rivertide Exchange BDC Ltd',
      dailyUsedUsd: 4500,
      dailyCapUsd: 20000,
      status: 'PENDING_TIN',
      trades30d: 19,
    },
  ];

  return {
    deals,
    usedNipSessionIds: [
      '000013261214102245000019283746',
      '000015261214091500000084726152',
    ],
    quotes,
    clients,
    inventory,
    rates,
    umbrellaAgents,
    auditLog: seedAudit,
  };
}

let cachedLedger: LedgerState | null = null;

export function getLedger(): LedgerState {
  if (cachedLedger) return cachedLedger;
  try {
    if (fs.existsSync(LEDGER_FILE)) {
      const raw = fs.readFileSync(LEDGER_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LedgerState>;
      if (parsed && Array.isArray(parsed.deals) && Array.isArray(parsed.rates)) {
        cachedLedger = {
          ...buildSeedState(),
          ...parsed,
        };
        return cachedLedger;
      }
    }
  } catch {
    // fallback cleanly
  }
  cachedLedger = buildSeedState();
  return cachedLedger;
}

export function saveLedger(): void {
  if (!cachedLedger) return;
  try {
    fs.writeFileSync(LEDGER_FILE, JSON.stringify(cachedLedger), 'utf8');
  } catch {
    // non-fatal on read-only FS
  }
}

export function recordAudit(input: Omit<AuditEvent, 'id' | 'timestamp' | 'hash'>): AuditEvent {
  const ledger = getLedger();
  const timestamp = new Date().toISOString();
  const prevHash = ledger.auditLog[0]?.hash ?? 'genesis';
  const event: AuditEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    timestamp,
    ...input,
    hash: sha256Short(`${prevHash}|${timestamp}|${input.action}|${input.entityId}|${input.summary}`),
  };
  ledger.auditLog.unshift(event);
  if (ledger.auditLog.length > 100) ledger.auditLog.length = 100;
  saveLedger();
  return event;
}

export function createDealInLedger(input: {
  brokerOrgId: string;
  brokerName: string;
  bdcOrgId: string;
  bdcName: string;
  bdcLicenseNo: string;
  bdcTier: 'TIER_1' | 'TIER_2';
  side: 'BUY' | 'SELL';
  currency: FxCurrency;
  amount: number;
  rate: number;
  purposeCode: string;
  channel: 'CASH' | 'WIRE_DOM';
  customerName: string;
  customerPhone?: string;
  state: string;
}): DealRecord {
  const ledger = getLedger();
  const num = 9002 + ledger.deals.length;
  const id = `deal-ng-${num}`;
  const receiptNo = `RCP-CBN-2026-${num}`;
  const totalNgn = Math.round(input.amount * input.rate);
  const nowIso = new Date().toISOString();

  const lockEvent = recordAudit({
    actor: input.brokerName,
    action: 'RATE_LOCKED',
    entityType: 'DEAL',
    entityId: id,
    summary: `Locked ${input.side} ${input.amount.toLocaleString()} ${input.currency} @ ₦${input.rate.toLocaleString()} with ${input.bdcName}`,
  });

  const deal: DealRecord = {
    id,
    receiptNo,
    brokerOrgId: input.brokerOrgId,
    brokerName: input.brokerName,
    bdcOrgId: input.bdcOrgId,
    bdcName: input.bdcName,
    bdcLicenseNo: input.bdcLicenseNo,
    bdcTier: input.bdcTier,
    side: input.side,
    currency: input.currency,
    amount: input.amount,
    rate: input.rate,
    totalNgn,
    purposeCode: input.purposeCode,
    channel: input.channel,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    state: input.state,
    status: 'RATE_LOCKED',
    tranches: [],
    events: [lockEvent],
    rateLockExpiresAt: new Date(Date.now() + 20 * 60_000).toISOString(),
    createdAt: nowIso,
    auditHash: sha256Short(`${receiptNo}:${totalNgn}:${nowIso}`),
  };

  // Reserve FX inventory on matching BDC lot if present
  const lot = ledger.inventory.find(
    (l) => l.bdcOrgId === input.bdcOrgId && l.currency === input.currency && l.available >= input.amount
  );
  if (lot && input.side === 'BUY') {
    lot.available -= input.amount;
    lot.reserved += input.amount;
  }

  ledger.deals.unshift(deal);
  saveLedger();
  return deal;
}
