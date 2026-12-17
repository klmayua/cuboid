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
  Home,
  TrendingUp,
  LayoutGrid,
  User,
  X,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { CuboidChatHeroPhone } from '@/components/os/CuboidChatHeroPhone';
import { LiveCuboidShowcase } from '@/components/os/LiveCuboidShowcase';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, FxCurrency, MarketRate, UserRole } from '@/lib/engine/types';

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
    title: 'Bank FX queues or WhatsApp guesswork.',
    desc: 'Commercial banks control official EFEMS/Form A windows with days-long delays, pushing 70% to 80% of tuition, medical, and SME demand into unverified WhatsApp chats.',
  },
  {
    num: '02',
    title: 'Fake NIP alerts and third-party scams.',
    desc: 'Reused NIBSS transfer screenshots and mismatched third-party senders drain millions from brokers and BDC vaults every month.',
  },
  {
    num: '03',
    title: 'Post-recapitalization CBN Tier 1 & 2 rules.',
    desc: 'Recapitalized ₦2B Tier 1 nationwide and ₦500M Tier 2 single-state BDCs face strict boundary enforcement, BVN/NIN capture, and zero-tolerance BOFIA scrutiny.',
  },
  {
    num: '04',
    title: '24-hour NFEM clock and manual filing.',
    desc: 'Licensed desks must clear NFEM allocations within 24 hours while still keying daily CBN FXBT returns and NFIU goAML reports into Excel by hand.',
  },
];

const OUTCOMES = [
  {
    title: 'Embedded OgaChat AI Desk right inside Cuboid',
    desc: 'Powered by OGAMI AI. Ask any CBN or rate question, type "$5k school fees Lagos" or "₦5m to USD", compare firm BDC offers, and settle end-to-end without ever leaving Cuboid.',
  },
  {
    title: 'Verified CBN Tier 1 and Tier 2 BDCs only',
    desc: 'Every trade routes strictly through a verified ₦2B Tier 1 nationwide or ₦500M Tier 2 same-state licensed BDC with automatic geographic compliance.',
  },
  {
    title: '4-step Non-Custodial Light Escrow & NIP Shield',
    desc: 'Split transfers across Nigeria\'s ₦5M NIP cap, block duplicate 30-digit NIBSS Session IDs (HTTP 409), and flag third-party senders before FX releases.',
  },
  {
    title: 'Scannable QR CBN Digital Receipts',
    desc: 'Every settled deal signs an ISO QR receipt linking BDC license, customer BVN/NIN KYC, NIP proof, and a SHA-256 tamper-evident audit hash.',
  },
  {
    title: 'Live 24-hour NFEM vault clocks & Inter-BDC trading',
    desc: 'Green (>12h), Amber (<6h), and Red (<2h) inventory countdowns let BDCs rebalance excess USD/GBP/EUR across licensed desks before expiry.',
  },
  {
    title: '1-click CBN FXBT CSV and NFIU goAML XML',
    desc: 'Regulatory packets compile directly from settled Light Escrow records so BDC compliance teams eliminate hours of manual spreadsheet entry.',
  },
];

const FAQS = [
  {
    q: 'Do I have to leave Cuboid or move to WhatsApp to complete an exchange?',
    a: 'No. Our embedded OgaChat AI Desk (powered by OGAMI) answers your CBN and rate questions, gathers currency, amount, purpose, state, and cash or wire delivery, shows live CBN-licensed BDC offers, locks your rate for 20 minutes, verifies your NIP transfer, and signs your QR receipt inside Cuboid.',
  },
  {
    q: 'Why use Cuboid instead of a commercial bank or an informal WhatsApp broker?',
    a: 'Banks prioritize corporate EFEMS flows and tie retail buyers up in multi-day Form A queues, while WhatsApp brokers offer zero rate transparency, zero receipt, and high fake-alert risk. Cuboid delivers WhatsApp-speed execution (~8 minutes median) strictly through verified CBN-licensed BDCs with non-custodial Light Escrow.',
  },
  {
    q: 'Does Cuboid hold or custody my Naira or foreign currency?',
    a: 'Never. Cuboid is a non-custodial FX coordination and verification network. Naira settles directly to the CBN-licensed BDC bank account while Light Escrow verifies your 30-digit NIBSS NIP Session ID against replay fraud.',
  },
  {
    q: 'How do independent FX brokers operate compliantly on Cuboid?',
    a: 'Through our 5-Rung Progressive Compliance Ladder. Brokers start with quote and client CRM tools at Rung 2, verify NIN/BVN at Rung 3 ($5k/trade), and activate a BOFIA s.57(1) Authorized Agent Umbrella under a sponsoring CBN-licensed BDC at Rung 4 ($50k/trade).',
  },
  {
    q: 'Can I install Cuboid on my iPhone or Android phone?',
    a: 'Yes. Tap Install App in the top bar or Menu sheet to add Cuboid FX to your home screen with instant launch, offline quote drafts, privacy balance masking, and mobile bottom-first navigation.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const { switchPersona, openConcierge, isInstalled, openInstallModal } = useCuboidOs();
  const [rates, setRates] = useState<MarketRate[]>([]);
  const [nfemRef, setNfemRef] = useState(1392);
  const [selectedCurr, setSelectedCurr] = useState<FxCurrency>('USD');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    setMobileMenuOpen(false);
    const dest = await switchPersona(p);
    router.push(dest);
  }

  const activeRate = rates.find((r) => r.currency === selectedCurr) ?? {
    currency: selectedCurr,
    pair: `${selectedCurr}/NGN`,
    nfemRef: selectedCurr === 'GBP' ? 1780 : selectedCurr === 'EUR' ? 1495 : 1392,
    buy: selectedCurr === 'GBP' ? 1924 : selectedCurr === 'EUR' ? 1607 : 1515,
    sell: selectedCurr === 'GBP' ? 1938 : selectedCurr === 'EUR' ? 1619 : 1524,
    wireSell: selectedCurr === 'GBP' ? 1940 : selectedCurr === 'EUR' ? 1621 : 1526,
    change24hPct: 0.42,
    spreadNgn: 9,
    updatedAt: '',
    publishedBy: 'Abbufx BDC Ltd',
  };

  return (
    <div id="top" className="min-h-screen bg-[#05070D] text-[#F5F8FF] pb-28 lg:pb-0">
      {/* Desktop Top Market Strip */}
      <div className="hidden lg:block bg-[#0B1020] border-b border-white/[0.07] px-8 py-2.5 text-[11px] font-mono tabular-nums">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <span className="inline-flex items-center gap-2 text-[#17C964]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#17C964] animate-pulse" />
              CBN NFEM Ref ₦{nfemRef.toLocaleString()}
            </span>
            {rates.map((r) => (
              <span key={r.pair} className="text-[#AAB7D1]">
                {r.pair} <strong className="text-white">₦{r.buy} / ₦{r.sell}</strong>
              </span>
            ))}
          </div>
          <span className="text-[#5E8DFF]">Non-Custodial · CBN Tier 1 &amp; Tier 2 Network</span>
        </div>
      </div>

      {/* PROPER Mobile Top Header: LOGO DEAD-CENTER TOP */}
      <header
        className="lg:hidden sticky top-0 z-40 bg-[#05070D]/95 backdrop-blur-xl border-b border-white/[0.07]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-16 px-4 grid grid-cols-[44px_1fr_44px] items-center">
          {/* Left slot: Install App (or Live dot if installed) */}
          {!isInstalled ? (
            <button
              type="button"
              onClick={openInstallModal}
              aria-label="Install Cuboid FX App"
              className="w-11 h-11 rounded-xl bg-[#0A2A66]/50 border border-[#5E8DFF]/40 text-[#5E8DFF] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          ) : (
            <span className="w-11 h-11 flex items-center justify-center" aria-hidden>
              <span className="w-2 h-2 rounded-full bg-[#17C964]" />
            </span>
          )}

          {/* Center slot: Brand Logo Centered */}
          <Link href="/" className="justify-self-center flex items-center gap-2.5">
            <CuboidLogo width={28} height={28} />
            <span className="text-base font-bold tracking-tight text-white">CUBOID</span>
          </Link>

          {/* Right slot: Sign In */}
          <Link
            href="/signin"
            aria-label="Sign in"
            className="w-11 h-11 justify-self-end rounded-xl bg-white/[0.05] border border-white/[0.10] text-[#CBD5E1] flex items-center justify-center active:scale-95 transition-transform"
          >
            <User className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Desktop Header */}
      <header className="hidden lg:block sticky top-0 z-40 bg-[#05070D]/90 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-8 h-[76px] flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3">
            <CuboidLogo width={32} height={32} />
            <div>
              <span className="text-base font-bold tracking-tight text-white block leading-none">
                CUBOID
              </span>
              <span className="text-[10px] font-mono text-[#5E8DFF] uppercase tracking-wider">
                Verified FX OS
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-8 text-xs font-medium text-[#AAB7D1]">
            <a href="#rates" className="hover:text-white transition-colors">Live Rates</a>
            <a href="#problem" className="hover:text-white transition-colors">Why Cuboid</a>
            <a href="#live-os" className="hover:text-white transition-colors">Live Platform</a>
            <a href="#roles" className="hover:text-white transition-colors">Demo Roles</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            <Link href="/app/bdcs" className="hover:text-white transition-colors">Licensed BDCs</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {!isInstalled && (
              <button
                type="button"
                onClick={openInstallModal}
                className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.12] text-xs font-medium text-[#5E8DFF] inline-flex items-center gap-1.5 hover:bg-white/[0.08] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </button>
            )}
            <Link
              href="/signin"
              className="min-h-[42px] px-4 rounded-xl bg-white/[0.05] border border-white/[0.10] text-xs font-medium text-white inline-flex items-center hover:bg-white/[0.09]"
            >
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => openConcierge()}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:border-[#5E8DFF] cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
              <span>Start FX Chat</span>
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 1: GENEROUS WHITESPACE HERO + ANIMATED PHONE */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-25 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #123E91 0%, transparent 70%)' }}
        />

        <div className="relative max-w-7xl mx-auto px-5 lg:px-10 pt-12 lg:pt-24 pb-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-center">
            <div className="lg:col-span-7 space-y-7">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0A2A66]/55 border border-[#5E8DFF]/35 text-[11px] font-mono text-[#5E8DFF] uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Nigeria&apos;s Non-Bank FX Desk · OgaChat AI
              </span>

              <h1 className="text-[36px] sm:text-5xl lg:text-[56px] font-bold tracking-tight text-white leading-[1.06]">
                Skip bank FX queues and WhatsApp chaos.{' '}
                <span className="text-[#5E8DFF]">Settle with licensed BDCs in minutes.</span>
              </h1>

              <p className="text-base lg:text-lg text-[#AAB7D1] max-w-xl leading-relaxed">
                Banks dominate official EFEMS windows while 70% of retail FX still moves blindly on WhatsApp. Our embedded OgaChat AI Desk checks live CBN Tier 1 and Tier 2 BDC liquidity, locks firm rates in 60 seconds, blocks fake NIP screenshots, and signs your scannable CBN QR receipt inside Cuboid.
              </p>

              <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => openConcierge()}
                  className="min-h-[54px] px-7 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/65 shadow-[0_12px_36px_rgba(18,62,145,0.45)] text-sm font-semibold text-white inline-flex items-center justify-center gap-2.5 hover:border-[#5E8DFF] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
                  Start Guided Exchange
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  href="/app/customer"
                  className="min-h-[54px] px-7 rounded-2xl bg-[#0B1020] border border-white/[0.14] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 hover:border-[#5E8DFF]/50 transition-colors"
                >
                  Open Customer Portal
                </Link>
              </div>

              <p className="text-xs text-[#7183A6]">
                Non-custodial Light Escrow · Live CBN NFEM and retail rates · Free to compare desks.
              </p>

              {/* Airy 4-Item Trust Row */}
              <ul className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-6 border-t border-white/[0.08]">
                {[
                  { icon: Clock, strong: '~8 mins', sub: 'Median settle' },
                  { icon: ShieldCheck, strong: '82 BDCs', sub: 'CBN Tier 1 & 2' },
                  { icon: Lock, strong: 'NIP Shield', sub: 'Zero replay fraud' },
                  { icon: Zap, strong: '24/7 Live', sub: 'In-app Concierge' },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <li key={t.strong} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0B1020] border border-white/[0.08] flex items-center justify-center shrink-0">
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

            <div className="lg:col-span-5">
              <CuboidChatHeroPhone />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1B: INTERACTIVE LIVE RATE BOARD */}
      <section id="rates" className="scroll-mt-24 py-16 lg:py-20 border-t border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 lg:px-10">
          <div className="p-6 lg:p-10 rounded-[30px] bg-[#0B1020] border border-white/[0.09] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[#17C964]">
                Live Desk Benchmarks
              </span>
              <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
                Real Nigerian spreads, updated by licensed desks.
              </h2>
              <p className="text-sm text-[#AAB7D1] leading-relaxed">
                Compare CBN NFEM reference rates against firm retail cash and domiciliary wire prices before you commit.
              </p>
              <div className="flex gap-2 pt-2">
                {(['USD', 'GBP', 'EUR'] as FxCurrency[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCurr(c)}
                    className={`min-h-[42px] px-4 rounded-xl font-mono text-xs font-bold border cursor-pointer transition-colors ${
                      selectedCurr === c
                        ? 'bg-[#0A2A66]/70 text-[#5E8DFF] border-[#5E8DFF]/60'
                        : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10] hover:text-white'
                    }`}
                  >
                    {c}/NGN
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-1.5">
                <span className="text-xs text-[#7183A6]">CBN NFEM Reference</span>
                <p className="text-2xl font-mono font-bold text-white tabular-nums">
                  ₦{activeRate.nfemRef.toLocaleString()}
                </p>
                <span className="text-[11px] font-mono text-[#7183A6]">Official window</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-1.5">
                <span className="text-xs text-[#7183A6]">Desk Buy ({selectedCurr})</span>
                <p className="text-2xl font-mono font-bold text-[#5E8DFF] tabular-nums">
                  ₦{activeRate.buy.toLocaleString()}
                </p>
                <span className="text-[11px] font-mono text-[#AAB7D1]">When you sell FX</span>
              </div>
              <div className="p-5 rounded-2xl bg-[#05070D] border border-[#17C964]/30 space-y-1.5">
                <span className="text-xs text-[#7183A6]">Desk Sell ({selectedCurr})</span>
                <p className="text-2xl font-mono font-bold text-[#17C964] tabular-nums">
                  ₦{activeRate.sell.toLocaleString()}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const sym = selectedCurr === 'GBP' ? '£' : selectedCurr === 'EUR' ? '€' : '$';
                    openConcierge(`Buy ${sym}2,500 ${selectedCurr} Lagos`);
                  }}
                  className="text-[11px] font-semibold text-[#17C964] inline-flex items-center gap-1 hover:underline cursor-pointer"
                >
                  Lock in OgaChat <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: REAL TALK (THE PROBLEM) */}
      <section id="problem" className="scroll-mt-24 py-20 lg:py-28 bg-[#0B1020]/55 border-y border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-4">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Real Talk
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Informal FX workflows cost you rate, speed, and peace of mind.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB7D1] leading-relaxed">
              Whether you are paying UK tuition, settling an SME supplier invoice, brokering deals in Ikeja, or running a CBN-licensed BDC vault, fragmented chats break trust.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROBLEMS.map((p) => (
              <div
                key={p.num}
                className="p-6 rounded-[24px] bg-[#05070D] border border-white/[0.08] flex flex-col justify-between space-y-6"
              >
                <span className="text-xs font-mono font-bold text-[#5E8DFF]">{p.num}</span>
                <div className="space-y-2.5">
                  <h3 className="text-base font-bold text-white leading-snug">{p.title}</h3>
                  <p className="text-xs sm:text-sm text-[#AAB7D1] leading-relaxed">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: THE FIX (STICKY LEFT + OUTCOMES RIGHT) */}
      <section className="py-20 lg:py-28 max-w-7xl mx-auto px-5 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#17C964]">
              The Fix
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-tight">
              One intelligent desk from first question to CBN QR receipt.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB7D1] leading-relaxed">
              Cuboid pairs conversational ease with regulated Nigerian FX infrastructure. Users stay inside the platform from quote discovery through Light Escrow settlement, while BDCs automate 24h NFEM tracking and FXBT/goAML reporting.
            </p>
            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openConcierge('Check today’s live rates')}
                className="min-h-[48px] px-6 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                Check Live Rates in Chat <ArrowRight className="w-4 h-4" />
              </button>
              <Link
                href="/app/compliance"
                className="min-h-[48px] px-5 rounded-2xl bg-white/[0.05] border border-white/[0.12] text-xs font-semibold text-white inline-flex items-center gap-2 hover:bg-white/[0.09]"
              >
                <Layers className="w-4 h-4 text-[#5E8DFF]" /> 5-Rung Ladder
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {OUTCOMES.map((o) => (
              <div
                key={o.title}
                className="p-6 rounded-[24px] bg-[#0B1020] border border-white/[0.08] hover:border-[#5E8DFF]/35 transition-colors flex gap-4 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-[#17C964]/15 border border-[#17C964]/40 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-4 h-4 text-[#17C964]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">{o.title}</h3>
                  <p className="text-xs sm:text-sm text-[#AAB7D1] leading-relaxed">{o.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: ALIVE PLATFORM PREVIEW */}
      <section id="live-os" className="scroll-mt-24 py-20 lg:py-28 bg-[#0B1020]/55 border-y border-white/[0.07]">
        <div className="max-w-7xl mx-auto px-5 lg:px-10 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Live Platform Preview
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Every desk, every tranche, every receipt in one workspace.
            </h2>
            <p className="text-sm sm:text-base text-[#AAB7D1]">
              Switch tabs below to inspect Light Escrow, 24h NFEM stock clocks, and CBN FXBT exports live.
            </p>
          </div>
          <LiveCuboidShowcase />
        </div>
      </section>

      {/* SECTION 5: 5-ROLE WORKSPACE LAUNCHER */}
      <section id="roles" className="scroll-mt-24 py-20 lg:py-28 max-w-7xl mx-auto px-5 lg:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Interactive Workspaces
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Test every side of the Nigerian FX network.
            </h2>
          </div>
          <Link
            href="/signin"
            className="text-xs font-semibold text-[#5E8DFF] hover:text-white inline-flex items-center gap-1.5"
          >
            Or sign in with +234 Mobile OTP <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {DEMO_PERSONAS.map((p) => {
            const Icon = ROLE_ICON[p.role];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleLaunchPersona(p)}
                className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.09] hover:border-[#5E8DFF]/55 hover:-translate-y-0.5 text-left flex flex-col justify-between min-h-[180px] transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between w-full mb-4">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${p.accent}20`, color: p.accent }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                    Rung {p.complianceRung}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-white">{p.title}</h3>
                  <p className="text-xs text-[#AAB7D1] leading-snug">{p.description}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#5E8DFF]">
                  Launch Live <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 6: INTERACTIVE FAQ ACCORDION */}
      <section id="faq" className="scroll-mt-24 py-20 lg:py-28 bg-[#0B1020]/50 border-t border-white/[0.07]">
        <div className="max-w-3xl mx-auto px-5 lg:px-10 space-y-8">
          <div className="text-center space-y-2.5">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5E8DFF]">
              Questions &amp; Answers
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Built for Nigerian FX reality.
            </h2>
          </div>

          <div className="space-y-3">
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
                    className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-semibold text-white">{item.q}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#5E8DFF] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#7183A6] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-xs sm:text-sm text-[#AAB7D1] leading-relaxed border-t border-white/[0.06] pt-4">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="border-t border-white/[0.08] py-12 px-5 lg:px-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-[#7183A6]">
          <div className="flex items-center gap-2.5">
            <CuboidLogo width={26} height={26} />
            <span className="text-white font-semibold">CUBOID FX</span>
            <span>· Non-Custodial Nigerian FX OS</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => openConcierge()}
              className="text-[#5E8DFF] hover:text-white font-semibold cursor-pointer"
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

      {/* PROPER 5-TAB MOBILE BOTTOM-FIRST NAVBAR (< lg) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#05070D]/96 backdrop-blur-2xl border-t border-white/[0.10]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="h-[68px] px-2 grid grid-cols-5 items-center">
          <a
            href="#top"
            className="flex flex-col items-center justify-center min-h-[52px] text-[#5E8DFF] active:scale-95 transition-transform"
          >
            <span className="block w-4 h-1 rounded-full bg-[#5E8DFF] mb-1" />
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Home</span>
          </a>

          <a
            href="#rates"
            className="flex flex-col items-center justify-center min-h-[52px] text-[#AAB7D1] active:scale-95 transition-transform"
          >
            <span className="block w-4 h-1 rounded-full bg-transparent mb-1" />
            <TrendingUp className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Rates</span>
          </a>

          <button
            type="button"
            onClick={() => openConcierge()}
            className="flex flex-col items-center justify-center -mt-6 min-h-[52px] cursor-pointer"
          >
            <div className="relative w-[52px] h-[52px] rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/70 shadow-[0_8px_28px_rgba(94,141,255,0.45)] flex items-center justify-center active:scale-95 transition-transform">
              <MessageSquareText className="w-5 h-5 text-white" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#17C964] border-2 border-[#05070D] absolute -top-0.5 -right-0.5" />
            </div>
            <span className="text-[10px] font-semibold text-[#5E8DFF] mt-1">FX Chat</span>
          </button>

          <Link
            href="/app/customer"
            className="flex flex-col items-center justify-center min-h-[52px] text-[#AAB7D1] active:scale-95 transition-transform"
          >
            <span className="block w-4 h-1 rounded-full bg-transparent mb-1" />
            <Wallet className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Portal</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu and install options"
            className="flex flex-col items-center justify-center min-h-[52px] text-[#AAB7D1] active:scale-95 transition-transform cursor-pointer"
          >
            <span className="block w-4 h-1 rounded-full bg-transparent mb-1" />
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Menu (Landing Page) */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Cuboid Menu"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] overflow-y-auto rounded-t-[30px] bg-[#0B1020] border-t border-white/[0.14] p-6 space-y-5 shadow-2xl"
            style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CuboidLogo width={26} height={26} />
                <span className="text-base font-bold text-white">Cuboid FX Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[42px] min-h-[42px] rounded-xl bg-white/[0.06] flex items-center justify-center text-[#AAB7D1]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openInstallModal();
                }}
                className="w-full min-h-[52px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#5E8DFF]" />
                Install Cuboid FX App
              </button>
            )}

            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#7183A6]">
                Launch Role Workspace
              </p>
              {DEMO_PERSONAS.map((p) => {
                const Icon = ROLE_ICON[p.role];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleLaunchPersona(p)}
                    className="w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${p.accent}20`, color: p.accent }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-medium text-white">{p.title}</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#5E8DFF]" />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <Link
                href="/app/bdcs"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] text-[#CBD5E1] flex items-center justify-center"
              >
                Licensed BDCs
              </Link>
              <Link
                href="/signin"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] text-[#CBD5E1] flex items-center justify-center"
              >
                +234 OTP Sign In
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
