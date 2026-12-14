'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button } from '@cuboid/design-system';
import { useAuthStore, selectUser, selectBalanceMasked } from '@/features/auth';
import {
  Building,
  Clock,
  AlertTriangle,
  ArrowRight,
  DollarSign,
  Activity,
  Edit,
  ShieldCheck,
  Package,
} from 'lucide-react';

interface DeskStats {
  id: string;
  name: string;
  city: string;
  status: string;
  activeDeals: number;
  dailyVolume: number;
}

interface DailyStats {
  totalDeals: number;
  totalVolume: number;
  pendingSettlements: number;
  activeDesks: number;
}

interface TriageDeal {
  id: string;
  receiptNo: string;
  customerName: string;
  currency: string;
  amount: number;
  totalNgn: number;
  status: string;
}

export default function BdcDashboardPage() {
  const user = useAuthStore(selectUser);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const orgId = user?.orgId ?? '11111111-1111-4111-8111-111111111102';
  const [deskStats, setDeskStats] = useState<DeskStats[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null);
  const [deals, setDeals] = useState<TriageDeal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [deskRes, statsRes, dealsRes] = await Promise.all([
          fetch(`/api/bdc?organizationId=${orgId}&action=deskStats`).then((r) => r.json()),
          fetch(`/api/bdc?organizationId=${orgId}&action=dailyStats`).then((r) => r.json()),
          fetch('/api/deals').then((r) => r.json()),
        ]);

        if (deskRes.success) setDeskStats(deskRes.data ?? []);
        if (statsRes.success) setDailyStats(statsRes.data);
        if (dealsRes.success) setDeals(dealsRes.data ?? []);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [orgId]);

  const activeDeskCount = deskStats.filter((d) => d.status === 'OPEN').length;
  const totalVolume = dailyStats?.totalVolume ?? 0;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-xs text-[#5E8DFF]">
              {user?.bdcTier === 'TIER_1' ? 'CBN Tier 1 Nationwide' : 'CBN Tier 2 State Desk'}
            </span>
            <span className="text-xs font-mono text-[#7183A6]">
              {user?.bdcLicenseNumber ?? 'CBN/BDC/T2/LG/0042'} · {user?.state ?? 'Lagos'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-light text-white mb-1">
            BDC Operating System
          </h1>
          <p className="text-sm text-[#7183A6]">
            NFEM 24h inventory control, NIP escrow triage, and CBN FXBT compliance.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/bdc/compliance">
            <Button variant="primary" size="sm" leftIcon={<ShieldCheck className="w-4 h-4" />}>
              FXBT / goAML
            </Button>
          </Link>
          <Link href="/bdc/profile">
            <Button variant="secondary" size="sm" leftIcon={<Edit className="w-4 h-4" />}>
              Manage Desks
            </Button>
          </Link>
        </div>
      </div>

      {/* 24h NFEM Expiry Alert */}
      <div className="p-4 rounded-2xl bg-[#F5A524]/10 border border-[#F5A524]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-white">
              24-Hour NFEM Resale Clock Active
            </p>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Monitor expiring USD/GBP vault lots and broadcast wholesale quotes to Rung 4 brokers.
            </p>
          </div>
        </div>
        <Link href="/bdc/inventory" className="shrink-0">
          <Button variant="secondary" size="sm" leftIcon={<Package className="w-4 h-4" />}>
            Open Inventory Clock
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#7183A6]">Active Desks</span>
            <Building className="w-4 h-4 text-brand-light-trust" />
          </div>
          <p className="text-xl font-display text-white">{activeDeskCount}</p>
          <p className="text-xs text-[#7183A6] mt-2">{deskStats.length} total desks</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#7183A6]">Today&apos;s Volume</span>
            <DollarSign className="w-4 h-4 text-semantic-success" />
          </div>
          <p className="text-xl font-mono text-white">
            {balanceMasked
              ? '₦••••••••'
              : `₦${totalVolume.toLocaleString('en-NG', { minimumFractionDigits: 0 })}`}
          </p>
          <p className="text-xs text-[#7183A6] mt-2">NGN settled</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#7183A6]">Active Deals</span>
            <Activity className="w-4 h-4 text-semantic-info" />
          </div>
          <p className="text-xl font-display text-white">{dailyStats?.totalDeals ?? deals.length}</p>
          <p className="text-xs text-[#7183A6] mt-2">in pipeline</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#7183A6]">Pending Escrow</span>
            <Clock className="w-4 h-4 text-semantic-warning" />
          </div>
          <p className="text-xl font-display text-white">{dailyStats?.pendingSettlements ?? 1}</p>
          <p className="text-xs text-[#7183A6] mt-2">NIP verification</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card variant="glass" className="lg:col-span-2 p-4 md:p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-white">Broker Demand &amp; Light Escrow Triage</h2>
              <Link href="/bdc/deals" className="text-sm text-brand-light-trust hover:text-white transition-colors">
                All Deals
              </Link>
            </div>
            {deals.length === 0 ? (
              <p className="text-xs text-[#7183A6]">No active broker tickets.</p>
            ) : (
              <div className="space-y-2">
                {deals.slice(0, 4).map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/deals/${deal.id}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] transition-colors"
                  >
                    <div>
                      <p className="text-sm text-white font-medium">
                        {deal.customerName} ·{' '}
                        <span className="font-mono text-[#5E8DFF]">
                          {deal.amount.toLocaleString('en-US')} {deal.currency}
                        </span>
                      </p>
                      <p className="text-xs text-[#7183A6] font-mono">
                        {deal.receiptNo} · {deal.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                      <span className="font-mono hidden sm:inline">
                        {balanceMasked ? '₦••••••' : `₦${deal.totalNgn.toLocaleString('en-NG')}`}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#5E8DFF]" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-white">Desk Performance</h2>
              <Link href="/bdc/performance" className="text-sm text-brand-light-trust hover:text-white transition-colors">
                View All
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
                ))}
              </div>
            ) : deskStats.length === 0 ? (
              <div className="text-center py-8 text-[#7183A6]">
                <Building className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No desk data yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {deskStats.slice(0, 4).map((desk) => (
                  <div
                    key={desk.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-white/[0.04]"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          desk.status === 'OPEN' ? 'bg-semantic-success' : 'bg-[#7183A6]'
                        }`}
                      />
                      <div>
                        <p className="text-sm text-white font-medium">{desk.name}</p>
                        <p className="text-xs text-[#7183A6]">{desk.city}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-[#7183A6]">Deals</p>
                        <p className="text-sm font-mono text-white">{desk.activeDeals}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-[#7183A6]">Volume</p>
                        <p className="text-sm font-mono text-white">
                          {balanceMasked ? '••••' : desk.dailyVolume.toLocaleString('en-NG')}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card variant="glass" className="p-4 md:p-6">
          <h2 className="text-lg font-medium text-white mb-5">Quick Actions</h2>
          <div className="space-y-2">
            <Link
              href="/bdc/inventory"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">24h NFEM Inventory Clock</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
            <Link
              href="/bdc/compliance"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">FXBT CSV &amp; goAML XML</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
            <Link
              href="/bdc/rates"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">Publish Rate</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
            <Link
              href="/bdc/deals"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">Deal Desk</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
            <Link
              href="/bdc/settlements"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">Settlements</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
            <Link
              href="/trust"
              className="flex items-center justify-between p-3 min-h-[44px] rounded-xl bg-white/[0.04] hover:bg-white/[0.06] transition-colors"
            >
              <span className="text-sm text-white">5-Rung Compliance Ladder</span>
              <ArrowRight className="w-4 h-4 text-[#7183A6]" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
