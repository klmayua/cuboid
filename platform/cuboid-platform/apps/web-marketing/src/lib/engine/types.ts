export type UserRole = 'BROKER' | 'BDC_OPERATOR' | 'TREASURY' | 'USER' | 'ADMIN';

export type FxCurrency = 'USD' | 'GBP' | 'EUR';

export type LightEscrowState =
  | 'RATE_LOCKED'
  | 'NGN_PROOF_UPLOADED'
  | 'NGN_CONFIRMED_BY_BDC'
  | 'FX_DELIVERED_RECEIPT_ISSUED'
  | 'DISPUTED';

export interface DemoPersona {
  id: string;
  orgId: string;
  role: UserRole;
  title: string;
  shortTitle: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  redirectTo: string;
  accent: string;
  description: string;
  complianceRung: 1 | 2 | 3 | 4 | 5;
  state: string;
  partnerBdcId?: string;
  partnerBdcName?: string;
  bdcLicenseNumber?: string;
  bdcTier?: 'TIER_1' | 'TIER_2';
  dailyLimitUsd: number;
}

export interface SettlementTranche {
  id: string;
  amountNgn: number;
  nipSessionId: string;
  senderBank: string;
  senderName: string;
  uploadedAt: string;
  confirmedByBdc: boolean;
  thirdPartyWarning?: boolean;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  entityType: 'DEAL' | 'QUOTE' | 'INVENTORY' | 'RATE' | 'CLIENT' | 'KYC' | 'AUTH';
  entityId: string;
  summary: string;
  hash: string;
}

export interface DealRecord {
  id: string;
  receiptNo: string;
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
  events: AuditEvent[];
  rateLockExpiresAt: string;
  createdAt: string;
  completedAt?: string;
  auditHash: string;
}

export interface QuoteRecord {
  id: string;
  organizationId: string;
  currency: FxCurrency;
  pair: string;
  side: 'BUY' | 'SELL';
  amount: number;
  baseRate: number;
  marginNgn: number;
  quotedRate: number;
  totalNgn: number;
  customerName: string;
  purposeCode: string;
  channel: 'CASH' | 'WIRE_DOM';
  status: 'LIVE' | 'CONVERTED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  type: 'INDIVIDUAL' | 'SME' | 'CORPORATE';
  phone: string;
  state: string;
  kycStatus: 'VERIFIED' | 'PENDING_BVN' | 'PENDING_TIN';
  bvnLast4?: string;
  tin?: string;
  preferredCurrency: FxCurrency;
  preferredChannel: 'CASH' | 'WIRE_DOM';
  lastQuotedRate: number;
  lifetimeVolumeUsd: number;
  dealsCount: number;
  lastActiveAt: string;
}

export interface BdcInventoryLot {
  id: string;
  bdcOrgId: string;
  bdcName: string;
  deskName: string;
  city: string;
  state: string;
  currency: FxCurrency;
  available: number;
  reserved: number;
  minimumThreshold: number;
  rate: number;
  nfemCostRate: number;
  channel: 'CASH' | 'WIRE_DOM';
  noteQuality: string;
  nfemAcquiredAt: string;
  nfemExpiresAt: string;
  batchRef: string;
}

export interface MarketRate {
  currency: FxCurrency;
  pair: string;
  nfemRef: number;
  buy: number;
  sell: number;
  wireSell: number;
  change24hPct: number;
  spreadNgn: number;
  updatedAt: string;
  publishedBy: string;
}

export interface LicensedBdcOffer {
  id: string;
  orgId: string;
  name: string;
  cbnLicenseNo: string;
  tier: 'TIER_1' | 'TIER_2';
  licensedState: string;
  city: string;
  address: string;
  distanceKm: number;
  trustScore: number;
  medianSettlementMins: number;
  completedTrades: number;
  branchesUsed: number;
  branchesCap: number | null;
  rates: Record<
    FxCurrency,
    { buy: number; sell: number; available: number; noteQuality: string; nfemHoursLeft: number }
  >;
}

export interface UmbrellaAgent {
  id: string;
  name: string;
  phone: string;
  state: string;
  rung: 3 | 4;
  sponsorBdc: string;
  dailyUsedUsd: number;
  dailyCapUsd: number;
  status: 'ACTIVE' | 'PENDING_TIN';
  trades30d: number;
}
