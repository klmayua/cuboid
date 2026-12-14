'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button } from '@cuboid/design-system';
import { useAuthStore, selectUser, selectBalanceMasked } from '@/features/auth';
import {
  Package,
  AlertTriangle,
  Clock,
  ArrowRight,
  RefreshCw,
  Building2,
  Banknote,
  Globe,
} from 'lucide-react';

interface InventoryItem {
  id: string;
  currency: string;
  available: number;
  reserved: number;
  minimumThreshold: number;
  lowInventoryAlert?: boolean;
  rate?: number;
  channel?: 'CASH' | 'WIRE_DOM';
  noteQuality?: string;
  nfemAcquiredAt?: string;
  nfemExpiresAt?: string;
  desk?: {
    name: string;
    city: string;
  };
}

function getHoursRemaining(expiresAt?: string): number {
  if (!expiresAt) return 18;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.round((diffMs / 3_600_000) * 10) / 10);
}

function getExpiryStyle(hoursLeft: number) {
  if (hoursLeft <= 2) {
    return {
      label: 'CRITICAL < 2H',
      barColor: 'bg-[#F31260]',
      badgeClass: 'bg-[#F31260]/15 text-[#F31260] border-[#F31260]/30',
    };
  }
  if (hoursLeft <= 6) {
    return {
      label: 'EXPIRING < 6H',
      barColor: 'bg-[#F5A524]',
      badgeClass: 'bg-[#F5A524]/15 text-[#F5A524] border-[#F5A524]/30',
    };
  }
  return {
    label: 'SAFE WINDOW',
    barColor: 'bg-[#17C964]',
    badgeClass: 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/30',
  };
}

export default function BdcInventoryPage() {
  const user = useAuthStore(selectUser);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const orgId = user?.orgId ?? '11111111-1111-4111-8111-111111111102';
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadInventory() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/bdc?organizationId=${orgId}&action=inventory`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        setInventory(json.data);
      } else {
        setInventory([
          {
            id: 'inv-fallback-usd',
            currency: 'USD',
            available: 245000,
            reserved: 18500,
            minimumThreshold: 35000,
            rate: 1524,
            channel: 'CASH',
            noteQuality: 'Mint $100 Bills',
            nfemExpiresAt: new Date(Date.now() + 4.5 * 3600_000).toISOString(),
            desk: { name: 'Ikeja Allen Avenue Desk', city: 'Lagos' },
          },
          {
            id: 'inv-fallback-gbp',
            currency: 'GBP',
            available: 72000,
            reserved: 8400,
            minimumThreshold: 15000,
            rate: 1938,
            channel: 'CASH',
            noteQuality: 'Polymer £50s',
            nfemExpiresAt: new Date(Date.now() + 1.8 * 3600_000).toISOString(),
            desk: { name: 'Victoria Island Desk', city: 'Lagos' },
          },
          {
            id: 'inv-fallback-eur',
            currency: 'EUR',
            available: 118000,
            reserved: 12000,
            minimumThreshold: 20000,
            rate: 1620,
            channel: 'WIRE_DOM',
            noteQuality: 'Domiciliary Wire',
            nfemExpiresAt: new Date(Date.now() + 15.5 * 3600_000).toISOString(),
            desk: { name: 'Victoria Island Desk', city: 'Lagos' },
          },
        ]);
      }
    } catch {
      // keep existing items on transient network issue
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadInventory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const urgentItems = inventory.filter((i) => getHoursRemaining(i.nfemExpiresAt) <= 6);
  const cashCount = inventory.filter((i) => (i.channel ?? 'CASH') === 'CASH').length;
  const wireCount = inventory.filter((i) => i.channel === 'WIRE_DOM').length;
  const bdcTier = user?.bdcTier ?? 'TIER_2';

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-xs text-[#5E8DFF]">
              <Building2 className="w-3.5 h-3.5" />
              {bdcTier === 'TIER_1'
                ? 'Tier 1 Nationwide · Unlimited Branches'
                : 'Tier 2 State License · 2 / 3 Branch Cap'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/[0.06] text-xs font-mono text-[#CBD5E1]">
              {user?.bdcLicenseNumber ?? 'CBN/BDC/T2/LG/0042'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-light text-white">
            NFEM 24-Hour Inventory Clock
          </h1>
          <p className="text-sm text-[#7183A6] mt-1">
            CBN mandates NFEM-sourced FX be sold within 24 hours. Monitor expiry countdowns &amp; rebalance liquidity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadInventory}
            disabled={refreshing}
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            Refresh Stock
          </Button>
          <Link href="/trade">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Liquidate / Trade
            </Button>
          </Link>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Active Pools</p>
          <p className="text-xl font-display text-white mt-1">{inventory.length}</p>
          <p className="text-xs text-[#7183A6] mt-1">Across licensed desks</p>
        </Card>
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Channel Split</p>
          <p className="text-xl font-display text-white mt-1">
            {cashCount} Cash · {wireCount} Wire
          </p>
          <p className="text-xs text-[#00B8D9] mt-1">Vault vs Domiciliary</p>
        </Card>
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">&lt; 6h NFEM Expiry</p>
          <p
            className={`text-xl font-display mt-1 ${
              urgentItems.length > 0 ? 'text-[#F5A524]' : 'text-[#17C964]'
            }`}
          >
            {urgentItems.length} Lots
          </p>
          <p className="text-xs text-[#7183A6] mt-1">Priority wholesale clearance</p>
        </Card>
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Compliance Target</p>
          <p className="text-xl font-display text-[#17C964] mt-1">24h Resale</p>
          <p className="text-xs text-[#7183A6] mt-1">Max ±1.5% spread cap</p>
        </Card>
      </div>

      {urgentItems.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#F5A524]/10 border border-[#F5A524]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-white">
                {urgentItems.length} NFEM batch{urgentItems.length > 1 ? 'es' : ''} approaching 24-hour resale deadline
              </p>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                Broadcast discounted wholesale quotes to Rung 4 broker partners or inter-BDC desks before lock expiry.
              </p>
            </div>
          </div>
          <Link href="/quotes" className="shrink-0">
            <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Broadcast Quote
            </Button>
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {inventory.map((item) => {
            const hoursLeft = getHoursRemaining(item.nfemExpiresAt);
            const pctLeft = Math.min(100, Math.max(4, Math.round((hoursLeft / 24) * 100)));
            const expiry = getExpiryStyle(hoursLeft);
            const isLow = item.lowInventoryAlert || item.available < item.minimumThreshold;

            return (
              <Card key={item.id} variant="glass" className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#0A2A66]/60 border border-[#5E8DFF]/30 flex items-center justify-center">
                        <Package className="w-5 h-5 text-[#5E8DFF]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-display font-medium text-white">
                            {item.currency}
                          </h2>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] text-[#CBD5E1]">
                            {item.channel === 'WIRE_DOM' ? (
                              <Globe className="w-3 h-3 text-[#00B8D9]" />
                            ) : (
                              <Banknote className="w-3 h-3 text-[#17C964]" />
                            )}
                            {item.channel === 'WIRE_DOM' ? 'Dom Wire' : 'Vault Cash'}
                          </span>
                        </div>
                        <p className="text-xs text-[#7183A6]">
                          {item.desk?.name ?? 'Lagos Desk'} · {item.noteQuality ?? 'Mint Notes'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-mono ${expiry.badgeClass}`}
                    >
                      {hoursLeft}h left
                    </span>
                  </div>

                  {/* Balances */}
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#05070D]/70 border border-white/[0.06]">
                    <div>
                      <p className="text-[11px] text-[#7183A6]">Available</p>
                      <p className="text-base font-mono text-white font-medium mt-0.5">
                        {balanceMasked
                          ? '••••••'
                          : `${item.available.toLocaleString('en-US')} ${item.currency}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#7183A6]">Escrow Reserved</p>
                      <p className="text-base font-mono text-[#00B8D9] mt-0.5">
                        {balanceMasked
                          ? '••••'
                          : `${item.reserved.toLocaleString('en-US')} ${item.currency}`}
                      </p>
                    </div>
                  </div>

                  {/* 24h NFEM Countdown Bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="inline-flex items-center gap-1 text-[#7183A6]">
                        <Clock className="w-3.5 h-3.5" /> 24h NFEM Resale Window
                      </span>
                      <span className="font-mono text-[11px] text-white">{expiry.label}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${expiry.barColor}`}
                        style={{ width: `${pctLeft}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.06] text-xs">
                  <span className={isLow ? 'text-[#F31260]' : 'text-[#7183A6]'}>
                    {isLow
                      ? 'Below min threshold'
                      : `Rate: ₦${(item.rate ?? 1524).toLocaleString('en-NG')}`}
                  </span>
                  <Link
                    href={`/quotes?amount=5000&currency=${item.currency}&rate=${item.rate ?? 1524}`}
                    className="inline-flex items-center gap-1 text-[#5E8DFF] hover:text-white font-medium min-h-[36px]"
                  >
                    Rebalance / Quote <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
