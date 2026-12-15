'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, ShieldCheck, Clock, ArrowRight } from 'lucide-react';
import { LICENSED_BDC_OFFERS, NIGERIAN_STATES } from '@/lib/engine/nigerian-fx';

export default function VerifiedBdcDirectoryPage() {
  const [selectedState, setSelectedState] = useState<string>('ALL');

  const filtered = LICENSED_BDC_OFFERS.filter(
    (b) =>
      selectedState === 'ALL' ||
      b.tier === 'TIER_1' ||
      b.licensedState.toLowerCase() === selectedState.toLowerCase()
  );

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-5">
      <div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#17C964]/15 border border-[#17C964]/35 text-[11px] font-mono text-[#17C964] mb-1.5">
          CBN 2024/2026 Final Licensed Registry (Tier 1 &amp; Tier 2)
        </span>
        <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
          Verified Nigerian BDC Network
        </h1>
        <p className="text-xs lg:text-sm text-[#AAB7D1]">
          Tier 1 desks (₦2B capital) operate nationwide; Tier 2 desks (₦500M capital) operate strictly within their licensed state.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['ALL', ...NIGERIAN_STATES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setSelectedState(st)}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium border shrink-0 cursor-pointer ${
              selectedState === st
                ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
            }`}
          >
            {st === 'ALL' ? 'All States' : st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((bdc) => (
          <div
            key={bdc.id}
            className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-semibold text-white">{bdc.name}</h2>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                      bdc.tier === 'TIER_1'
                        ? 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/35'
                        : 'bg-[#5E8DFF]/15 text-[#5E8DFF] border-[#5E8DFF]/35'
                    }`}
                  >
                    {bdc.tier === 'TIER_1' ? 'Tier 1 Nationwide' : `Tier 2 · ${bdc.licensedState}`}
                  </span>
                </div>
                <p className="text-xs text-[#AAB7D1] mt-1 inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#5E8DFF]" /> {bdc.address}
                </p>
                <p className="text-[11px] font-mono text-[#7183A6] mt-0.5">
                  {bdc.cbnLicenseNo} · Branches: {bdc.branchesUsed}
                  {bdc.branchesCap ? `/${bdc.branchesCap}` : ' (Uncapped)'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-xs font-mono font-semibold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" /> {bdc.trustScore}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#05070D] font-mono text-xs">
              <div>
                <span className="text-[10px] text-[#7183A6] block">USD Sell</span>
                <span className="text-white font-semibold">₦{bdc.rates.USD.sell}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7183A6] block">GBP Sell</span>
                <span className="text-white font-semibold">₦{bdc.rates.GBP.sell}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7183A6] block">EUR Sell</span>
                <span className="text-white font-semibold">₦{bdc.rates.EUR.sell}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#AAB7D1] inline-flex items-center gap-1 font-mono">
                <Clock className="w-3.5 h-3.5 text-[#F5A524]" /> ~{bdc.medianSettlementMins}m median
              </span>
              <Link
                href={`/app/trade?currency=USD&amount=5000`}
                className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                Trade Desk <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
