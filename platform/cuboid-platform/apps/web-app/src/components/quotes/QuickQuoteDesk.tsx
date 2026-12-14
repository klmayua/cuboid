'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Share2,
  Copy,
  Check,
  Clock,
  Plus,
  WifiOff,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useAuthStore, selectUser, selectBalanceMasked } from '@/features/auth';
import { CBN_PURPOSE_CODES } from '@/lib/nigerian-fx';
import { enqueueOfflineDraft } from '@/lib/offline-queue';
import { usePwa } from '@/components/pwa/PwaProvider';

const CLIENT_RATE_MEMORY: Record<string, { lastAmount: number; currency: string; lastRate: number; daysAgo: number }> = {
  'Adebayo Ogunleye': { lastAmount: 5000, currency: 'USD', lastRate: 1518, daysAgo: 4 },
  'Dr. Chioma Okafor': { lastAmount: 3200, currency: 'GBP', lastRate: 1932, daysAgo: 7 },
  'Mansa Trading Ltd': { lastAmount: 15000, currency: 'USD', lastRate: 1522, daysAgo: 2 },
};

export function QuickQuoteDesk() {
  const user = useAuthStore(selectUser);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const { isOnline, refreshQueueCount } = usePwa();
  const orgId = user?.orgId ?? '11111111-1111-4111-8111-111111111101';

  const [rates, setRates] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const [pairId, setPairId] = useState('');
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [amountFx, setAmountFx] = useState('5000');
  const [baseRate, setBaseRate] = useState('1524');
  const [marginNgn, setMarginNgn] = useState(6);
  const [expiresIn, setExpiresIn] = useState(15);
  const [customerName, setCustomerName] = useState('Adebayo Ogunleye');
  const [purposeCode, setPurposeCode] = useState('P01_SCHOOL_FEES');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const qAmt = sp.get('amount');
      const qRate = sp.get('rate');
      const qPurpose = sp.get('purpose');
      if (qAmt && Number(qAmt) > 0) setAmountFx(qAmt);
      if (qRate && Number(qRate) > 0) setBaseRate(qRate);
      if (qPurpose) setPurposeCode(qPurpose);
    }
    Promise.all([
      fetch('/api/market/published-rates').then((r) => r.json()).catch(() => ({ success: false })),
      fetch(`/api/quotes?organizationId=${orgId}`).then((r) => r.json()).catch(() => ({ success: false })),
    ])
      .then(([ratesRes, quotesRes]) => {
        if (ratesRes.success && Array.isArray(ratesRes.data)) {
          setRates(ratesRes.data);
          if (ratesRes.data.length > 0 && !pairId) {
            const spCurr =
              typeof window !== 'undefined'
                ? new URLSearchParams(window.location.search).get('currency')?.toUpperCase()
                : null;
            const matched =
              (spCurr &&
                ratesRes.data.find((r: any) =>
                  String(r.pair || r.symbol || '').toUpperCase().startsWith(spCurr)
                )) ||
              ratesRes.data[0];
            setPairId(matched.pairId || 'aaaa1111-1111-4111-8111-111111111101');
            const spRate =
              typeof window !== 'undefined'
                ? new URLSearchParams(window.location.search).get('rate')
                : null;
            if (!spRate) {
              setBaseRate(String(matched.cuboidSell || 1524));
            }
          }
        }
        if (quotesRes.success && Array.isArray(quotesRes.data)) {
          setQuotes(quotesRes.data);
        }
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const selectedRate = useMemo(
    () => rates.find((r) => r.pairId === pairId) || rates[0],
    [rates, pairId]
  );

  const pairLabel = selectedRate?.pair || selectedRate?.symbol?.replace('_', '/') || 'USD/NGN';
  const fxCurrency = pairLabel.split('/')[0] || 'USD';
  const offeredRate = Math.max(1, Number(baseRate || 0) + (side === 'BUY' ? marginNgn : -marginNgn));
  const fxNum = Math.max(0, Number(amountFx || 0));
  const totalNgn = Math.round(fxNum * offeredRate);
  const clientMemory = CLIENT_RATE_MEMORY[customerName];

  const whatsappText = useMemo(() => {
    const purpose = CBN_PURPOSE_CODES.find((p) => p.code === purposeCode)?.short || 'FX';
    const expiryTime = new Date(Date.now() + expiresIn * 60 * 1000).toLocaleTimeString('en-NG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return [
      `*CUBOID FX QUOTE*`,
      `Client: ${customerName || 'Valued Client'}`,
      `Order: ${side} ${fxCurrency} ${fxNum.toLocaleString()} (${purpose})`,
      `Rate: ₦${offeredRate.toLocaleString('en-NG', { minimumFractionDigits: 2 })} / ${fxCurrency}`,
      `Total: ₦${totalNgn.toLocaleString('en-NG')}`,
      `Valid Until: ${expiryTime} WAT (${expiresIn} mins)`,
      `Counterparty: CBN-Licensed BDC Network`,
      `_Rates subject to availability & fund confirmation._`,
    ].join('\n');
  }, [customerName, side, fxCurrency, fxNum, offeredRate, totalNgn, expiresIn, purposeCode]);

  async function handlePublishQuote(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusNote(null);

    const payload = {
      organizationId: orgId,
      pairId: pairId || 'aaaa1111-1111-4111-8111-111111111101',
      side,
      amount: fxNum,
      quotedRate: offeredRate,
      expiresInMinutes: expiresIn,
      createdBy: user?.id || '22222222-2222-4222-8222-222222222201',
      customerName,
      purposeCode,
    };

    try {
      if (!isOnline) {
        await enqueueOfflineDraft({ type: 'QUOTE', endpoint: '/api/quotes', payload });
        await refreshQueueCount();
        setQuotes((prev) => [
          {
            id: `offline-${Date.now()}`,
            ...payload,
            status: 'QUEUED_OFFLINE',
            expiresAt: new Date(Date.now() + expiresIn * 60 * 1000).toISOString(),
          },
          ...prev,
        ]);
        setStatusNote('Saved offline — will sync automatically when network returns.');
        return;
      }

      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setQuotes((prev) => [json.data, ...prev]);
        setStatusNote('Quote published & logged to audit trail.');
      } else {
        setStatusNote(json.error?.message || 'Unable to publish quote.');
      }
    } catch {
      await enqueueOfflineDraft({ type: 'QUOTE', endpoint: '/api/quotes', payload });
      await refreshQueueCount();
      setStatusNote('Network dropped — quote saved to offline queue.');
    } finally {
      setSubmitting(false);
    }
  }

  const handleCopyQuote = async () => {
    await navigator.clipboard?.writeText(whatsappText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShareWhatsApp = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `Cuboid FX Quote — ${fxCurrency}`, text: whatsappText });
        return;
      } catch {
        // Fallback to wa.me
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="p-4 md:p-8 pb-36 md:pb-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-medium text-[#F5F8FF]">
            Quick Quote &amp; WhatsApp Desk
          </h1>
          <p className="text-xs md:text-sm text-[#AAB7D1]">
            Two-way NGN calculator, private margin slider, and 1-tap WhatsApp quote card.
          </p>
        </div>
        {!isOnline && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5A524]/15 text-[#F5A524] text-xs font-medium">
            <WifiOff className="w-3.5 h-3.5" /> Offline Draft Mode
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Builder Form */}
        <form
          onSubmit={handlePublishQuote}
          className="lg:col-span-7 p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quote-client" className="block text-xs text-[#AAB7D1] mb-1.5">
                Client Name
              </label>
              <input
                id="quote-client"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                list="cuboid-client-presets"
                className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
              />
              <datalist id="cuboid-client-presets">
                {Object.keys(CLIENT_RATE_MEMORY).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="quote-purpose" className="block text-xs text-[#AAB7D1] mb-1.5">
                CBN Purpose Code
              </label>
              <select
                id="quote-purpose"
                value={purposeCode}
                onChange={(e) => setPurposeCode(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
              >
                {CBN_PURPOSE_CODES.map((p) => (
                  <option key={p.code} value={p.code} className="bg-[#0B1020]">
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {clientMemory && (
            <div className="p-2.5 rounded-xl bg-[#5E8DFF]/10 border border-[#5E8DFF]/25 flex items-center justify-between text-xs">
              <span className="text-[#AAB7D1] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#5E8DFF]" />
                Last deal: ${clientMemory.lastAmount.toLocaleString()} {clientMemory.currency} @ ₦{clientMemory.lastRate} ({clientMemory.daysAgo}d ago)
              </span>
              <button
                type="button"
                onClick={() => setAmountFx(String(clientMemory.lastAmount))}
                className="text-[#5E8DFF] font-medium hover:underline cursor-pointer"
              >
                Reuse
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quote-pair" className="block text-xs text-[#AAB7D1] mb-1.5">
                Pair
              </label>
              <select
                id="quote-pair"
                value={pairId}
                onChange={(e) => {
                  const id = e.target.value;
                  setPairId(id);
                  const found = rates.find((r) => r.pairId === id);
                  if (found) setBaseRate(String(side === 'BUY' ? found.cuboidSell : found.cuboidBuy));
                }}
                className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
              >
                {rates.map((r) => (
                  <option key={r.pairId} value={r.pairId} className="bg-[#0B1020]">
                    {(r.pair || r.symbol?.replace('_', '/'))}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#AAB7D1] mb-1.5">Direction</label>
              <div className="grid grid-cols-2 gap-2">
                {(['BUY', 'SELL'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSide(s)}
                    className={`min-h-[44px] rounded-[14px] text-xs font-semibold border cursor-pointer ${
                      side === s
                        ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border-[#5E8DFF]/40'
                        : 'bg-white/[0.04] text-[#AAB7D1] border-white/[0.10]'
                    }`}
                  >
                    Client {s === 'BUY' ? 'Buys' : 'Sells'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="quote-fx" className="block text-xs text-[#AAB7D1] mb-1.5">
                Amount ({fxCurrency})
              </label>
              <input
                id="quote-fx"
                type="number"
                value={amountFx}
                onChange={(e) => setAmountFx(e.target.value)}
                required
                min={1}
                className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm font-mono tabular-nums text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
              />
            </div>
            <div>
              <label htmlFor="quote-base" className="block text-xs text-[#AAB7D1] mb-1.5">
                BDC Wholesale Rate (₦)
              </label>
              <input
                id="quote-base"
                type="number"
                step="0.5"
                value={baseRate}
                onChange={(e) => setBaseRate(e.target.value)}
                required
                min={1}
                className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm font-mono tabular-nums text-[#F5F8FF] focus:outline-none focus:border-[#5E8DFF]"
              />
            </div>
          </div>

          {/* Private Margin Slider */}
          <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#AAB7D1]">Broker Spread / Markup (Private)</span>
              <span className="font-mono tabular-nums text-[#17C964] font-semibold">
                +₦{marginNgn} / {fxCurrency} (₦{(marginNgn * fxNum).toLocaleString()} est.)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={marginNgn}
              onChange={(e) => setMarginNgn(Number(e.target.value))}
              aria-label="Broker spread margin in Naira"
              className="w-full accent-[#5E8DFF] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F5A524]" />
              <span className="text-xs text-[#AAB7D1]">Expiry:</span>
              {[15, 30, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setExpiresIn(m)}
                  className={`min-h-[34px] px-2.5 rounded-full text-xs font-mono cursor-pointer ${
                    expiresIn === m
                      ? 'bg-[#F5A524]/20 text-[#F5A524] border border-[#F5A524]/40'
                      : 'bg-white/[0.05] text-[#AAB7D1]'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Saving...' : 'Save Quote'}
            </button>
          </div>

          {statusNote && (
            <p className="text-xs text-[#17C964] bg-[#17C964]/10 border border-[#17C964]/25 px-3 py-2 rounded-xl">
              {statusNote}
            </p>
          )}
        </form>

        {/* Branded WhatsApp Quote Card Preview */}
        <div className="lg:col-span-5 p-5 rounded-[24px] bg-gradient-to-br from-[#0B1020] to-[#10182B] border border-[#5E8DFF]/30 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#5E8DFF]">
                  Cuboid Verified Quote
                </span>
                <h2 className="text-lg font-display font-semibold text-[#F5F8FF]">
                  {customerName || 'Valued Client'}
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F5A524]/15 text-[#F5A524] text-[11px] font-mono">
                Valid {expiresIn}m
              </span>
            </div>

            <div className="space-y-2.5 text-sm font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">FX Amount</span>
                <span className="text-[#F5F8FF] font-semibold">
                  {balanceMasked ? '•••' : `${fxNum.toLocaleString()} ${fxCurrency}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">Quoted Rate</span>
                <span className="text-[#F5F8FF]">₦{offeredRate.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#AAB7D1] font-sans text-xs">CBN Purpose</span>
                <span className="text-[#AAB7D1] font-sans text-xs">
                  {CBN_PURPOSE_CODES.find((p) => p.code === purposeCode)?.short}
                </span>
              </div>
              <div className="pt-3 border-t border-white/[0.08] flex justify-between items-baseline">
                <span className="text-xs font-sans text-[#AAB7D1]">Naira Equivalent</span>
                <span className="text-xl font-bold text-[#17C964]">
                  {balanceMasked ? '₦ ••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[#AAB7D1] bg-white/[0.04] p-3 rounded-xl border border-white/[0.06]">
              Rates subject to availability &amp; fund confirmation. Settlement routed through a CBN-licensed BDC desk.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopyQuote}
              className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-white/[0.08] border border-white/[0.14] text-xs font-medium text-[#F5F8FF] hover:bg-white/[0.14] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#17C964]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="min-h-[44px] px-3 py-2.5 rounded-2xl bg-[#17C964]/20 border border-[#17C964]/40 text-xs font-semibold text-[#17C964] hover:bg-[#17C964]/30 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Share
            </button>
          </div>
        </div>
      </div>

      {/* Saved Quotes List */}
      <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <h2 className="text-sm font-semibold text-[#F5F8FF]">Recent Quotes</h2>
        {loading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 rounded-2xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : quotes.length === 0 ? (
          <p className="text-xs text-[#AAB7D1] py-4">No quotes saved yet.</p>
        ) : (
          <div className="space-y-2">
            {quotes.slice(0, 8).map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.06]"
              >
                <div>
                  <p className="text-xs font-semibold text-[#F5F8FF]">
                    {q.customerName || 'Walk-in'} · {q.side} {Number(q.amount).toLocaleString()}
                  </p>
                  <p className="text-[11px] font-mono text-[#AAB7D1]">
                    Rate ₦{Number(q.quotedRate).toLocaleString()} · {q.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  aria-label="Share quote on WhatsApp"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5E8DFF] hover:bg-white/[0.06]"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mobile Bottom-First Quote Action Dock (Thumb Zone) */}
      <div
        className="md:hidden fixed left-0 right-0 z-40 px-3 py-2.5 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10] flex items-center justify-between gap-2.5"
        style={{ bottom: 'calc(4.05rem + env(safe-area-inset-bottom))' }}
      >
        <div className="min-w-0">
          <span className="text-[10px] font-mono text-[#AAB7D1] block">
            {fxNum.toLocaleString()} {fxCurrency} @ ₦{offeredRate.toLocaleString('en-NG')}
          </span>
          <span className="text-sm font-mono font-bold text-[#17C964] truncate block">
            {balanceMasked ? '₦ ••••••' : `₦${totalNgn.toLocaleString('en-NG')}`}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyQuote}
            aria-label="Copy quote text"
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/[0.08] border border-white/[0.14] text-xs text-white flex items-center justify-center"
          >
            {copied ? <Check className="w-4 h-4 text-[#17C964]" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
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
