'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ShieldCheck,
  MessageSquare,
  Receipt,
  Building2,
  Clock,
  QrCode,
  Download,
  Briefcase,
  Landmark,
  Wallet,
  Lock,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, MarketRate, UserRole } from '@/lib/engine/types';

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  BROKER: Briefcase,
  BDC_OPERATOR: Building2,
  TREASURY: Landmark,
  USER: Wallet,
  ADMIN: ShieldCheck,
};

export default function HomePage() {
  const router = useRouter();
  const { switchPersona, isInstalled, openInstallModal } = useCuboidOs();
  const [rates, setRates] = useState<MarketRate[]>([]);
  const [nfemRef, setNfemRef] = useState(1392);

  useEffect(() => {
    fetch('/api/market/rates')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          setRates(json.data.rates ?? []);
          if (json.data.benchmark?.nfemUsd) setNfemRef(json.data.benchmark.nfemUsd);
        }
      })
      .catch(() => undefined);
  }, []);

  async function launchPersona(p: DemoPersona) {
    const dest = await switchPersona(p);
    router.push(dest);
  }

  return (
    <main className="min-h-screen bg-[#05070D] text-[#F5F8FF] pb-24 lg:pb-12">
      {/* Top Live Nigerian FX Ticker */}
      <div className="bg-[#0B1020] border-b border-white/[0.08] px-4 py-2 text-[11px] font-mono">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 text-[#17C964] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#17C964] animate-pulse" />
              CBN NFEM Ref ₦{nfemRef.toLocaleString()}
            </span>
            {rates.map((r) => (
              <span key={r.pair} className="text-[#CBD5E1] shrink-0">
                {r.pair} <strong className="text-white">₦{r.buy} / ₦{r.sell}</strong>
              </span>
            ))}
          </div>
          <span className="text-[#5E8DFF] hidden sm:inline">BOFIA s.57(1) · Tier 1 &amp; Tier 2 BDC Network</span>
        </div>
      </div>

      {/* Header */}
      <header className="max-w-6xl mx-auto px-4 lg:px-8 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <CuboidLogo width={34} height={34} />
          <div>
            <span className="text-lg font-bold tracking-tight text-white block leading-none">
              CUBOID FX
            </span>
            <span className="text-[10px] font-mono text-[#5E8DFF] uppercase">
              Nigeria 2026 OS
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {!isInstalled && (
            <button
              type="button"
              onClick={openInstallModal}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-[#5E8DFF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install PWA</span>
            </button>
          )}
          <Link
            href="/signin"
            className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            Open Live OS <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 lg:px-8 pt-6 lg:pt-14 pb-10 space-y-8">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-xs font-mono text-[#5E8DFF]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Non-Custodial Light Escrow · 24h NFEM Clock · CBN QR Receipts
          </span>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.05]">
            The Operating System for Nigeria&apos;s{' '}
            <span className="text-[#5E8DFF]">CBN-Licensed FX Market</span>
          </h1>
          <p className="text-sm sm:text-base text-[#AAB7D1] max-w-2xl leading-relaxed">
            Built for Tier-1 &amp; Tier-2 BDC desks, authorized Rung 4 brokers, and SME importers.
            Parse WhatsApp-style FX requests, block NIP transfer replay fraud, track CBN 24-hour NFEM resale windows, and export FXBT CSV &amp; NFIU goAML XML in one click.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/app/trade"
              className="min-h-[48px] px-6 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-sm font-semibold text-white inline-flex items-center gap-2"
            >
              Launch Chat-to-Trade <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/app/bdc"
              className="min-h-[48px] px-5 rounded-2xl bg-[#0B1020] border border-white/[0.14] text-sm font-medium text-white inline-flex items-center gap-2"
            >
              <Building2 className="w-4 h-4 text-[#17C964]" /> BDC Control Tower
            </Link>
            <Link
              href="/signin"
              className="min-h-[48px] px-5 rounded-2xl bg-white/[0.05] border border-white/[0.10] text-sm font-medium text-[#CBD5E1] inline-flex items-center gap-2"
            >
              +234 OTP Sign-In
            </Link>
          </div>
        </div>

        {/* 1-Tap Role Launcher Grid */}
        <div className="space-y-3">
          <p className="text-xs font-mono uppercase tracking-wider text-[#7183A6]">
            Instant Full-Stack Pilot Demo — Tap Any Role
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DEMO_PERSONAS.map((p) => {
              const Icon = ROLE_ICON[p.role];
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => launchPersona(p)}
                  className="p-4 rounded-[22px] bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/55 text-left flex flex-col justify-between min-h-[146px] transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between w-full mb-2.5">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${p.accent}20`, color: p.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                      Rung {p.complianceRung}
                    </span>
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">{p.title}</h2>
                    <p className="text-[11px] text-[#7183A6] mt-1 leading-snug">{p.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Core Modules Feature Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
          {[
            {
              icon: MessageSquare,
              color: '#5E8DFF',
              title: 'Chat-to-Trade & Tier Enforcement',
              desc: 'Natural-language parser matches CBN Tier-1 nationwide or same-state Tier-2 BDCs and enforces Rung limits.',
              href: '/app/trade',
            },
            {
              icon: Lock,
              color: '#00B8D9',
              title: 'Light Escrow & NIP Replay Shield',
              desc: 'Multi-tranche ₦5M NIP settlements with 30-digit NIBSS Session ID deduplication and third-party sender flags.',
              href: '/app/deals/deal-ng-9001',
            },
            {
              icon: QrCode,
              color: '#17C964',
              title: 'Scannable QR CBN Digital Receipts',
              desc: 'Every settled trade signs an ISO QR receipt embedding BDC license, BVN/ID KYC, NIP proof, and SHA-256 hash.',
              href: '/app/deals/deal-ng-9000',
            },
            {
              icon: Clock,
              color: '#F5A524',
              title: '24-Hour NFEM Inventory Clock',
              desc: 'Live countdown alerts (<6h Amber, <2h Red) so licensed BDCs clear NFEM stock within CBN deadlines.',
              href: '/app/bdc',
            },
            {
              icon: Receipt,
              color: '#5E8DFF',
              title: 'WhatsApp Quick Quote & Offline Queue',
              desc: 'Private broker margin slider, IndexedDB offline drafts, and 1-tap branded WhatsApp quote cards.',
              href: '/app/quotes',
            },
            {
              icon: ShieldCheck,
              color: '#F31260',
              title: '1-Click FXBT CSV & NFIU goAML XML',
              desc: 'Automated regulatory export files + BOFIA s.57(1) Rung 4 Authorized Agent umbrella roster.',
              href: '/app/compliance',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                href={f.href}
                className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] hover:border-[#5E8DFF]/40 transition-colors space-y-2.5"
              >
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${f.color}20`, color: f.color }}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="text-base font-semibold text-white">{f.title}</h3>
                <p className="text-xs text-[#AAB7D1] leading-relaxed">{f.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Mobile Bottom Quick Launch Bar */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-3 py-2.5 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] flex items-center gap-2"
        style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom))' }}
      >
        <Link
          href="/app/trade"
          className="flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
        >
          Launch Cuboid OS <ArrowRight className="w-4 h-4" />
        </Link>
        {!isInstalled && (
          <button
            type="button"
            onClick={openInstallModal}
            className="min-h-[46px] px-4 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Install
          </button>
        )}
      </div>
    </main>
  );
}
