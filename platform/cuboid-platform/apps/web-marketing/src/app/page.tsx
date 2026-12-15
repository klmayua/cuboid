'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ShieldCheck,
  MessageSquareText,
  Clock,
  Lock,
  Check,
  Plus,
  Minus,
  Download,
  Briefcase,
  Building2,
  Landmark,
  Wallet,
  Layers,
  Zap,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { CuboidChatHeroPhone } from '@/components/os/CuboidChatHeroPhone';
import { LiveCuboidShowcase } from '@/components/os/LiveCuboidShowcase';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, MarketRate, UserRole } from '@/lib/engine/types';

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  BROKER: Briefcase,
  BDC_OPERATOR: Building2,
  TREASURY: Landmark,
  USER: Wallet,
  ADMIN: ShieldCheck,
};

const PROBLEMS = [
  {
    num: '01',
    title: 'Chasing rates across five WhatsApp chats.',
    desc: 'By the time somebody replies with a rate, it moved ₦15 and you still don’t know who actually holds mint notes.',
  },
  {
    num: '02',
    title: 'Fake NIP alerts & replay receipts.',
    desc: 'Reused bank transfer screenshots and mismatched third-party senders drain millions from brokers and desks every month.',
  },
  {
    num: '03',
    title: 'Unlicensed counterparties & BOFIA risk.',
    desc: 'Under CBN’s 2024/2026 BDC framework, every FX deal must route through a Tier 1 nationwide or same-state Tier 2 BDC.',
  },
  {
    num: '04',
    title: '24-hour NFEM resale pressure.',
    desc: 'Licensed BDCs must clear NFEM allocations inside 24 hours and still manually type FXBT and NFIU goAML returns.',
  },
];

const OUTCOMES = [
  {
    title: 'Guided FX Concierge right on the page',
    desc: 'Tell Cuboid what you need — or tap option chips. It gathers currency, amount, CBN purpose, state, and cash vs. wire in seconds without ever sending you off-platform.',
  },
  {
    title: 'Only verified CBN-licensed BDC counterparties',
    desc: 'Tier 1 nationwide (₦2B) and Tier 2 single-state (₦500M) boundaries enforced automatically on every trade lock.',
  },
  {
    title: '4-step Non-Custodial Light Escrow',
    desc: 'Multi-tranche ₦5M NIP transfers, 30-digit NIBSS Session ID replay blocking, and instant third-party sender flags.',
  },
  {
    title: 'Scannable QR CBN Digital Receipts',
    desc: 'Every settled trade signs an ISO QR receipt linking BDC license, BVN/ID KYC, NIP proof, and SHA-256 audit hash.',
  },
  {
    title: 'Live 24-hour NFEM inventory countdowns',
    desc: 'Green (>12h), Amber (<6h), and Red (<2h) lot clocks with 1-tap Inter-BDC rebalancing and broker quote broadcasts.',
  },
  {
    title: '1-click CBN FXBT CSV & NFIU goAML XML',
    desc: 'Regulatory files compile directly from settled deals with zero double data entry.',
  },
];

const FAQS = [
  {
    q: 'Do I have to leave Cuboid or move to WhatsApp to exchange FX?',
    a: 'No. Cuboid’s built-in interactive Concierge gathers your currency, amount, CBN purpose, state, and cash/wire preference right inside the platform, shows live CBN-licensed BDC offers, locks your rate for 20 minutes, verifies your NIP transfer, and signs your QR receipt end-to-end.',
  },
  {
    q: 'Does Cuboid hold or custody my Naira or Dollars?',
    a: 'Never. Cuboid is a non-custodial coordination and Light Escrow verification network. Funds settle directly between verified participants and CBN-licensed Tier 1 or Tier 2 BDC desks.',
  },
  {
    q: 'How does Cuboid stop fake bank transfer screenshots?',
    a: 'Every Naira transfer tranche requires a unique NIBSS NIP Session ID. Our backend deduplicates Session IDs across the entire ledger (blocking replays with HTTP 409) and flags third-party sender name mismatches before FX is released.',
  },
  {
    q: 'How do independent field brokers operate legally on Cuboid?',
    a: 'Through our 5-Rung Progressive Compliance Ladder. Brokers start with quote and CRM tools at Rung 2, verify BVN/NIN at Rung 3, and activate a BOFIA s.57(1) Authorized Agent Umbrella under a sponsoring CBN-licensed BDC at Rung 4.',
  },
  {
    q: 'Can I install Cuboid on my iPhone or Android phone?',
    a: 'Yes. Cuboid is an installable Progressive Web App (PWA) with offline quote drafts, mobile bottom-first thumb navigation, balance privacy masking, and high-contrast outdoor sun mode.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { switchPersona, openConcierge, isInstalled, openInstallModal } = useCuboidOs();
  const [rates, setRates] = useState<MarketRate[]>([]);
  const [nfemRef, setNfemRef] = useState(1392);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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

  async function handleLaunchPersona(p: DemoPersona) {
    const dest = await switchPersona(p);
    router.push(dest);
  }

  return (
    <div className="min-h-screen bg-[#05070D] text-[#F5F8FF] pb-24 lg:pb-0">
      {/* Live Market Strip */}
      <div className="bg-[#0B1020] border-b border-white/[0.08] px-4 py-2 text-[11px] font-mono">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-4 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 text-[#17C964] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#17C964] animate-pulse" />
              CBN NFEM ₦{nfemRef.toLocaleString()}
            </span>
            {rates.map((r) => (
              <span key={r.pair} className="text-[#CBD5E1] shrink-0">
                {r.pair} <strong className="text-white">₦{r.buy} / ₦{r.sell}</strong>
              </span>
            ))}
          </div>
          <span className="text-[#5E8DFF] hidden lg:inline">
            Non-Custodial · CBN Tier 1 &amp; Tier 2 BDC Network
          </span>
        </div>
      </div>

      {/* OGAMI-Inspired Balanced Navbar (Zero WhatsApp Clutter) */}
      <header className="sticky top-0 z-40 bg-[#05070D]/90 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <CuboidLogo width={32} height={32} />
            <div>
              <span className="text-base font-bold tracking-tight text-white block leading-none">
                CUBOID
              </span>
              <span className="text-[10px] font-mono text-[#5E8DFF] uppercase">
                Verified FX OS
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium text-[#AAB7D1]">
            <a href="#problem" className="hover:text-white transition-colors">Why Cuboid</a>
            <a href="#live-os" className="hover:text-white transition-colors">Live Platform</a>
            <a href="#roles" className="hover:text-white transition-colors">Roles &amp; Demo</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            <Link href="/app/bdcs" className="hover:text-white transition-colors">Licensed BDCs</Link>
          </nav>

          <div className="flex items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={openInstallModal}
                className="hidden sm:inline-flex min-h-[40px] px-3 rounded-xl bg-white/[0.05] border border-white/[0.12] text-xs font-medium text-[#5E8DFF] items-center gap-1.5 hover:bg-white/[0.08] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}
            <Link
              href="/signin"
              className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.10] text-xs font-medium text-white inline-flex items-center"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => openConcierge()}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:border-[#5E8DFF] cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
              <span>Start FX Chat</span>
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 1: OGAMI-STYLE 2-COLUMN EDITORIAL HERO + LIVE ANIMATED PHONE */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8 pt-10 lg:pt-16 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[11px] font-mono text-[#5E8DFF] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              Nigeria’s Interactive CBN-Licensed FX Network
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-white leading-[1.03]">
              Compare, lock, and settle FX in minutes —{' '}
              <span className="text-[#5E8DFF]">without ever leaving Cuboid.</span>
            </h1>

            <p className="text-base lg:text-lg text-[#AAB7D1] max-w-2xl leading-relaxed">
              Skip unreliable chat groups and fake bank alerts. Our interactive Concierge gathers your exact FX order, matches verified CBN Tier 1 &amp; Tier 2 BDC desks live, verifies your NIBSS NIP transfer against replay fraud, and issues a scannable QR CBN receipt.
            </p>

            {/* Primary Dual CTAs (Zero WhatsApp push!) */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => openConcierge()}
                className="min-h-[52px] px-6 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 shadow-[0_10px_32px_rgba(18,62,145,0.45)] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:border-[#5E8DFF] cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
                Start Guided Exchange in Chat
                <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/app/customer"
                className="min-h-[52px] px-6 rounded-2xl bg-[#0B1020] border border-white/[0.15] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:border-[#5E8DFF]/50"
              >
                Open Customer Portal
              </Link>
            </div>

            <p className="text-xs text-[#7183A6] font-medium">
              Non-custodial Light Escrow · Live CBN NFEM &amp; BDC benchmarks · Zero sign-up required to compare rates.
            </p>

            {/* OGAMI 4-Item Trust Row */}
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/[0.08]">
              {[
                { icon: Clock, strong: '~8 mins', sub: 'Median settle' },
                { icon: ShieldCheck, strong: '82 BDCs', sub: 'CBN Tier 1 & 2' },
                { icon: Lock, strong: 'NIP Shield', sub: 'Zero replay fraud' },
                { icon: Zap, strong: '24/7 Live', sub: 'In-app Concierge' },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <li key={t.strong} className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#0B1020] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#5E8DFF]" />
                    </div>
                    <div>
                      <strong className="text-xs font-bold text-white block leading-tight">
                        {t.strong}
                      </strong>
                      <span className="text-[11px] text-[#7183A6]">{t.sub}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right: Animated OGAMI-Style Phone Mockup */}
          <div className="lg:col-span-5">
            <CuboidChatHeroPhone />
          </div>
        </div>
      </section>

      {/* SECTION 2: REAL TALK — THE PROBLEM (OGAMI Editorial Cards) */}
      <section id="problem" className="py-16 bg-[#0B1020]/70 border-y border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Real Talk
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Informal FX workflows cost you rate, speed, and compliance.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB7D1]">
              Whether you are paying UK tuition, settling an SME supplier invoice, brokering deals in Ikeja, or running a CBN-licensed BDC vault — fragmented chats break trust.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PROBLEMS.map((p) => (
              <div
                key={p.num}
                className="p-5 rounded-[22px] bg-[#05070D] border border-white/[0.08] flex flex-col justify-between space-y-4"
              >
                <span className="text-xs font-mono font-bold text-[#5E8DFF]">{p.num}</span>
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-white leading-snug">{p.title}</h3>
                  <p className="text-xs text-[#AAB7D1] leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: THE FIX (OGAMI Sticky Left + Outcome Stack Right) */}
      <section className="py-16 max-w-7xl mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#17C964]">
              The Fix
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
              One intelligent desk from first question to CBN QR receipt.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB7D1] leading-relaxed">
              Cuboid brings OGAMI-style conversational intelligence into regulated Nigerian FX. Users stay inside the platform from quote discovery through Light Escrow settlement — while BDCs automate 24h NFEM tracking and FXBT/goAML reporting.
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => openConcierge('Check today’s live rates')}
                className="min-h-[46px] px-5 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                Check Live Rates in Chat <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/app/compliance"
                className="min-h-[46px] px-5 rounded-2xl bg-white/[0.06] border border-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-2"
              >
                <Layers className="w-4 h-4 text-[#5E8DFF]" /> 5-Rung Ladder
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {OUTCOMES.map((o) => (
              <div
                key={o.title}
                className="p-5 rounded-[22px] bg-[#0B1020] border border-white/[0.08] hover:border-[#5E8DFF]/35 transition-colors flex gap-4 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-[#17C964]/15 border border-[#17C964]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-[#17C964]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">{o.title}</h3>
                  <p className="text-xs sm:text-sm text-[#AAB7D1] mt-1 leading-relaxed">{o.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: LIVE ALIVE DASHBOARD SHOWCASE (OGAMI "One Dashboard") */}
      <section id="live-os" className="py-16 bg-[#0B1020]/60 border-y border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Live Platform Preview
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Every desk, every tranche, every receipt — in one real workspace.
            </h2>
            <p className="text-sm text-[#AAB7D1]">
              Switch tabs below to inspect Light Escrow, 24h NFEM stock clocks, and CBN FXBT exports live.
            </p>
          </div>
          <LiveCuboidShowcase />
        </div>
      </section>

      {/* SECTION 5: INSTANT 5-ROLE PILOT WORKSPACE LAUNCHER */}
      <section id="roles" className="py-16 max-w-7xl mx-auto px-4 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Interactive Role Workspaces
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
              Test Every Side of the Nigerian FX Ecosystem
            </h2>
          </div>
          <Link
            href="/signin"
            className="text-xs font-semibold text-[#5E8DFF] hover:text-white inline-flex items-center gap-1"
          >
            Or sign in with +234 Mobile OTP <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {DEMO_PERSONAS.map((p) => {
            const Icon = ROLE_ICON[p.role];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleLaunchPersona(p)}
                className="p-4 rounded-[22px] bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/60 hover:-translate-y-0.5 text-left flex flex-col justify-between min-h-[164px] transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-3">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${p.accent}22`, color: p.accent }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                    Rung {p.complianceRung}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">{p.title}</h3>
                  <p className="text-[11px] text-[#AAB7D1] mt-1 leading-snug">{p.description}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E8DFF]">
                  Launch Live <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: INTERACTIVE FAQ ACCORDION */}
      <section id="faq" className="py-16 bg-[#0B1020]/50 border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-4 lg:px-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Questions &amp; Answers
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Built for Nigerian FX reality.
            </h2>
          </div>

          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-[#05070D] border border-white/[0.09] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white">{item.q}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#5E8DFF] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#7183A6] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-[#AAB7D1] leading-relaxed border-t border-white/[0.06] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER — ZERO DEAD LINKS */}
      <footer className="border-t border-white/[0.08] py-10 px-4 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7183A6]">
          <div className="flex items-center gap-2.5">
            <CuboidLogo width={26} height={26} />
            <span className="text-white font-semibold">CUBOID FX</span>
            <span>· Non-Custodial Nigerian FX OS</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => openConcierge()}
              className="text-[#5E8DFF] hover:text-white font-medium cursor-pointer"
            >
              Interactive FX Chat
            </button>
            <Link href="/app/customer" className="hover:text-white">Customer Portal</Link>
            <Link href="/app/trade" className="hover:text-white">Broker Desk</Link>
            <Link href="/app/bdc" className="hover:text-white">BDC Tower</Link>
            <Link href="/app/compliance" className="hover:text-white">FXBT Compliance</Link>
            <Link href="/signin" className="hover:text-white">Sign In</Link>
          </div>
        </div>
      </footer>

      {/* MOBILE BOTTOM-FIRST BAR ON LANDING PAGE (Concierge First, Zero WhatsApp Push) */}
      <div
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 px-3 py-2.5 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] flex items-center gap-2"
        style={{ paddingBottom: 'calc(0.625rem + env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={() => openConcierge()}
          className="flex-1 min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
          Start FX Chat
        </button>
        <Link
          href="/app/customer"
          className="min-h-[46px] px-4 rounded-2xl bg-[#0B1020] border border-white/[0.14] text-xs font-semibold text-white flex items-center justify-center"
        >
          Portal
        </Link>
        {!isInstalled && (
          <button
            type="button"
            onClick={openInstallModal}
            aria-label="Install Cuboid PWA"
            className="min-h-[46px] px-3.5 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
