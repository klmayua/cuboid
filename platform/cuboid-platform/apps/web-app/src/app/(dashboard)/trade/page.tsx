'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Send,
  ShieldCheck,
  Clock,
  MapPin,
  Sparkles,
  ArrowRight,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Receipt,
} from 'lucide-react';
import { useAuthStore, selectUser, selectBalanceMasked } from '@/features/auth';
import {
  CBN_PURPOSE_CODES,
  parseFxChatIntent,
  matchLicensedBdcs,
  getComplianceRungLimits,
  type LicensedBdcOffer,
} from '@/lib/nigerian-fx';

const QUICK_AMOUNTS = [500, 1000, 2500, 5000, 10000];
const QUICK_CURRENCIES: ('USD' | 'GBP' | 'EUR')[] = ['USD', 'GBP', 'EUR'];

export default function ChatToTradePage() {
  const router = useRouter();
  const user = useAuthStore(selectUser);
  const balanceMasked = useAuthStore(selectBalanceMasked);

  const [chatInput, setChatInput] = useState('Need $5k USD school fees Ikeja');
  const [selectedPurpose, setSelectedPurpose] = useState<string>('P01_SCHOOL_FEES');
  const [selectedChannel, setSelectedChannel] = useState<'CASH' | 'WIRE_DOM'>('CASH');
  const [customerName, setCustomerName] = useState('');
  const [submittingBdcId, setSubmittingBdcId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentDeals, setRecentDeals] = useState<any[]>([]);

  const userState = user?.state || 'Lagos';
  const complianceRung = user?.complianceRung ?? 4;
  const rungLimits = getComplianceRungLimits(complianceRung);

  const parsed = useMemo(() => {
    const base = parseFxChatIntent(chatInput || '$5k USD', userState);
    return {
      ...base,
      purposeCode: selectedPurpose || base.purposeCode,
      channel: selectedChannel,
    };
  }, [chatInput, userState, selectedPurpose, selectedChannel]);

  const matchedBdcs = useMemo(() => matchLicensedBdcs(parsed), [parsed]);

  useEffect(() => {
    fetch('/api/trade')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data?.deals) {
          setRecentDeals(json.data.deals.slice(0, 4));
        }
      })
      .catch(() => undefined);
  }, []);

  const applyAmountChip = (amt: number) => {
    setChatInput(`Need ${parsed.currency === 'GBP' ? '£' : parsed.currency === 'EUR' ? '€' : '$'}${amt.toLocaleString()} ${parsed.currency} ${CBN_PURPOSE_CODES.find((p) => p.code === selectedPurpose)?.short || ''} ${userState}`);
  };

  const applyCurrencyChip = (curr: 'USD' | 'GBP' | 'EUR') => {
    const sym = curr === 'GBP' ? '£' : curr === 'EUR' ? '€' : '$';
    setChatInput(`Need ${sym}${parsed.amount.toLocaleString()} ${curr} ${CBN_PURPOSE_CODES.find((p) => p.code === selectedPurpose)?.short || ''} ${userState}`);
  };

  async function handleRequestTrade(bdc: LicensedBdcOffer) {
    if (!user?.orgId || !user?.id) return;
    setErrorMsg(null);
    setSubmittingBdcId(bdc.id);

    const rateInfo = bdc.rates[parsed.currency];
    const rate = parsed.side === 'BUY' ? rateInfo.sell : rateInfo.buy;

    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: user.orgId,
          actorId: user.id,
          bdcOrgId: bdc.orgId,
          side: parsed.side,
          currency: parsed.currency,
          amount: parsed.amount,
          rate,
          purposeCode: parsed.purposeCode,
          channel: parsed.channel,
          customerName: customerName || 'Walk-in Client',
          complianceRung,
          state: userState,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'Unable to create trade request');
        return;
      }
      router.push(`/deals/${json.data.id}`);
    } catch {
      setErrorMsg('Network error submitting trade request');
    } finally {
      setSubmittingBdcId(null);
    }
  }

  return (
    <div className="p-4 md:p-8 pb-44 md:pb-8 max-w-5xl mx-auto space-y-5">
      {/* Header + Benchmark Ticker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#5E8DFF]/15 border border-[#5E8DFF]/30 text-[10px] font-mono text-[#5E8DFF] uppercase tracking-wider">
              Licensed BDC Counterparty Enforced
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-medium text-[#F5F8FF]">
            Chat-to-Trade Desk
          </h1>
          <p className="text-xs md:text-sm text-[#AAB7D1]">
            Type your FX need in plain English. Cuboid matches CBN Tier 1 &amp; {userState} Tier 2 desks instantly.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#0B1020] border border-white/[0.08] font-mono tabular-nums text-xs">
          <div>
            <span className="text-[#AAB7D1] block text-[10px]">CBN NFEM Ref</span>
            <span className="text-[#F5F8FF] font-semibold">₦1,392.00</span>
          </div>
          <div className="h-6 w-px bg-white/10 mx-1" />
          <div>
            <span className="text-[#AAB7D1] block text-[10px]">Retail Mid</span>
            <span className="text-[#17C964] font-semibold">₦1,521.00</span>
          </div>
        </div>
      </div>

      {/* Compliance Ladder Guardrail Banner */}
      <div className="p-3.5 rounded-2xl bg-[#0B1020] border border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-[#5E8DFF]" />
          <div className="text-xs">
            <span className="text-[#F5F8FF] font-medium">{rungLimits.label}</span>
            <span className="text-[#AAB7D1] ml-2 font-mono tabular-nums">
              Limit: ${rungLimits.maxTradeUsd.toLocaleString()}/trade
            </span>
          </div>
        </div>
        <Link href="/trust" className="text-xs font-medium text-[#5E8DFF] hover:text-white inline-flex items-center gap-1">
          View Compliance Ladder <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Desktop Chat Input Card (mobile uses bottom-anchored thumb composer below) */}
      <div className="hidden md:block p-5 rounded-[24px] bg-white/[0.05] backdrop-blur-xl border border-white/[0.12] space-y-4">
        <div className="flex items-center gap-2 text-xs text-[#AAB7D1]">
          <Sparkles className="w-4 h-4 text-[#5E8DFF]" />
          <span>Natural-Language Request (e.g. &ldquo;need $5k USD school fees Ikeja&rdquo; or &ldquo;selling £3k wire Abuja&rdquo;)</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            aria-label="Chat to trade request"
            placeholder="Type FX request..."
            className="flex-1 min-h-[48px] px-4 py-3 rounded-[14px] bg-[#0B1020] border border-white/[0.14] text-sm text-[#F5F8FF] placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]"
          />
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            aria-label="Client name (optional)"
            placeholder="Client name (optional)"
            className="sm:w-52 min-h-[48px] px-4 py-3 rounded-[14px] bg-[#0B1020] border border-white/[0.14] text-sm text-[#F5F8FF] placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]"
          />
        </div>

        {/* 1-Tap Quick Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_CURRENCIES.map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => applyCurrencyChip(curr)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                parsed.currency === curr
                  ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/40'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.1] hover:text-white'
              }`}
            >
              {curr}
            </button>
          ))}
          <span className="text-white/15">|</span>
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => applyAmountChip(amt)}
              className={`min-h-[36px] px-3 py-1 rounded-full text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                parsed.amount === amt
                  ? 'bg-[#17C964]/20 text-[#17C964] border-[#17C964]/40'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.1] hover:text-white'
              }`}
            >
              ${amt >= 1000 ? `${amt / 1000}k` : amt}
            </button>
          ))}
        </div>

        {/* Purpose & Channel Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label htmlFor="purpose-select" className="block text-[11px] text-[#AAB7D1] mb-1">
              CBN Purpose Code
            </label>
            <select
              id="purpose-select"
              value={selectedPurpose}
              onChange={(e) => setSelectedPurpose(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-[#0B1020] border border-white/[0.12] text-xs text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
            >
              {CBN_PURPOSE_CODES.map((p) => (
                <option key={p.code} value={p.code} className="bg-[#0B1020]">
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#AAB7D1] mb-1">
              Fulfillment Channel
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['CASH', 'WIRE_DOM'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSelectedChannel(ch)}
                  className={`min-h-[44px] px-3 rounded-[14px] text-xs font-medium border transition-colors cursor-pointer ${
                    selectedChannel === ch
                      ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/40'
                      : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.12]'
                  }`}
                >
                  {ch === 'CASH' ? 'Physical Cash' : 'Dom / Wire'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Parsed Intent Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08] text-xs">
          <span className="text-[#AAB7D1]">Parsed:</span>
          <span className="px-2.5 py-1 rounded-full bg-[#0A2A66]/60 text-[#F5F8FF] font-mono">
            {parsed.side} {balanceMasked ? '•••' : `${parsed.amount.toLocaleString()} ${parsed.currency}`}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.06] text-[#AAB7D1]">
            {CBN_PURPOSE_CODES.find((p) => p.code === parsed.purposeCode)?.short || parsed.purposeLabel}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.06] text-[#AAB7D1] inline-flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#5E8DFF]" /> {parsed.state}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-[#F31260]/10 border border-[#F31260]/30 text-[#F31260] text-sm flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">{errorMsg}</p>
            <Link href="/trust" className="text-xs underline mt-1 inline-block">
              Upgrade Compliance Rung
            </Link>
          </div>
        </div>
      )}

      {/* Matched Licensed BDC Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F5F8FF] uppercase tracking-wider">
            Matched CBN-Licensed BDCs ({matchedBdcs.length})
          </h2>
          <Link href="/quotes" className="text-xs text-[#5E8DFF] hover:text-white inline-flex items-center gap-1">
            <Receipt className="w-3.5 h-3.5" /> Open Quick Quote
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matchedBdcs.map((bdc) => {
            const rateObj = bdc.rates[parsed.currency];
            const activeRate = parsed.side === 'BUY' ? rateObj.sell : rateObj.buy;
            const totalNgn = Math.round(parsed.amount * activeRate);
            const isLowTime = rateObj.nfemHoursLeft <= 5;

            return (
              <div
                key={bdc.id}
                className="p-4 md:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/40 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[#F5F8FF]">{bdc.name}</h3>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            bdc.tier === 'TIER_1'
                              ? 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/30'
                              : 'bg-[#5E8DFF]/15 text-[#5E8DFF] border-[#5E8DFF]/30'
                          }`}
                        >
                          {bdc.tier === 'TIER_1' ? 'CBN Tier 1 · National' : `CBN Tier 2 · ${bdc.licensedState}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#AAB7D1] mt-1">{bdc.address}</p>
                      <p className="text-[11px] font-mono text-[#7183A6] mt-0.5">
                        Lic: {bdc.cbnLicenseNo} · {bdc.distanceKm} km away
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-xs font-mono font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" /> {bdc.trustScore}
                      </span>
                      <p className="text-[10px] text-[#AAB7D1] mt-1">~{bdc.medianSettlementMins}m avg</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-white/[0.04] font-mono tabular-nums">
                    <div>
                      <span className="text-[10px] text-[#AAB7D1] block">Rate</span>
                      <span className="text-sm font-semibold text-[#F5F8FF]">
                        ₦{activeRate.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#AAB7D1] block">Naira Total</span>
                      <span className="text-sm font-semibold text-[#5E8DFF]">
                        {balanceMasked ? '₦ ••••••' : `₦${totalNgn.toLocaleString()}`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#AAB7D1] block">Stock</span>
                      <span className="text-xs font-medium text-[#17C964]">
                        {balanceMasked ? '•••' : `$${(rateObj.available / 1000).toFixed(0)}k`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#AAB7D1]">{rateObj.noteQuality}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono ${
                        isLowTime ? 'text-[#F5A524]' : 'text-[#AAB7D1]'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {rateObj.nfemHoursLeft}h left in 24h window
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submittingBdcId !== null}
                    onClick={() => handleRequestTrade(bdc)}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 text-xs font-semibold text-white hover:border-[#5E8DFF] transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingBdcId === bdc.id ? 'Locking Rate...' : 'Lock Rate & Request Deal'}
                  </button>
                  <Link
                    href={`/quotes?amount=${parsed.amount}&currency=${parsed.currency}&rate=${activeRate}&purpose=${parsed.purposeCode}`}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-[#F5F8FF] hover:bg-white/[0.12] flex items-center justify-center"
                  >
                    Quote
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Active Deals */}
      {recentDeals.length > 0 && (
        <div className="p-4 md:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F5F8FF]">Active Settlements &amp; Receipts</h2>
            <Link href={`/deals/${recentDeals[0].id}`} className="text-xs text-[#5E8DFF]">
              Open Latest →
            </Link>
          </div>
          <div className="space-y-2">
            {recentDeals.map((d) => (
              <Link
                key={d.id}
                href={`/deals/${d.id}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 flex-shrink-0 ${
                      d.status === 'FX_DELIVERED_RECEIPT_ISSUED' ? 'text-[#17C964]' : 'text-[#00B8D9]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F5F8FF] truncate">
                      {d.customerName} · {d.bdcName}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#AAB7D1]">
                      {balanceMasked ? '•••' : `${Number(d.amount).toLocaleString()} ${d.currency} @ ₦${d.rate}`}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/[0.06] text-[#5E8DFF] flex-shrink-0">
                  {d.status.replace(/_/g, ' ')}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Compact Purpose / Channel / Parsed Bar (scrollable in flow) */}
      <div className="md:hidden p-3.5 rounded-[20px] bg-white/[0.04] border border-white/[0.08] space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="CBN Purpose Code"
            value={selectedPurpose}
            onChange={(e) => setSelectedPurpose(e.target.value)}
            className="min-h-[40px] px-2.5 rounded-xl bg-[#0B1020] border border-white/[0.12] text-xs text-[#F5F8FF]"
          >
            {CBN_PURPOSE_CODES.map((p) => (
              <option key={p.code} value={p.code} className="bg-[#0B1020]">
                {p.short}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-1">
            {(['CASH', 'WIRE_DOM'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setSelectedChannel(ch)}
                className={`min-h-[40px] px-2 rounded-xl text-[11px] font-medium border ${
                  selectedChannel === ch
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/40'
                    : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
                }`}
              >
                {ch === 'CASH' ? 'Cash' : 'Wire'}
              </button>
            ))}
          </div>
        </div>
        <input
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          aria-label="Client name (optional)"
          placeholder="Client name (optional)"
          className="w-full min-h-[40px] px-3 rounded-xl bg-[#0B1020] border border-white/[0.12] text-xs text-[#F5F8FF] placeholder-[#7183A6]"
        />
      </div>

      {/* Mobile Bottom-First Chat-to-Trade Dock (Thumb Zone) */}
      <div
        className="md:hidden fixed left-0 right-0 z-40 px-3 pt-2 pb-2 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] space-y-2"
        style={{ bottom: 'calc(4.05rem + env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_CURRENCIES.map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => applyCurrencyChip(curr)}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-mono font-semibold border shrink-0 ${
                parsed.currency === curr
                  ? 'bg-[#5E8DFF]/25 text-[#5E8DFF] border-[#5E8DFF]/45'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
              }`}
            >
              {curr}
            </button>
          ))}
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => applyAmountChip(amt)}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-mono tabular-nums border shrink-0 ${
                parsed.amount === amt
                  ? 'bg-[#17C964]/20 text-[#17C964] border-[#17C964]/45'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
              }`}
            >
              ${amt >= 1000 ? `${amt / 1000}k` : amt}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            aria-label="Mobile chat to trade request"
            placeholder="Need $5k USD school fees Ikeja..."
            className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#0B1020] border border-white/[0.16] text-xs text-[#F5F8FF] placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]"
          />
          <span className="px-2.5 py-2 rounded-2xl bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-[11px] font-mono text-[#5E8DFF] shrink-0">
            {parsed.side} {parsed.currency}
          </span>
        </div>
      </div>
    </div>
  );
}
