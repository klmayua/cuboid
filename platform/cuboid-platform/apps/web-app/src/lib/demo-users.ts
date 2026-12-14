import type { UserRole } from '@/features/auth';

export interface DemoUser {
  id: string;
  orgId: string;
  role: UserRole;
  title: string;
  email: string;
  phone: string;
  password: string;
  redirectTo: string;
  accent: string;
  description: string;
  icon: string;
  complianceRung: 1 | 2 | 3 | 4 | 5;
  state: string;
  partnerBdcId?: string;
  partnerBdcName?: string;
  bdcLicenseNumber?: string;
  bdcTier?: 'TIER_1' | 'TIER_2';
  dailyLimitUsd: number;
}

export const DEMO_USERS: DemoUser[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    orgId: '11111111-1111-4111-8111-111111111101',
    role: 'BROKER',
    title: 'Broker / Agent OS',
    email: 'demo+broker@cuboid.app',
    phone: '+2348035550101',
    password: 'Cuboid@2026',
    redirectTo: '/trade',
    accent: '#5E8DFF',
    description: 'Chat-to-trade, WhatsApp quotes & CRM (Rung 4)',
    icon: 'Briefcase',
    complianceRung: 4,
    state: 'Lagos',
    partnerBdcId: '11111111-1111-4111-8111-111111111102',
    partnerBdcName: 'Abbufx BDC Ltd (CBN Tier 2)',
    dailyLimitUsd: 200000,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    orgId: '11111111-1111-4111-8111-111111111102',
    role: 'BDC_OPERATOR',
    title: 'Licensed BDC Tower',
    email: 'demo+bdc@cuboid.app',
    phone: '+2348035550102',
    password: 'Cuboid@2026',
    redirectTo: '/bdc',
    accent: '#17C964',
    description: '24h NFEM stock, broker feed & FXBT/goAML',
    icon: 'Building2',
    complianceRung: 5,
    state: 'Lagos',
    bdcLicenseNumber: 'CBN/BDC/T2/LG/0042',
    bdcTier: 'TIER_2',
    dailyLimitUsd: 1000000,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    orgId: '11111111-1111-4111-8111-111111111103',
    role: 'TREASURY',
    title: 'Tier 1 Treasury Desk',
    email: 'demo+treasury@cuboid.app',
    phone: '+2348035550103',
    password: 'Cuboid@2026',
    redirectTo: '/treasury',
    accent: '#F5A524',
    description: 'Multi-state liquidity & inter-BDC balancing',
    icon: 'Landmark',
    complianceRung: 5,
    state: 'Lagos',
    bdcLicenseNumber: 'CBN/BDC/T1/HQ/0002',
    bdcTier: 'TIER_1',
    dailyLimitUsd: 5000000,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    orgId: '11111111-1111-4111-8111-111111111104',
    role: 'USER',
    title: 'End Customer',
    email: 'demo+customer@cuboid.app',
    phone: '+2348035550104',
    password: 'Cuboid@2026',
    redirectTo: '/app',
    accent: '#00B8D9',
    description: 'Verify quotes, upload Naira proof & QR receipts',
    icon: 'Wallet',
    complianceRung: 3,
    state: 'Lagos',
    dailyLimitUsd: 20000,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    orgId: '11111111-1111-4111-8111-111111111105',
    role: 'ADMIN',
    title: 'Compliance & Ops',
    email: 'demo+ops@cuboid.app',
    phone: '+2348035550105',
    password: 'Cuboid@2026',
    redirectTo: '/ops',
    accent: '#F31260',
    description: 'Monitor KYB, WhatsApp intake & disputes',
    icon: 'ShieldCheck',
    complianceRung: 5,
    state: 'FCT',
    dailyLimitUsd: 5000000,
  },
];
