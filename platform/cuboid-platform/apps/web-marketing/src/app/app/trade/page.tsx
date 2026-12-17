'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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
  MessageSquareText,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import {
  CBN_PURPOSE_CODES,
  LICENSED_BDC_OFFERS,
  NIGERIAN_STATES,
  getComplianceRungLimits,
  matchLicensedBdcs,
  parseFxChatIntent,
} from '@/lib/engine/nigerian-fx';
import { mergeDeals, upsertClientDeal } from '@/lib/client-deals';
import type { DealRecord, FxCurrency, LicensedBdcOffer } from '@/lib/engine/types';

const QUICK_AMOUNTS = [500, 1000, 2500, 5000, 10000];
const QUICK_CURRENCIES: FxCurrency[] = ['USD', 'GBP', 'EUR'];

export default function ChatToTradePage() {
  const router = useRouter();
  const { user, balanceMasked, openConcierge } = useCuboidOs();

  const [chatInput, setChatInput] = useState('Need $5k USD school fees Ikeja Lagos');
  const [selectedPurpose, setSelectedPurpose] = useState<string>('P01_SCHOOL_FEES');
  const [selectedChannel, setSelectedChannel] = useState<'CASH' | 'WIRE_DOM'>('CASH');
  const [selectedState, setSelectedState] = useState<string>(user.state || 'Lagos');
  const [customerName, setCustomerName] = useState('Adebayo Ogunleye');
  const [liveBdcs, setLiveBdcs] = useState<LicensedBdcOffer[]>(LICENSED_BDC_OFFERS);
  const [recentDeals, setRecentDeals] = useState<DealRecord[]>([]);
  const [nfemRef, setNfemRef] = useState(1392);
  const [retailMid, setRetailMid] = useState(1521);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rungLimits = getComplianceRungLimits(user.complianceRung);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const client = sp.get('client');
      const curr = sp.get('currency') as FxCurrency | null;
      const amt = sp.get('amount');
      if (client) setCustomerName(client);
      if (curr || amt) {
        const c = curr && ['USD', 'GBP', 'EUR'].includes(curr) ? curr : 'USD';
        const sym = c === 'GBP' ? '£' : c === 'EUR' ? '€' : '$';
        setChatInput(`Need ${sym}${amt || '5000'} ${c} ${user.state}`);
      }
    }

    fetch('/api/trade')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          if (Array.isArray(json.data.bdcs)) setLiveBdcs(json.data.bdcs);
          if (Array.isArray(json.data.deals)) {
            setRecentDeals(mergeDeals(json.data.deals).slice(0, 6));
          }
          if (Array.isArray(json.data.rates) && json.data.rates[0]) {
            setNfemRef(json.data.rates[0].nfemRef);
            setRetailMid(Math.round((json.data.rates[0].buy + json.data.rates[0].sell) / 2));
          }
        }
      })
      .catch(() => {
        setRecentDeals(mergeDeals([]).slice(0, 6));
      });
  }, [user.state]);

  function handleChatInputChange(val: string) {
    setChatInput(val);
    const lower = val.toLowerCase();
    const next = parseFxChatIntent(val, selectedState || user.state);
    if (/\b(school|tuition|fees|med|hospital|clinic|pta|travel|flight|bta|business|import|supplier|sme|upkeep|family)\b/.test(lower)) {
      setSelectedPurpose(next.purposeCode);
    }
    if (/\b(wire|dom|domiciliary|transfer|swift)\b/.test(lower)) {
      setSelectedChannel('WIRE_DOM');
    } else if (/\b(cash|vault|bills|pickup)\b/.test(lower)) {
      setSelectedChannel('CASH');
    }
    if (/\b(abuja|wuse|fct|maitama|kano|ph|port harcourt|rivers|ibadan|oyo|lagos|ikeja|vi|lekki|ikoyi)\b/.test(lower)) {
      setSelectedState(next.state);
    }
  }

  const parsed = useMemo(() => {
    const base = parseFxChatIntent(chatInput || '$5k USD', selectedState || user.state);
    return {
      ...base,
      purposeCode: selectedPurpose || base.purposeCode,
      channel: selectedChannel,
      state: selectedState || base.state,
    };
  }, [chatInput, selectedState, user.state, selectedPurpose, selectedChannel]);

  const matchedBdcs = useMemo(() => {
    const valid = matchLicensedBdcs(parsed).map((m) => liveBdcs.find((b) => b.id === m.id) || m);
    return valid;
  }, [parsed, liveBdcs]);

  function applySide(side: 'BUY' | 'SELL') {
    const sym = parsed.currency === 'GBP' ? '£' : parsed.currency === 'EUR' ? '€' : '$';
    const shortPurpose = CBN_PURPOSE_CODES.find((p) => p.code === selectedPurpose)?.short ?? '';
    setChatInput(
      `${side === 'SELL' ? 'Selling' : 'Need'} ${sym}${parsed.amount.toLocaleString()} ${parsed.currency} ${shortPurpose} ${selectedChannel === 'WIRE_DOM' ? 'wire' : 'cash'} ${parsed.state}`
    );
  }

  function applyAmount(amt: number) {
    const sym = parsed.currency === 'GBP' ? '£' : parsed.currency === 'EUR' ? '€' : '$';
    const shortPurpose = CBN_PURPOSE_CODES.find((p) => p.code === selectedPurpose)?.short ?? '';
    setChatInput(
      `${parsed.side === 'SELL' ? 'Selling' : 'Need'} ${sym}${amt.toLocaleString()} ${parsed.currency} ${shortPurpose} ${parsed.state}`
    );
  }

  function applyCurrency(curr: FxCurrency) {
    const sym = curr === 'GBP' ? '£' : curr === 'EUR' ? '€' : '$';
    const shortPurpose = CBN_PURPOSE_CODES.find((p) => p.code === selectedPurpose)?.short ?? '';
    setChatInput(
      `${parsed.side === 'SELL' ? 'Selling' : 'Need'} ${sym}${parsed.amount.toLocaleString()} ${curr} ${shortPurpose} ${parsed.state}`
    );
  }

  async function handleLockTrade(bdc: LicensedBdcOffer) {
    setErrorMsg(null);
    setSubmittingId(bdc.id);
    const rateInfo = bdc.rates[parsed.currency];
    const activeRate = parsed.side === 'BUY' ? rateInfo.sell : rateInfo.buy;

    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerOrgId: user.orgId,
          brokerName: `${user.name} (Rung ${user.complianceRung})`,
          bdcOrgId: bdc.orgId,
          side: parsed.side,
          currency: parsed.currency,
          amount: parsed.amount,
          rate: activeRate,
          purposeCode: parsed.purposeCode,
          channel: parsed.channel,
          customerName: customerName || 'Walk-in Client',
          complianceRung: Math.max(user.complianceRung, 3),
          state: parsed.state,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'Trade rejected by compliance engine.');
        return;
      }
      upsertClientDeal(json.data);
      router.push(`/app/deals/${json.data.id}`);
    } catch {
      setErrorMsg('Network error locking trade.');
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="p-4 lg:p-8 pb-44 lg:pb-10 max-w-5xl mx-auto space-y-5">
      {/* Header + Live Benchmark */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[10px] font-mono text-[#5E8DFF] uppercase tracking-wider mb-1.5">
            CBN Tier 1 &amp; {parsed.state} Tier 2 Enforced
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Chat-to-Trade Desk
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            Type any FX order in plain English. Lock a rate with a CBN-licensed BDC into 4-step Light Escrow.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#0B1020] border border-white/[0.08] font-mono tabular-nums text-xs shrink-0">
          <div>
            <span className="text-[#7183A6] block text-[10px]">CBN NFEM Ref</span>
            <span className="text-white font-semibold">₦{nfemRef.toLocaleString('en-NG')}</span>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <span className="text-[#7183A6] block text-[10px]">Retail Mid</span>
            <span className="text-[#17C964] font-semibold">₦{retailMid.toLocaleString('en-NG')}</span>
          </div>
        </div>
      </div>

      {/* Compliance Guardrail Bar */}
      <div className="p-3.5 rounded-2xl bg-[#0B1020] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <Lock className="w-4 h-4 text-[#5E8DFF]" />
          <span className="text-white font-medium">{rungLimits.label}</span>
          <span className="font-mono text-[#AAB7D1]">
            · Cap: ${rungLimits.maxTradeUsd.toLocaleString()}/trade
          </span>
        </div>
        <Link
          href="/app/compliance"
          className="text-xs font-medium text-[#5E8DFF] hover:text-white inline-flex items-center gap-1"
        >
          Compliance Ladder <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Desktop Chat Input Card */}
      <div className="hidden lg:block p-5 rounded-[24px] bg-white/[0.04] border border-white/[0.12] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#AAB7D1]">
            <Sparkles className="w-4 h-4 text-[#5E8DFF]" />
            <span>Natural Language Parser: try &ldquo;selling £3k medical wire Abuja&rdquo; or &ldquo;need $10k SME import Lagos&rdquo;</span>
          </div>
          <button
            type="button"
            onClick={() => openConcierge(chatInput)}
            className="min-h-[36px] px-3.5 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:border-[#5E8DFF] cursor-pointer shrink-0"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
            Open in Oga&apos;mi AI Chat
          </button>
        </div>

        <div className="flex gap-2.5">
          <div className="grid grid-cols-2 rounded-[14px] bg-[#0B1020] border border-white/[0.14] p-1 shrink-0">
            {(['BUY', 'SELL'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => applySide(s)}
                className={`px-3.5 rounded-[10px] text-xs font-mono font-bold cursor-pointer ${
                  parsed.side === s
                    ? s === 'BUY'
                      ? 'bg-[#17C964]/20 text-[#17C964]'
                      : 'bg-[#F5A524]/20 text-[#F5A524]'
                    : 'text-[#7183A6]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => handleChatInputChange(e.target.value)}
            aria-label="Chat to trade request"
            className="flex-1 min-h-[48px] px-4 rounded-[14px] bg-[#0B1020] border border-white/[0.14] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
          />
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Client name"
            aria-label="Client name"
            className="w-52 min-h-[48px] px-4 rounded-[14px] bg-[#0B1020] border border-white/[0.14] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {QUICK_CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => applyCurrency(c)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-mono font-semibold border cursor-pointer ${
                parsed.currency === c
                  ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
              }`}
            >
              {c}
            </button>
          ))}
          <span className="text-white/15">|</span>
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => applyAmount(amt)}
              className={`min-h-[36px] px-3 rounded-full text-xs font-mono border cursor-pointer ${
                parsed.amount === amt
                  ? 'bg-[#17C964]/20 text-[#17C964] border-[#17C964]/45'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
              }`}
            >
              ${amt >= 1000 ? `${amt / 1000}k` : amt}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <select
            value={selectedPurpose}
            onChange={(e) => setSelectedPurpose(e.target.value)}
            aria-label="CBN Purpose Code"
            className="min-h-[44px] px-3.5 rounded-[14px] bg-[#0B1020] border border-white/[0.12] text-xs text-white"
          >
            {CBN_PURPOSE_CODES.map((p) => (
              <option key={p.code} value={p.code} className="bg-[#0B1020]">
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            aria-label="Nigerian State Corridor"
            className="min-h-[44px] px-3.5 rounded-[14px] bg-[#0B1020] border border-white/[0.12] text-xs text-white"
          >
            {NIGERIAN_STATES.map((st) => (
              <option key={st} value={st} className="bg-[#0B1020]">
                {st} Corridor
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            {(['CASH', 'WIRE_DOM'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setSelectedChannel(ch)}
                className={`min-h-[44px] rounded-[14px] text-xs font-medium border cursor-pointer ${
                  selectedChannel === ch
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                    : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.12]'
                }`}
              >
                {ch === 'CASH' ? 'Vault Cash' : 'Dom Wire'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Compact Purpose / Channel / Client Strip */}
      <div className="lg:hidden p-3.5 rounded-[20px] bg-white/[0.04] border border-white/[0.08] space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="CBN Purpose Code"
            value={selectedPurpose}
            onChange={(e) => setSelectedPurpose(e.target.value)}
            className="min-h-[40px] px-2.5 rounded-xl bg-[#0B1020] border border-white/[0.12] text-xs text-white"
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
                className={`min-h-[40px] rounded-xl text-[11px] font-medium border ${
                  selectedChannel === ch
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                    : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
                }`}
              >
                {ch === 'CASH' ? 'Cash' : 'Wire'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Client name"
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#0B1020] border border-white/[0.12] text-xs text-white"
          />
          <span className="px-2.5 py-2 rounded-xl bg-[#0A2A66]/60 text-[11px] font-mono text-[#5E8DFF] inline-flex items-center gap-1 shrink-0">
            <MapPin className="w-3 h-3" /> {parsed.state}
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-[#F31260]/10 border border-[#F31260]/35 text-xs text-[#F31260] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{errorMsg}</p>
            <Link href="/app/compliance" className="underline mt-1 inline-block">
              Review Compliance Limits
            </Link>
          </div>
        </div>
      )}

      {/* Matched CBN Licensed BDCs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-mono uppercase tracking-wider text-[#AAB7D1]">
            Matched CBN-Licensed Desks ({matchedBdcs.length}) · {parsed.side}{' '}
            {balanceMasked ? '•••' : `${parsed.amount.toLocaleString()} ${parsed.currency}`}
          </h2>
          <Link
            href="/app/quotes"
            className="text-xs text-[#5E8DFF] hover:text-white inline-flex items-center gap-1"
          >
            <Receipt className="w-3.5 h-3.5" /> Quick Quote
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {matchedBdcs.map((bdc) => {
            const rateObj = bdc.rates[parsed.currency];
            const activeRate = parsed.side === 'BUY' ? rateObj.sell : rateObj.buy;
            const totalNgn = Math.round(parsed.amount * activeRate);
            const urgent = rateObj.nfemHoursLeft <= 5;

            return (
              <div
                key={bdc.id}
                className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/45 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-white">{bdc.name}</h3>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                            bdc.tier === 'TIER_1'
                              ? 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/35'
                              : 'bg-[#5E8DFF]/15 text-[#5E8DFF] border-[#5E8DFF]/35'
                          }`}
                        >
                          {bdc.tier === 'TIER_1' ? 'Tier 1 National' : `Tier 2 · ${bdc.licensedState}`}
                        </span>
                      </div>
                      <p className="text-xs text-[#AAB7D1] mt-1">{bdc.address}</p>
                      <p className="text-[11px] font-mono text-[#7183A6] mt-0.5">
                        {bdc.cbnLicenseNo} · {bdc.distanceKm} km
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-xs font-mono font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" /> {bdc.trustScore}
                      </span>
                      <p className="text-[10px] text-[#AAB7D1] mt-1">~{bdc.medianSettlementMins}m avg</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-white/[0.04] font-mono tabular-nums">
                    <div>
                      <span className="text-[10px] text-[#7183A6] block">Firm Rate</span>
                      <span className="text-sm font-semibold text-white">₦{activeRate.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#7183A6] block">Total NGN</span>
                      <span className="text-sm font-semibold text-[#5E8DFF]">
                        {balanceMasked ? '₦••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#7183A6] block">Available</span>
                      <span className="text-xs font-medium text-[#17C964]">
                        {balanceMasked ? '•••' : `${(rateObj.available / 1000).toFixed(0)}k ${parsed.currency}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#AAB7D1]">{rateObj.noteQuality}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono ${
                        urgent ? 'text-[#F5A524]' : 'text-[#AAB7D1]'
                      }`}
                    >
                      <Clock className="w-3 h-3" /> {rateObj.nfemHoursLeft}h left (24h NFEM)
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={submittingId !== null}
                    onClick={() => handleLockTrade(bdc)}
                    className="flex-1 min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white hover:border-[#5E8DFF] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingId === bdc.id ? 'Locking Escrow...' : 'Lock Rate & Start Escrow'}
                  </button>
                  <Link
                    href={`/app/quotes?amount=${parsed.amount}&currency=${parsed.currency}&rate=${activeRate}&purpose=${parsed.purposeCode}&client=${encodeURIComponent(customerName)}`}
                    className="min-h-[44px] px-3.5 rounded-2xl bg-white/[0.06] border border-white/[0.12] text-xs font-medium text-white flex items-center justify-center"
                  >
                    Quote
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Light Escrow Deals */}
      {recentDeals.length > 0 && (
        <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Active Settlements &amp; Receipts</h2>
            <Link href={`/app/deals/${recentDeals[0].id}`} className="text-xs text-[#5E8DFF]">
              Inspect Latest →
            </Link>
          </div>
          <div className="space-y-2">
            {recentDeals.map((d) => (
              <Link
                key={d.id}
                href={`/app/deals/${d.id}`}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] transition-colors gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      d.status === 'FX_DELIVERED_RECEIPT_ISSUED' ? 'text-[#17C964]' : 'text-[#00B8D9]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      {d.customerName} · {d.bdcName}
                    </p>
                    <p className="text-[11px] font-mono text-[#AAB7D1]">
                      {d.receiptNo} ·{' '}
                      {balanceMasked
                        ? '••••'
                        : `${d.amount.toLocaleString()} ${d.currency} @ ₦${d.rate}`}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-white/[0.06] text-[#5E8DFF] shrink-0">
                  {d.status.split('_')[0]}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Bottom-First Chat Composer Dock */}
      <div
        className="lg:hidden fixed left-0 right-0 z-40 px-3 pt-2 pb-2 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] space-y-2"
        style={{ bottom: 'calc(4.05rem + env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {QUICK_CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => applyCurrency(c)}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-mono font-semibold border shrink-0 ${
                parsed.currency === c
                  ? 'bg-[#5E8DFF]/25 text-[#5E8DFF] border-[#5E8DFF]/45'
                  : 'bg-[#0B1020] text-[#AAB7D1] border-white/[0.10]'
              }`}
            >
              {c}
            </button>
          ))}
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => applyAmount(amt)}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-mono border shrink-0 ${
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
            onChange={(e) => handleChatInputChange(e.target.value)}
            aria-label="Mobile chat to trade input"
            placeholder="Need $5k USD school fees Ikeja..."
            className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-[#0B1020] border border-white/[0.16] text-xs text-white focus:outline-none focus:border-[#5E8DFF]"
          />
          <button
            type="button"
            onClick={() => openConcierge(chatInput)}
            className="min-h-[44px] px-3.5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
            AI Chat
          </button>
        </div>
      </div>
    </div>
  );
}
