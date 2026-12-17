'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ShieldCheck,
  QrCode,
  MessageSquareText,
  Clock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Loader2,
  MapPin,
  Banknote,
  Globe,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { CbnReceiptModal } from '@/components/os/CbnReceiptModal';
import {
  CBN_PURPOSE_CODES,
  LICENSED_BDC_OFFERS,
  NIGERIAN_STATES,
  matchLicensedBdcs,
} from '@/lib/engine/nigerian-fx';
import { mergeDeals, upsertClientDeal } from '@/lib/client-deals';
import type { DealRecord, FxCurrency, LicensedBdcOffer } from '@/lib/engine/types';

export default function CustomerExchangePortalPage() {
  const router = useRouter();
  const { user, balanceMasked, openConcierge } = useCuboidOs();

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [currency, setCurrency] = useState<FxCurrency>('USD');
  const [amount, setAmount] = useState('2500');
  const [state, setState] = useState<string>(user.state || 'Lagos');
  const [purposeCode, setPurposeCode] = useState<string>('P01_SCHOOL_FEES');
  const [channel, setChannel] = useState<'CASH' | 'WIRE_DOM'>('CASH');

  const [deals, setDeals] = useState<DealRecord[]>([]);
  const [liveBdcs, setLiveBdcs] = useState<LicensedBdcOffer[]>(LICENSED_BDC_OFFERS);
  const [lockingId, setLockingId] = useState<string | null>(null);
  const [receiptDeal, setReceiptDeal] = useState<DealRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/trade')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          if (Array.isArray(json.data.bdcs)) setLiveBdcs(json.data.bdcs);
          if (Array.isArray(json.data.deals)) setDeals(mergeDeals(json.data.deals));
        }
      })
      .catch(() => {
        setDeals(mergeDeals([]));
      });
  }, []);

  const fxNum = Math.max(0, Number(amount || 0));

  const matchedOffers = useMemo(() => {
    const valid = matchLicensedBdcs({
      side,
      amount: fxNum || 1000,
      currency,
      purposeCode,
      purposeLabel: '',
      state,
      channel,
      rawText: '',
    });
    return valid.map((m) => liveBdcs.find((b) => b.id === m.id) || m);
  }, [side, fxNum, currency, purposeCode, state, channel, liveBdcs]);

  const bestBdc = matchedOffers[0] ?? liveBdcs[0];
  const bestRate = bestBdc
    ? side === 'BUY'
      ? bestBdc.rates[currency].sell
      : bestBdc.rates[currency].buy
    : 1524;
  const totalNgn = Math.round(fxNum * bestRate);

  async function handleLockDeal(bdc: LicensedBdcOffer) {
    if (fxNum <= 0) {
      setErrorMsg('Enter a valid amount greater than 0.');
      return;
    }
    setErrorMsg(null);
    setLockingId(bdc.id);
    const activeRate = side === 'BUY' ? bdc.rates[currency].sell : bdc.rates[currency].buy;
    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerOrgId: user.orgId,
          brokerName: `${user.name} (Customer Portal)`,
          bdcOrgId: bdc.orgId,
          side,
          currency,
          amount: fxNum,
          rate: activeRate,
          purposeCode,
          channel,
          customerName: user.name,
          complianceRung: Math.max(user.complianceRung, 3),
          state,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setErrorMsg(json.message || 'Unable to lock rate right now.');
        return;
      }
      upsertClientDeal(json.data);
      router.push(`/app/deals/${json.data.id}`);
    } catch {
      setErrorMsg('Connection error creating Light Escrow deal.');
    } finally {
      setLockingId(null);
    }
  }

  return (
    <div className="p-5 lg:p-10 max-w-6xl mx-auto space-y-8">
      {/* Personal Customer Greeting + Interactive Concierge Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00B8D9]/15 border border-[#00B8D9]/35 text-[11px] font-mono text-[#00B8D9] mb-1.5">
            Rung {user.complianceRung} Verified Customer · {state}
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            Compare verified CBN-licensed BDC rates, lock Light Escrow in 1 tap, or let Cuboid Concierge guide you.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openConcierge()}
          className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 hover:border-[#5E8DFF] cursor-pointer shrink-0"
        >
          <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
          Guided FX Concierge Chat
        </button>
      </div>

      {/* OGAMI-Style Quick Concierge Intent Chips (Zero Leaving Platform) */}
      <div className="p-4 rounded-[22px] bg-[#0B1020] border border-[#5E8DFF]/25 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Sparkles className="w-4 h-4 text-[#5E8DFF]" />
          <span>Need help? Tap any option to launch guided exchange chat right here:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            'Buy $2,500 USD school fees Lagos',
            'Buy £3,000 GBP medical domiciliary wire',
            'Check today’s live rates',
            'Track my active deals',
            'How does Light Escrow protect me?',
          ].map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => openConcierge(prompt)}
              className="min-h-[38px] px-3.5 rounded-full bg-[#05070D] border border-white/[0.12] hover:border-[#5E8DFF]/60 text-xs text-[#F5F8FF] transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Instant FX Converter + Best CBN BDC Lock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-5 rounded-[26px] bg-[#0B1020] border border-white/[0.12] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Instant Rate Calculator &amp; Lock</h2>
            <div className="inline-flex rounded-xl bg-[#05070D] p-1 border border-white/[0.08]">
              {(['BUY', 'SELL'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    side === s ? 'bg-[#5E8DFF] text-[#05070D]' : 'text-[#AAB7D1]'
                  }`}
                >
                  {s === 'BUY' ? 'Buy FX' : 'Sell FX'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['USD', 'GBP', 'EUR'] as FxCurrency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={`min-h-[44px] rounded-xl font-mono text-xs font-bold border cursor-pointer ${
                  currency === c
                    ? 'bg-[#0A2A66]/60 text-[#5E8DFF] border-[#5E8DFF]/60'
                    : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                }`}
              >
                {c} ({c === 'USD' ? '$' : c === 'GBP' ? '£' : '€'})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#AAB7D1] block mb-1">Amount ({currency})</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#05070D] border border-white/[0.14] text-lg font-mono text-white focus:outline-none focus:border-[#5E8DFF]"
              />
            </label>
            <div className="p-3 rounded-xl bg-[#05070D] border border-white/[0.08] flex flex-col justify-center">
              <span className="text-[11px] text-[#7183A6]">Estimated Naira Total (@ ₦{bestRate})</span>
              <span className="text-xl font-mono font-bold text-[#17C964] mt-0.5">
                {balanceMasked ? '₦••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[500, 1000, 2500, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className={`px-3 py-1.5 rounded-full text-xs font-mono border cursor-pointer ${
                  fxNum === preset
                    ? 'bg-[#17C964]/20 text-[#17C964] border-[#17C964]/45'
                    : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                }`}
              >
                {preset.toLocaleString()} {currency}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              aria-label="Nigerian state"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
            >
              {NIGERIAN_STATES.map((st) => (
                <option key={st} value={st} className="bg-[#0B1020]">
                  {st}
                </option>
              ))}
            </select>
            <select
              aria-label="CBN purpose"
              value={purposeCode}
              onChange={(e) => setPurposeCode(e.target.value)}
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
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
                  onClick={() => setChannel(ch)}
                  className={`min-h-[44px] rounded-xl text-[11px] font-medium border flex items-center justify-center gap-1 cursor-pointer ${
                    channel === ch
                      ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                      : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                  }`}
                >
                  {ch === 'CASH' ? <Banknote className="w-3.5 h-3.5" /> : <Globe className="w-3.5 h-3.5" />}
                  {ch === 'CASH' ? 'Cash' : 'Wire'}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#F31260] bg-[#F31260]/10 border border-[#F31260]/30 p-3 rounded-xl">
              {errorMsg}
            </p>
          )}

          {bestBdc && (
            <button
              type="button"
              disabled={lockingId !== null}
              onClick={() => handleLockDeal(bestBdc)}
              className="w-full min-h-[48px] rounded-2xl bg-[#17C964] text-[#05070D] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {lockingId === bestBdc.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ArrowLeftRight className="w-4 h-4" />
              )}
              {lockingId === bestBdc.id
                ? 'Locking Rate...'
                : `Lock ₦${bestRate} with ${bestBdc.name}`}
            </button>
          )}
        </div>

        {/* Right: Active Light Escrow Deals & Instant QR Receipts */}
        <div className="lg:col-span-5 p-5 rounded-[26px] bg-[#0B1020] border border-white/[0.10] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Your Active Settlements</h2>
              <span className="text-xs font-mono text-[#5E8DFF]">{deals.length} deals</span>
            </div>

            <div className="space-y-2.5">
              {deals.slice(0, 4).map((d) => {
                const isSettled = d.status === 'FX_DELIVERED_RECEIPT_ISSUED';
                return (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {d.amount.toLocaleString()} {d.currency} · {d.bdcName}
                        </p>
                        <p className="text-[11px] font-mono text-[#7183A6]">
                          {d.receiptNo} · ₦{d.totalNgn.toLocaleString('en-NG')}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono shrink-0 inline-flex items-center gap-1 ${
                          isSettled
                            ? 'bg-[#17C964]/15 text-[#17C964]'
                            : 'bg-[#00B8D9]/15 text-[#00B8D9]'
                        }`}
                      >
                        {isSettled ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {isSettled ? 'SETTLED' : 'IN ESCROW'}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/app/deals/${d.id}`}
                        className="flex-1 min-h-[38px] rounded-xl bg-white/[0.06] border border-white/[0.10] text-xs font-medium text-white flex items-center justify-center gap-1"
                      >
                        {isSettled ? 'Inspect Deal' : 'Upload NIP Proof'} <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setReceiptDeal(d)}
                        className="min-h-[38px] px-3 rounded-xl bg-[#17C964]/15 border border-[#17C964]/35 text-xs font-semibold text-[#17C964] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" /> QR
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live CBN-Licensed BDC Offer Comparison */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Compare Verified CBN-Licensed Desks in {state} ({matchedOffers.length})
          </h2>
          <Link href="/app/bdcs" className="text-xs text-[#5E8DFF] hover:text-white">
            Full Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {matchedOffers.map((bdc) => {
            const r = side === 'BUY' ? bdc.rates[currency].sell : bdc.rates[currency].buy;
            const total = Math.round(fxNum * r);
            return (
              <div
                key={bdc.id}
                className="p-4 rounded-[22px] bg-[#0B1020] border border-white/[0.10] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">{bdc.name}</p>
                      <p className="text-[11px] font-mono text-[#7183A6]">{bdc.cbnLicenseNo}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-[10px] font-mono inline-flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> {bdc.trustScore}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#AAB7D1] inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#5E8DFF]" /> {bdc.address}
                  </p>
                  <div className="p-2.5 rounded-xl bg-[#05070D] flex items-center justify-between font-mono text-xs">
                    <span className="text-white font-semibold">₦{r.toLocaleString()}/{currency}</span>
                    <span className="text-[#17C964] font-bold">
                      {balanceMasked ? '₦••••••' : `₦${total.toLocaleString('en-NG')}`}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={lockingId !== null}
                  onClick={() => handleLockDeal(bdc)}
                  className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {lockingId === bdc.id ? 'Locking...' : 'Lock Rate & Start Escrow'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {receiptDeal && <CbnReceiptModal deal={receiptDeal} onClose={() => setReceiptDeal(null)} />}
    </div>
  );
}
