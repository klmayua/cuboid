'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutGrid,
  ShieldCheck,
  Clock,
  Receipt,
  ArrowRight,
  Activity,
  CheckCircle2,
  AlertTriangle,
  MessageSquareText,
} from 'lucide-react';
import { useCuboidOs } from './CuboidOsProvider';

type TabKey = 'overview' | 'escrow' | 'nfem' | 'fxbt';

const LIVE_FEED = [
  { tag: 'RATE_LOCK', text: '$5,000 USD locked @ ₦1,524 via Abbufx BDC (Ikeja)', time: 'Just now', color: '#5E8DFF' },
  { tag: 'NIP_SHIELD', text: '30-digit GTBank NIP verified · Zero replay risk', time: '2m ago', color: '#00B8D9' },
  { tag: 'QR_RECEIPT', text: 'RCP-CBN-2026-9000 signed (£3,200 GBP Medical)', time: '11m ago', color: '#17C964' },
  { tag: 'NFEM_24H', text: 'GBP vault batch #B2 flagged (<2h left in 24h window)', time: '19m ago', color: '#F5A524' },
];

export function LiveCuboidShowcase() {
  const { openConcierge } = useCuboidOs();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [pulseIdx, setPulseIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setPulseIdx((p) => (p + 1) % LIVE_FEED.length), 3200);
    return () => clearInterval(id);
  }, []);

  const tabs: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'overview', label: 'Live Desk', icon: LayoutGrid },
    { key: 'escrow', label: 'Light Escrow', icon: ShieldCheck },
    { key: 'nfem', label: '24h NFEM Clock', icon: Clock },
    { key: 'fxbt', label: 'FXBT & goAML', icon: Receipt },
  ];

  return (
    <div className="rounded-[28px] bg-[#0B1020] border border-white/[0.12] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
      {/* Window Chrome */}
      <div className="px-4 lg:px-6 py-3.5 bg-[#05070D] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F31260]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#F5A524]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#17C964]" />
          <span className="ml-2 text-xs font-mono text-[#7183A6]">
            cuboid.os · Live Nigerian FX Network Preview
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/40'
                    : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 lg:p-6 space-y-5">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div className="grid grid-cols-3 gap-2.5 font-mono">
                <div className="p-3 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                  <span className="text-[10px] text-[#7183A6] font-sans block">CBN NFEM</span>
                  <span className="text-base font-bold text-white">₦1,392</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                  <span className="text-[10px] text-[#7183A6] font-sans block">Lagos Mid</span>
                  <span className="text-base font-bold text-[#17C964]">₦1,521</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                  <span className="text-[10px] text-[#7183A6] font-sans block">Median Settle</span>
                  <span className="text-base font-bold text-[#5E8DFF]">~8m</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-[#17C964]" /> Live Network Feed
                  </span>
                  <span className="font-mono text-[10px] text-[#17C964]">SYNCED</span>
                </div>
                {LIVE_FEED.map((item, idx) => (
                  <div
                    key={item.tag}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                      pulseIdx === idx
                        ? 'bg-[#0A2A66]/35 border-[#5E8DFF]/45'
                        : 'bg-white/[0.02] border-white/[0.05]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span
                        className="text-[10px] font-mono font-bold mr-2"
                        style={{ color: item.color }}
                      >
                        {item.tag}
                      </span>
                      <span className="text-[#CBD5E1]">{item.text}</span>
                    </div>
                    <span className="text-[10px] text-[#7183A6] shrink-0">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-4 rounded-2xl bg-[#05070D] border border-white/[0.08] flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-white">Try Live Interactive Mode</p>
                <p className="text-xs text-[#AAB7D1] leading-relaxed">
                  Every number and button in Cuboid is connected to our live Nigerian FX engine. Start an exchange inside our interactive chat or open your role workspace directly.
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => openConcierge('Buy $2,500 USD school fees Lagos')}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
                      Start Guided FX Chat
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <Link
                    href="/app/customer"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.10] text-xs font-medium text-white flex items-center justify-between hover:bg-white/[0.08]"
                  >
                    <span>Open Customer Exchange Portal</span>
                    <ArrowRight className="w-4 h-4 text-[#5E8DFF]" />
                  </Link>
                  <Link
                    href="/app/bdc"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.10] text-xs font-medium text-white flex items-center justify-between hover:bg-white/[0.08]"
                  >
                    <span>Open Licensed BDC Tower</span>
                    <ArrowRight className="w-4 h-4 text-[#17C964]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'escrow' && (
          <div className="p-4 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">4-Stage Non-Custodial Light Escrow</p>
                <p className="text-xs text-[#AAB7D1]">
                  Multi-tranche ₦5M NIP verification + 30-digit Session ID replay fraud blocking.
                </p>
              </div>
              <Link
                href="/app/deals/deal-ng-9001"
                className="min-h-[40px] px-4 rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                Inspect Live Deal #9001 <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {['1. 20m Rate Lock', '2. NIP Session Proof', '3. BDC Credit Confirm', '4. Scannable QR Receipt'].map(
                (step, i) => (
                  <div key={step} className="p-3 rounded-xl bg-[#0B1020] border border-white/[0.08] flex items-center gap-2">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${i < 3 ? 'text-[#17C964]' : 'text-[#5E8DFF]'}`} />
                    <span className="text-white font-medium">{step}</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {activeTab === 'nfem' && (
          <div className="p-4 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F5A524]" />
                <p className="text-sm font-semibold text-white">CBN 24-Hour NFEM Resale Countdown</p>
              </div>
              <Link
                href="/app/bdc"
                className="min-h-[40px] px-4 rounded-xl bg-[#5E8DFF]/20 border border-[#5E8DFF]/45 text-xs font-semibold text-[#5E8DFF] inline-flex items-center gap-1.5"
              >
                Open BDC Stock Clock <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-[#0B1020] border border-[#F31260]/35">
                <p className="text-white font-bold">GBP 72,000 · VI Desk</p>
                <p className="text-[#F31260] mt-1">1.8h left · CRITICAL</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0B1020] border border-[#F5A524]/35">
                <p className="text-white font-bold">USD 245,000 · Ikeja</p>
                <p className="text-[#F5A524] mt-1">4.5h left · EXPIRING</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0B1020] border border-[#17C964]/35">
                <p className="text-white font-bold">EUR 190,000 · Dom Wire</p>
                <p className="text-[#17C964] mt-1">16.0h left · SAFE</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fxbt' && (
          <div className="p-4 rounded-2xl bg-[#05070D] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-white">Zero-Typing CBN FXBT &amp; NFIU goAML Returns</p>
              <p className="text-xs text-[#AAB7D1]">
                Download compliant CSV and CTR XML packets straight from settled Light Escrow records.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a
                href="/api/compliance/export?format=fxbt-csv"
                download="cbn-fxbt-report-2026.csv"
                className="min-h-[40px] px-4 rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center gap-1.5"
              >
                Download FXBT CSV
              </a>
              <Link
                href="/app/compliance"
                className="min-h-[40px] px-4 rounded-xl bg-white/[0.06] border border-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                Compliance Center <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
