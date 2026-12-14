import fs from 'fs';
import os from 'os';
import path from 'path';

export type LightEscrowState =
  | 'RATE_LOCKED'
  | 'NGN_PROOF_UPLOADED'
  | 'NGN_CONFIRMED_BY_BDC'
  | 'FX_DELIVERED_RECEIPT_ISSUED'
  | 'DISPUTED';

export interface SettlementTranche {
  id: string;
  amountNgn: number;
  nipSessionId: string;
  senderBank: string;
  senderName: string;
  uploadedAt: string;
  confirmedByBdc: boolean;
}

export interface DealRecord {
  id: string;
  receiptNo: string;
  brokerOrgId: string;
  brokerActorId: string;
  bdcOrgId: string;
  bdcName: string;
  bdcLicenseNo: string;
  bdcTier: 'TIER_1' | 'TIER_2';
  side: 'BUY' | 'SELL';
  currency: 'USD' | 'GBP' | 'EUR';
  amount: number;
  rate: number;
  totalNgn: number;
  purposeCode: string;
  channel: 'CASH' | 'WIRE_DOM';
  customerName: string;
  customerPhone?: string;
  customerBvn?: string;
  customerTin?: string;
  customerIdType?: 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE';
  customerIdNumber?: string;
  state: string;
  status: LightEscrowState;
  tranches: SettlementTranche[];
  rateLockExpiresAt: string;
  createdAt: string;
  completedAt?: string;
  auditHash: string;
}

const STORE_FILE = path.join(os.tmpdir(), 'cuboid-demo-deals-v1.json');

const SEED_NIP_IDS = ['000013261214102245000019283746', '000015261214091500000084726152'];

const SEED_DEALS: DealRecord[] = [
  {
    id: 'deal-ng-9001',
    receiptNo: 'RCP-CBN-2026-9001',
    brokerOrgId: '11111111-1111-4111-8111-111111111101',
    brokerActorId: '22222222-2222-4222-8222-222222222201',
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
        uploadedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
        confirmedByBdc: true,
      },
    ],
    rateLockExpiresAt: new Date(Date.now() + 25 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    auditHash: 'sha256:9f84b2c1a04e7d2f',
  },
  {
    id: 'deal-ng-9000',
    receiptNo: 'RCP-CBN-2026-9000',
    brokerOrgId: '11111111-1111-4111-8111-111111111101',
    brokerActorId: '22222222-2222-4222-8222-222222222201',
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
        uploadedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
        confirmedByBdc: true,
      },
    ],
    rateLockExpiresAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
    completedAt: new Date(Date.now() - 2.8 * 3600 * 1000).toISOString(),
    auditHash: 'sha256:4a12e8b7d39c1f08',
  },
];

let memoryDeals: DealRecord[] = [...SEED_DEALS];
const memoryNipIds = new Set<string>(SEED_NIP_IDS);
let hydratedFromDisk = false;

function hydrateFromDisk() {
  if (hydratedFromDisk) return;
  hydratedFromDisk = true;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as { deals?: DealRecord[]; usedNipSessionIds?: string[] };
      if (Array.isArray(parsed.deals) && parsed.deals.length > 0) {
        memoryDeals = parsed.deals;
      }
      if (Array.isArray(parsed.usedNipSessionIds)) {
        parsed.usedNipSessionIds.forEach((id) => memoryNipIds.add(id));
      }
    }
  } catch {
    // Fallback cleanly to in-memory seed
  }
}

export function persistDealStore(): void {
  try {
    fs.writeFileSync(
      STORE_FILE,
      JSON.stringify({
        deals: memoryDeals,
        usedNipSessionIds: Array.from(memoryNipIds),
      }),
      'utf8'
    );
  } catch {
    // Non-fatal in read-only runtimes
  }
}

export function getDealStore(): DealRecord[] {
  hydrateFromDisk();
  return memoryDeals;
}

export function getDealById(id: string): DealRecord | undefined {
  hydrateFromDisk();
  return memoryDeals.find((d) => d.id === id);
}

export function createDealRecord(input: {
  brokerOrgId: string;
  brokerActorId: string;
  bdcOrgId: string;
  bdcName: string;
  bdcLicenseNo: string;
  bdcTier: 'TIER_1' | 'TIER_2';
  side: 'BUY' | 'SELL';
  currency: 'USD' | 'GBP' | 'EUR';
  amount: number;
  rate: number;
  purposeCode: string;
  channel: 'CASH' | 'WIRE_DOM';
  customerName: string;
  customerPhone?: string;
  state: string;
}): DealRecord {
  hydrateFromDisk();
  const num = 9002 + memoryDeals.length;
  const deal: DealRecord = {
    id: `deal-ng-${num}`,
    receiptNo: `RCP-CBN-2026-${num}`,
    brokerOrgId: input.brokerOrgId,
    brokerActorId: input.brokerActorId,
    bdcOrgId: input.bdcOrgId,
    bdcName: input.bdcName,
    bdcLicenseNo: input.bdcLicenseNo,
    bdcTier: input.bdcTier,
    side: input.side,
    currency: input.currency,
    amount: input.amount,
    rate: input.rate,
    totalNgn: Math.round(input.amount * input.rate),
    purposeCode: input.purposeCode,
    channel: input.channel,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    state: input.state,
    status: 'RATE_LOCKED',
    tranches: [],
    rateLockExpiresAt: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
    createdAt: new Date().toISOString(),
    auditHash: `sha256:${Math.random().toString(16).slice(2, 18)}`,
  };
  memoryDeals.unshift(deal);
  persistDealStore();
  return deal;
}

export function isNipSessionIdUsed(sessionId: string): boolean {
  hydrateFromDisk();
  return memoryNipIds.has(sessionId.trim());
}

export function registerNipSessionId(sessionId: string): void {
  hydrateFromDisk();
  memoryNipIds.add(sessionId.trim());
  persistDealStore();
}
