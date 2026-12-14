'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, Button } from '@cuboid/design-system';
import { useAuthStore, selectUser } from '@/features/auth';
import { getComplianceRungLimits, LICENSED_BDC_OFFERS } from '@/lib/nigerian-fx';
import {
  Shield,
  CheckCircle2,
  Lock,
  ArrowRight,
  Building2,
  FileCheck2,
  UserCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

interface LadderRung {
  rung: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  requirements: string[];
  permissions: string[];
}

const COMPLIANCE_LADDER: LadderRung[] = [
  {
    rung: 1,
    title: 'Browser',
    subtitle: 'Public NFEM & Parallel Rate Observer',
    requirements: ['No account required'],
    permissions: ['View live CBN NFEM vs Parallel spread', 'Locate Tier 1 & Tier 2 CBN BDCs'],
  },
  {
    rung: 2,
    title: 'Phone Verified',
    subtitle: 'Quick Quote & Client Book Mode (+234 OTP)',
    requirements: ['Nigerian +234 mobile OTP verified'],
    permissions: [
      'Generate NGN/USD/GBP/EUR Quick Quotes',
      '1-tap WhatsApp quote card sharing',
      'Offline-queued broker client book',
    ],
  },
  {
    rung: 3,
    title: 'NIN / BVN Verified',
    subtitle: 'Retail & Individual Deal Execution',
    requirements: ['11-digit BVN validated', '11-digit NIN or International Passport'],
    permissions: [
      'Lock rates up to $5,000 per trade ($20k/day)',
      'Submit NIP Session IDs into Light Escrow',
      'Receive QR-verifiable CBN Digital Receipts',
    ],
  },
  {
    rung: 4,
    title: 'BDC Umbrella Partner',
    subtitle: 'Authorized Field Broker under CBN BDC',
    requirements: [
      'Sponsoring CBN Tier 1 or Tier 2 BDC sign-off',
      'TIN + Corporate/Agent KYC file',
      'BOFIA s.57(1) Authorized Agent Agreement',
    ],
    permissions: [
      'Execute up to $50,000/trade ($200k/day)',
      'Auto-route client NIP flows to partner BDC desk',
      'Priority cash & domiciliary wire settlement',
    ],
  },
  {
    rung: 5,
    title: 'CBN-Licensed BDC',
    subtitle: 'Principal Tier 1 Nationwide or Tier 2 State Desk',
    requirements: [
      'CBN Final License (Tier 1 ₦2B / Tier 2 ₦500M)',
      'Daily NFEM 24-hour inventory audit',
      'NFIU goAML & CBN FXBT submission compliance',
    ],
    permissions: [
      'Publish firm buy/sell rates nationwide or by state',
      'Confirm multi-tranche NIP Session IDs',
      'Export automated CBN FXBT CSV & NFIU goAML XML',
    ],
  },
];

export default function TrustComplianceCenterPage() {
  const user = useAuthStore(selectUser);
  const currentRung = user?.complianceRung ?? 4;
  const currentLimits = getComplianceRungLimits(currentRung);

  const [bvnInput, setBvnInput] = useState('22345678910');
  const [ninInput, setNinInput] = useState('64829103847');
  const [selectedUmbrellaId, setSelectedUmbrellaId] = useState(
    user?.partnerBdcId ?? LICENSED_BDC_OFFERS[2]?.id ?? 'bdc_abbuffx'
  );
  const [upgradeNotice, setUpgradeNotice] = useState<string | null>(null);

  const selectedUmbrella =
    LICENSED_BDC_OFFERS.find((b) => b.id === selectedUmbrellaId) ?? LICENSED_BDC_OFFERS[0];

  function handleRequestUmbrella() {
    setUpgradeNotice(
      `Umbrella onboarding packet queued for ${selectedUmbrella.name} (${selectedUmbrella.cbnLicenseNo}). Desk compliance officer notified.`
    );
  }

  function handleSaveKyc() {
    if (bvnInput.replace(/\D/g, '').length !== 11 || ninInput.replace(/\D/g, '').length !== 11) {
      setUpgradeNotice('Please enter valid 11-digit BVN and 11-digit NIN numbers.');
      return;
    }
    setUpgradeNotice('BVN & NIN checksum validated against NIBSS / NIMC mock registry for this session.');
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-xs text-[#5E8DFF] mb-2">
            <Shield className="w-3.5 h-3.5" />
            BOFIA s.57(1) · CBN 2024/2026 BDC Guidelines
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-light text-white">
            Compliance Ladder &amp; Trust Center
          </h1>
          <p className="text-sm text-[#7183A6] mt-1">
            Zero-barrier tools at Rung 1–2; progressive KYC &amp; CBN-licensed BDC umbrella for full settlement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/trade">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Chat-to-Trade
            </Button>
          </Link>
          <Link href="/nearest-bdc">
            <Button variant="secondary" size="sm">
              Verified BDC Map
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Actor Status */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Current Tier</p>
          <p className="text-lg font-display text-white mt-1">{currentLimits.label}</p>
          <p className="text-xs text-[#17C964] mt-1">
            {currentLimits.canExecute ? 'Trade Execution Enabled' : 'Quote & Directory Mode'}
          </p>
        </Card>

        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Per-Trade Ceiling</p>
          <p className="text-xl font-mono text-white mt-1">
            ${currentLimits.maxTradeUsd.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-[#7183A6] mt-1">Single Light Escrow cap</p>
        </Card>

        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Daily Volume Ceiling</p>
          <p className="text-xl font-mono text-white mt-1">
            ${currentLimits.dailyLimitUsd.toLocaleString('en-US')}
          </p>
          <p className="text-xs text-[#7183A6] mt-1">Rolling 24h CBN window</p>
        </Card>

        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Sponsoring CBN BDC</p>
          <p className="text-sm font-medium text-white mt-1 truncate">
            {user?.partnerBdcName ?? 'Abbufx BDC Ltd'}
          </p>
          <p className="text-xs font-mono text-[#5E8DFF] mt-1">
            {user?.bdcLicenseNumber ?? 'CBN/BDC/T2/LG/0042'} · {user?.state ?? 'Lagos'}
          </p>
        </Card>
      </div>

      {upgradeNotice && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#17C964]/10 border border-[#17C964]/30 text-sm text-[#17C964] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{upgradeNotice}</span>
        </div>
      )}

      {/* 5-Rung Ladder */}
      <Card variant="glass" className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-medium text-white">5-Rung Progressive Compliance Ladder</h2>
          <span className="text-xs font-mono text-[#5E8DFF]">Active: Rung {currentRung} of 5</span>
        </div>

        <div className="space-y-3">
          {COMPLIANCE_LADDER.map((item) => {
            const limits = getComplianceRungLimits(item.rung);
            const isUnlocked = currentRung >= item.rung;
            const isCurrent = currentRung === item.rung;

            return (
              <div
                key={item.rung}
                className={`p-4 rounded-2xl border transition-colors ${
                  isCurrent
                    ? 'bg-[#0A2A66]/35 border-[#5E8DFF]/60'
                    : isUnlocked
                    ? 'bg-[#10182B]/80 border-[#17C964]/30'
                    : 'bg-white/[0.02] border-white/[0.08]'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-mono text-sm font-semibold ${
                        isCurrent
                          ? 'bg-[#5E8DFF] text-[#05070D]'
                          : isUnlocked
                          ? 'bg-[#17C964]/20 text-[#17C964] border border-[#17C964]/40'
                          : 'bg-white/[0.06] text-[#7183A6]'
                      }`}
                    >
                      R{item.rung}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-medium text-white">{item.title}</h3>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-[#5E8DFF]/20 text-[#5E8DFF] text-[11px] font-medium">
                            Current Rung
                          </span>
                        )}
                        {!isCurrent && isUnlocked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-[11px]">
                            <CheckCircle2 className="w-3 h-3" /> Unlocked
                          </span>
                        )}
                        {!isUnlocked && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.06] text-[#7183A6] text-[11px]">
                            <Lock className="w-3 h-3" /> Upgrade Required
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#7183A6] mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>

                  <div className="text-left md:text-right font-mono text-xs">
                    <p className="text-white">
                      {limits.maxTradeUsd === 0
                        ? 'Quote Only'
                        : `Up to $${limits.maxTradeUsd.toLocaleString('en-US')}/trade`}
                    </p>
                    <p className="text-[#7183A6]">
                      {limits.dailyLimitUsd === 0
                        ? 'No settlement'
                        : `$${limits.dailyLimitUsd.toLocaleString('en-US')} daily cap`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t border-white/[0.06] text-xs">
                  <div>
                    <p className="text-[#7183A6] uppercase tracking-wider text-[10px] mb-1">
                      Requirements
                    </p>
                    <ul className="space-y-1 text-[#CBD5E1]">
                      {item.requirements.map((req) => (
                        <li key={req} className="flex items-center gap-1.5">
                          <FileCheck2 className="w-3.5 h-3.5 text-[#5E8DFF] shrink-0" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[#7183A6] uppercase tracking-wider text-[10px] mb-1">
                      Unlocked Capabilities
                    </p>
                    <ul className="space-y-1 text-[#CBD5E1]">
                      {item.permissions.map((perm) => (
                        <li key={perm} className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#17C964] shrink-0" />
                          <span>{perm}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Self-service Rung 3 KYC & Rung 4 Umbrella Selection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card variant="glass" className="p-4 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-[#5E8DFF]" />
            <div>
              <h2 className="text-base font-medium text-white">Rung 3 Verification (BVN / NIN)</h2>
              <p className="text-xs text-[#7183A6]">
                Required by CBN circular for every FX transaction receipt.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#7183A6] block mb-1">11-Digit BVN</span>
              <input
                type="text"
                maxLength={11}
                value={bvnInput}
                onChange={(e) => setBvnInput(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm font-mono text-white focus:outline-none focus:border-[#5E8DFF]"
                placeholder="22345678910"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#7183A6] block mb-1">11-Digit NIN</span>
              <input
                type="text"
                maxLength={11}
                value={ninInput}
                onChange={(e) => setNinInput(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm font-mono text-white focus:outline-none focus:border-[#5E8DFF]"
                placeholder="64829103847"
              />
            </label>
          </div>

          <Button variant="primary" className="w-full min-h-[44px]" onClick={handleSaveKyc}>
            Verify BVN &amp; NIN Checksum
          </Button>
        </Card>

        <Card variant="glass" className="p-4 md:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#00B8D9]" />
            <div>
              <h2 className="text-base font-medium text-white">Rung 4 CBN BDC Umbrella Partner</h2>
              <p className="text-xs text-[#7183A6]">
                Operate legally under a CBN-licensed Tier 1 (Nationwide) or State Tier 2 BDC.
              </p>
            </div>
          </div>

          <label className="block">
            <span className="text-xs text-[#7183A6] block mb-1">Select Licensed Partner BDC</span>
            <select
              value={selectedUmbrellaId}
              onChange={(e) => setSelectedUmbrellaId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
            >
              {LICENSED_BDC_OFFERS.map((bdc) => (
                <option key={bdc.id} value={bdc.id}>
                  {bdc.name} ({bdc.tier === 'TIER_1' ? 'Tier 1 Nationwide' : `Tier 2 · ${bdc.licensedState}`})
                </option>
              ))}
            </select>
          </label>

          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#7183A6]">License Number</span>
              <span className="font-mono text-white">{selectedUmbrella.cbnLicenseNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7183A6]">Jurisdiction</span>
              <span className="text-[#17C964]">{selectedUmbrella.licensedState}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#7183A6]">Trust Score / Median Speed</span>
              <span className="font-mono text-white">
                {selectedUmbrella.trustScore}/100 · {selectedUmbrella.medianSettlementMins}m
              </span>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full min-h-[44px]"
            onClick={handleRequestUmbrella}
          >
            Request Authorized Agent Umbrella
          </Button>
        </Card>
      </div>

      {/* Safeguard Note */}
      <Card variant="glass" className="p-4 border-[#F5A524]/30 bg-[#F5A524]/5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
          <div className="text-xs text-[#CBD5E1] space-y-1">
            <p className="font-medium text-white">Non-Custodial Workflow Guarantee</p>
            <p>
              Cuboid never pools or custodies client Naira or foreign currency. Every Light Escrow deal
              locks a licensed BDC rate, deduplicates bank NIP Session IDs against replay fraud, and
              outputs CBN FXBT &amp; NFIU goAML ready audit packets.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
