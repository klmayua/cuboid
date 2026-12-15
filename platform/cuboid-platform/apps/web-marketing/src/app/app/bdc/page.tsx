'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Clock,
  AlertTriangle,
  Plus,
  RefreshCw,
  ArrowRight,
  Banknote,
  Globe,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import type { BdcInventoryLot, DealRecord, FxCurrency, MarketRate } from '@/lib/engine/types';

interface EnrichedLot extends BdcInventoryLot {
  hoursLeft: number;
  urgency: 'CRITICAL' | 'EXPIRING' | 'SAFE';
}

export default function BdcTowerPage() {
  const { user, balanceMasked } = useCuboidOs();
  const [lots, setLots] = useState<EnrichedLot[]>([]);
  const [rates, setRates] = useState<MarketRate[]>([]);
  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Publish Rate form
  const [rateCurrency, setRateCurrency] = useState<FxCurrency>('USD');
  const [buyRate, setBuyRate] = useState('1515');
  const [sellRate, setSellRate] = useState('1524');

  // Add NFEM Lot form
  const [lotCurrency, setLotCurrency] = useState<FxCurrency>('USD');
  const [lotAmount, setLotAmount] = useState('50000');
  const [lotChannel, setLotChannel] = useState<'CASH' | 'WIRE_DOM'>('CASH');

  async function loadAll() {
    setLoading(true);
    try {
      const [invRes, rateRes, dealsRes] = await Promise.all([
        fetch('/api/bdc/inventory').then((r) => r.json()),
        fetch('/api/market/rates').then((r) => r.json()),
        fetch('/api/deals').then((r) => r.json()),
      ]);
      if (invRes.success) setLots(invRes.data ?? []);
      if (rateRes.success) setRates(rateRes.data?.rates ?? []);
      if (dealsRes.success) setDeals(dealsRes.data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handlePublishRate(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch('/api/market/rates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currency: rateCurrency,
        buy: Number(buyRate),
        sell: Number(sellRate),
        publishedBy: user.partnerBdcName || 'Abbufx BDC Ltd',
      }),
    });
    const json = await res.json();
    if (json.success) {
      setNotice(
        json.warning
          ? `Rate published — ${json.warning}`
          : `Published ${rateCurrency}/NGN Buy ₦${buyRate} / Sell ₦${sellRate} live to broker network.`
      );
      void loadAll();
    } else {
      setNotice(json.message || 'Unable to publish rate');
    }
  }

  async function handleAddLot(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch('/api/bdc/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'addLot',
        currency: lotCurrency,
        amount: Number(lotAmount),
        rate: Number(sellRate),
        channel: lotChannel,
      }),
    });
    const json = await res.json();
    if (json.success) {
      setNotice(`Logged ${Number(lotAmount).toLocaleString()} ${lotCurrency} NFEM lot — 24h resale clock started.`);
      void loadAll();
    }
  }

  async function handleRebalance(lotId: string) {
    const res = await fetch('/api/bdc/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'rebalance', lotId, amount: 15000 }),
    });
    const json = await res.json();
    if (json.success) {
      setNotice('Dispatched 15,000 FX wholesale rebalance to Tier-1 inter-BDC desk.');
      void loadAll();
    }
  }

  const urgentLots = lots.filter((l) => l.hoursLeft <= 6);

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[11px] text-[#5E8DFF]">
              <Building2 className="w-3.5 h-3.5" />
              {user.bdcTier === 'TIER_1'
                ? 'CBN Tier 1 Nationwide'
                : 'CBN Tier 2 · 2 / 3 Branch Cap'}
            </span>
            <span className="text-xs font-mono text-[#7183A6]">
              {user.bdcLicenseNumber || 'CBN/BDC/T2/LG/0042'} · {user.state}
            </span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Licensed BDC Control Tower
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            24-hour CBN NFEM resale countdowns, live spread publishing, and broker Light Escrow triage.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.10] text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/app/compliance"
            className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            FXBT / goAML <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/35 text-xs text-[#17C964] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {urgentLots.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#F5A524]/10 border border-[#F5A524]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-white">
                {urgentLots.length} NFEM batch{urgentLots.length > 1 ? 'es' : ''} expiring within 6 hours
              </p>
              <p className="text-xs text-[#CBD5E1]">
                CBN mandates NFEM-sourced FX be sold within 24h. Trigger Inter-BDC rebalance or push quotes to Rung 4 brokers.
              </p>
            </div>
          </div>
          <Link
            href="/app/quotes"
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F5A524] text-[#05070D] text-xs font-bold inline-flex items-center justify-center shrink-0"
          >
            Broadcast Quote
          </Link>
        </div>
      )}

      {/* 24-Hour NFEM Inventory Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {lots.map((lot) => {
          const pct = Math.min(100, Math.max(5, Math.round((lot.hoursLeft / 24) * 100)));
          const barColor =
            lot.urgency === 'CRITICAL'
              ? 'bg-[#F31260]'
              : lot.urgency === 'EXPIRING'
              ? 'bg-[#F5A524]'
              : 'bg-[#17C964]';
          const badgeClass =
            lot.urgency === 'CRITICAL'
              ? 'bg-[#F31260]/15 text-[#F31260] border-[#F31260]/35'
              : lot.urgency === 'EXPIRING'
              ? 'bg-[#F5A524]/15 text-[#F5A524] border-[#F5A524]/35'
              : 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/35';

          return (
            <div
              key={lot.id}
              className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-white">{lot.currency}</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] text-[11px] text-[#CBD5E1]">
                      {lot.channel === 'WIRE_DOM' ? (
                        <Globe className="w-3 h-3 text-[#00B8D9]" />
                      ) : (
                        <Banknote className="w-3 h-3 text-[#17C964]" />
                      )}
                      {lot.channel === 'WIRE_DOM' ? 'Dom Wire' : 'Vault Cash'}
                    </span>
                  </div>
                  <p className="text-xs text-[#7183A6]">
                    {lot.deskName}, {lot.city} · {lot.noteQuality}
                  </p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-mono ${badgeClass}`}>
                  {lot.hoursLeft}h left
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#05070D] font-mono text-xs">
                <div>
                  <span className="text-[10px] text-[#7183A6] font-sans block">Available</span>
                  <span className="text-white font-semibold">
                    {balanceMasked ? '••••' : lot.available.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7183A6] font-sans block">Escrow Lock</span>
                  <span className="text-[#00B8D9] font-semibold">
                    {balanceMasked ? '•••' : lot.reserved.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7183A6] font-sans block">Sell Rate</span>
                  <span className="text-[#17C964] font-semibold">₦{lot.rate.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-[#7183A6] inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> 24h CBN NFEM Window ({lot.batchRef})
                  </span>
                  <span className="font-mono text-white">{lot.urgency}</span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRebalance(lot.id)}
                  className="flex-1 min-h-[40px] rounded-xl bg-white/[0.06] border border-white/[0.10] text-xs text-white hover:bg-white/[0.10] cursor-pointer"
                >
                  Rebalance 15k Inter-BDC
                </button>
                <Link
                  href={`/app/quotes?amount=5000&currency=${lot.currency}&rate=${lot.rate}`}
                  className="flex-1 min-h-[40px] rounded-xl bg-[#0A2A66]/60 border border-[#5E8DFF]/40 text-xs font-medium text-white flex items-center justify-center"
                >
                  Quote Brokers →
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Rate Publisher + Add NFEM Lot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handlePublishRate}
          className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#5E8DFF]" />
            <h2 className="text-sm font-semibold text-white">Publish Live BDC Spread</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={rateCurrency}
              onChange={(e) => {
                const c = e.target.value as FxCurrency;
                setRateCurrency(c);
                const r = rates.find((x) => x.currency === c);
                if (r) {
                  setBuyRate(String(r.buy));
                  setSellRate(String(r.sell));
                }
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            >
              <option value="USD" className="bg-[#0B1020]">USD/NGN</option>
              <option value="GBP" className="bg-[#0B1020]">GBP/NGN</option>
              <option value="EUR" className="bg-[#0B1020]">EUR/NGN</option>
            </select>
            <input
              type="number"
              value={buyRate}
              onChange={(e) => setBuyRate(e.target.value)}
              placeholder="Buy ₦"
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
            <input
              type="number"
              value={sellRate}
              onChange={(e) => setSellRate(e.target.value)}
              placeholder="Sell ₦"
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white cursor-pointer"
          >
            Broadcast Rate to Broker Desks
          </button>
        </form>

        <form
          onSubmit={handleAddLot}
          className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3.5"
        >
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#17C964]" />
            <h2 className="text-sm font-semibold text-white">Log Fresh NFEM Auction Lot (Starts 24h Clock)</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={lotCurrency}
              onChange={(e) => setLotCurrency(e.target.value as FxCurrency)}
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            >
              <option value="USD" className="bg-[#0B1020]">USD</option>
              <option value="GBP" className="bg-[#0B1020]">GBP</option>
              <option value="EUR" className="bg-[#0B1020]">EUR</option>
            </select>
            <input
              type="number"
              value={lotAmount}
              onChange={(e) => setLotAmount(e.target.value)}
              placeholder="Amount"
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
            <select
              value={lotChannel}
              onChange={(e) => setLotChannel(e.target.value as 'CASH' | 'WIRE_DOM')}
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
            >
              <option value="CASH" className="bg-[#0B1020]">Vault Cash</option>
              <option value="WIRE_DOM" className="bg-[#0B1020]">Dom Wire</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold cursor-pointer"
          >
            Add Lot &amp; Start 24h Countdown
          </button>
        </form>
      </div>

      {/* Incoming Broker Light Escrow Triage */}
      <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <h2 className="text-sm font-semibold text-white">Broker Demand &amp; Light Escrow Triage</h2>
        <div className="space-y-2">
          {deals.map((d) => (
            <Link
              key={d.id}
              href={`/app/deals/${d.id}`}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] transition-colors gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {d.customerName} · {d.amount.toLocaleString()} {d.currency} @ ₦{d.rate}
                </p>
                <p className="text-[11px] font-mono text-[#7183A6]">
                  {d.receiptNo} · {d.status}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#5E8DFF] shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
