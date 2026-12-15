'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  Plus,
  WifiOff,
  MessageCircle,
  Sparkles,
  Clock,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { CBN_PURPOSE_CODES } from '@/lib/engine/nigerian-fx';
import type { FxCurrency, MarketRate, QuoteRecord } from '@/lib/engine/types';
import { enqueueOfflineDraft } from '@/lib/offline-queue';

export default function QuickQuotesPage() {
  const { user, balanceMasked, isOnline, refreshQueueCount } = useCuboidOs();

  const [rates, setRates] = useState<MarketRate[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [currency, setCurrency] = useState<FxCurrency>('USD');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [amountFx, setAmountFx] = useState('5000');
  const [baseRate, setBaseRate] = useState('1524');
  const [marginNgn, setMarginNgn] = useState(5);
  const [expiresIn, setExpiresIn] = useState(15);
  const [customerName, setCustomerName] = useState('Adebayo Ogunleye');
  const [purposeCode, setPurposeCode] = useState('P01_SCHOOL_FEES');
  const [channel, setChannel] = useState<'CASH' | 'WIRE_DOM'>('CASH');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let spCurr: FxCurrency | null = null;
    let spRate: string | null = null;
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const qAmt = sp.get('amount');
      const qCur = sp.get('currency')?.toUpperCase() as FxCurrency | undefined;
      spRate = sp.get('rate');
      const qPurp = sp.get('purpose');
      const qClient = sp.get('client');
      if (qAmt && Number(qAmt) > 0) setAmountFx(qAmt);
      if (qCur && ['USD', 'GBP', 'EUR'].includes(qCur)) {
        spCurr = qCur;
        setCurrency(qCur);
      }
      if (spRate && Number(spRate) > 0) setBaseRate(spRate);
      if (qPurp) setPurposeCode(qPurp);
      if (qClient) setCustomerName(qClient);
    }

    Promise.all([
      fetch('/api/market/rates').then((r) => r.json()).catch(() => ({ success: false })),
      fetch('/api/quotes').then((r) => r.json()).catch(() => ({ success: false })),
    ]).then(([rateJson, quoteJson]) => {
      if (rateJson.success && Array.isArray(rateJson.data?.rates)) {
        const list = rateJson.data.rates as MarketRate[];
        setRates(list);
        if (!spRate) {
          const active = list.find((r) => r.currency === (spCurr || 'USD')) ?? list[0];
          if (active) setBaseRate(String(active.sell));
        }
      }
      if (quoteJson.success && Array.isArray(quoteJson.data)) {
        setQuotes(quoteJson.data);
      }
    });
  }, []);

  function handleCurrencyChange(next: FxCurrency) {
    setCurrency(next);
    const matched = rates.find((r) => r.currency === next);
    if (matched) setBaseRate(String(side === 'BUY' ? matched.sell : matched.buy));
  }

  const fxNum = Math.max(0, Number(amountFx || 0));
  const offeredRate = Math.max(1, Number(baseRate || 0) + (side === 'BUY' ? marginNgn : -marginNgn));
  const totalNgn = Math.round(fxNum * offeredRate);

  const whatsappText = useMemo(() => {
    const purpose = CBN_PURPOSE_CODES.find((p) => p.code === purposeCode)?.short ?? 'FX';
    const expiry = new Date(Date.now() + expiresIn * 60_000).toLocaleTimeString('en-NG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return [
      `*CUBOID FX QUOTE*`,
      `Client: ${customerName || 'Valued Client'}`,
      `Order: ${side} ${currency} ${fxNum.toLocaleString()} (${purpose} · ${channel === 'CASH' ? 'Cash' : 'Dom Wire'})`,
      `Rate: ₦${offeredRate.toLocaleString('en-NG', { minimumFractionDigits: 2 })} / ${currency}`,
      `Total: ₦${totalNgn.toLocaleString('en-NG')}`,
      `Valid Until: ${expiry} WAT (${expiresIn} mins)`,
      `Settlement: CBN-Licensed BDC Network`,
    ].join('\n');
  }, [customerName, side, currency, fxNum, purposeCode, channel, offeredRate, totalNgn, expiresIn]);

  async function handleSaveQuote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);

    const payload = {
      organizationId: user.orgId,
      currency,
      side,
      amount: fxNum,
      baseRate: Number(baseRate),
      marginNgn,
      quotedRate: offeredRate,
      expiresInMinutes: expiresIn,
      customerName,
      purposeCode,
      channel,
    };

    try {
      if (!isOnline) {
        await enqueueOfflineDraft({ type: 'QUOTE', endpoint: '/api/quotes', payload });
        await refreshQueueCount();
        setNotice('Saved offline to local queue. It will sync automatically once data returns.');
        return;
      }

      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setQuotes((prev) => [json.data, ...prev]);
        setNotice(`Quote ${json.data.id} saved & client rate memory updated.`);
      } else {
        setNotice(json.message || 'Unable to save quote.');
      }
    } finally {
      setSaving(false);
    }
  }

  function handleCopy() {
    navigator.clipboard?.writeText(whatsappText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleWhatsApp() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `Cuboid FX Quote (${currency})`, text: whatsappText });
        return;
      } catch {
        // fallback
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="p-4 lg:p-8 pb-40 lg:pb-10 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Quick Quote &amp; WhatsApp Desk
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            Two-way NGN calculator, private margin slider, offline drafts, and 1-tap WhatsApp quote cards.
          </p>
        </div>
        {!isOnline && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5A524]/15 text-[#F5A524] text-xs font-medium">
            <WifiOff className="w-3.5 h-3.5" /> Offline Mode Active
          </span>
        )}
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/35 text-xs text-[#17C964] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveQuote}
          className="lg:col-span-7 p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#AAB7D1] block mb-1">Client Name</span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#AAB7D1] block mb-1">CBN Purpose</span>
              <select
                value={purposeCode}
                onChange={(e) => setPurposeCode(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                {CBN_PURPOSE_CODES.map((p) => (
                  <option key={p.code} value={p.code} className="bg-[#0B1020]">
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['USD', 'GBP', 'EUR'] as FxCurrency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCurrencyChange(c)}
                className={`min-h-[44px] rounded-xl font-mono text-xs font-semibold border cursor-pointer ${
                  currency === c
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                    : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                }`}
              >
                {c}/NGN
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              {(['BUY', 'SELL'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`min-h-[44px] rounded-xl text-xs font-semibold border cursor-pointer ${
                    side === s
                      ? 'bg-[#17C964]/20 text-[#17C964] border-[#17C964]/45'
                      : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                  }`}
                >
                  Client {s === 'BUY' ? 'Buys' : 'Sells'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['CASH', 'WIRE_DOM'] as const).map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`min-h-[44px] rounded-xl text-xs font-medium border cursor-pointer ${
                    channel === ch
                      ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/45'
                      : 'bg-[#05070D] text-[#AAB7D1] border-white/[0.10]'
                  }`}
                >
                  {ch === 'CASH' ? 'Cash' : 'Dom Wire'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#AAB7D1] block mb-1">Amount ({currency})</span>
              <input
                type="number"
                value={amountFx}
                onChange={(e) => setAmountFx(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.14] text-base font-mono text-white"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#AAB7D1] block mb-1">BDC Base Rate (₦)</span>
              <input
                type="number"
                value={baseRate}
                onChange={(e) => setBaseRate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.14] text-base font-mono text-white"
              />
            </label>
          </div>

          {/* Private Margin Slider */}
          <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#AAB7D1]">Private Broker Margin (Hidden from Client)</span>
              <span className="font-mono text-[#5E8DFF] font-semibold">
                {marginNgn >= 0 ? `+₦${marginNgn}` : `-₦${Math.abs(marginNgn)}`} / {currency} (
                {balanceMasked ? '•••' : `₦${Math.round(fxNum * Math.abs(marginNgn)).toLocaleString('en-NG')}`})
              </span>
            </div>
            <input
              type="range"
              min={-10}
              max={25}
              step={1}
              value={marginNgn}
              onChange={(e) => setMarginNgn(Number(e.target.value))}
              className="w-full accent-[#5E8DFF]"
            />
            <div className="flex items-center justify-between text-[11px] text-[#7183A6]">
              <span>TTL Window:</span>
              <div className="flex gap-1.5">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setExpiresIn(m)}
                    className={`px-2 py-0.5 rounded-md font-mono cursor-pointer ${
                      expiresIn === m ? 'bg-[#5E8DFF]/25 text-[#5E8DFF]' : 'bg-white/[0.05]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving Quote...' : 'Save Quote to Ledger'}
          </button>
        </form>

        {/* Branded Preview Card */}
        <div className="lg:col-span-5 p-5 rounded-[24px] bg-gradient-to-b from-[#0A2A66]/35 to-[#0B1020] border border-[#5E8DFF]/35 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#5E8DFF]">
                WhatsApp Quote Card
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#F5A524]">
                <Clock className="w-3.5 h-3.5" /> {expiresIn}m lock
              </span>
            </div>

            <div className="space-y-2.5 text-sm font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">Client</span>
                <span className="text-white font-sans text-xs font-medium">{customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">Order</span>
                <span className="text-white font-semibold">
                  {side} {balanceMasked ? '•••' : `${fxNum.toLocaleString()} ${currency}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">Offered Rate</span>
                <span className="text-white">₦{offeredRate.toLocaleString('en-NG')}</span>
              </div>
              <div className="pt-3 border-t border-white/[0.10] flex justify-between items-baseline">
                <span className="text-xs font-sans text-[#AAB7D1]">Total Naira</span>
                <span className="text-xl font-bold text-[#17C964]">
                  {balanceMasked ? '₦••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-3 rounded-2xl bg-white/[0.08] border border-white/[0.14] text-xs font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#17C964]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={handleWhatsApp}
              className="min-h-[44px] px-3 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </button>
          </div>
        </div>
      </div>

      {/* Saved Quote Ledger */}
      <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <h2 className="text-sm font-semibold text-white">Recent Quotes ({quotes.length})</h2>
        <div className="space-y-2">
          {quotes.slice(0, 8).map((q) => (
            <div
              key={q.id}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]"
            >
              <div>
                <p className="text-xs font-semibold text-white">
                  {q.customerName} · {q.side} {q.amount.toLocaleString()} {q.currency}
                </p>
                <p className="text-[11px] font-mono text-[#AAB7D1]">
                  ₦{q.quotedRate.toLocaleString()} · Total ₦{q.totalNgn.toLocaleString('en-NG')} · {q.status}
                </p>
              </div>
              <button
                type="button"
                onClick={handleWhatsApp}
                aria-label="Share quote"
                className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl text-[#5E8DFF] hover:bg-white/[0.06] cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Bottom-First Quote Action Dock */}
      <div
        className="lg:hidden fixed left-0 right-0 z-40 px-3 py-2.5 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] flex items-center justify-between gap-2.5"
        style={{ bottom: 'calc(4.05rem + env(safe-area-inset-bottom))' }}
      >
        <div className="min-w-0">
          <span className="text-[10px] font-mono text-[#AAB7D1] block">
            {fxNum.toLocaleString()} {currency} @ ₦{offeredRate.toLocaleString('en-NG')}
          </span>
          <span className="text-sm font-mono font-bold text-[#17C964] block truncate">
            {balanceMasked ? '₦••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/[0.08] text-white flex items-center justify-center"
          >
            {copied ? <Check className="w-4 h-4 text-[#17C964]" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleWhatsApp}
            className="min-h-[44px] px-4 rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
