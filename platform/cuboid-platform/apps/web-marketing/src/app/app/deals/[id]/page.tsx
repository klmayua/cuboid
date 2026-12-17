'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  ArrowLeft,
  Clock,
  Lock,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { NIGERIAN_BANKS, CBN_PURPOSE_CODES } from '@/lib/engine/nigerian-fx';
import { getClientDeal, upsertClientDeal } from '@/lib/client-deals';
import type { DealRecord } from '@/lib/engine/types';
import { CbnReceiptModal } from '@/components/os/CbnReceiptModal';

const STEPS = [
  { key: 'RATE_LOCKED', label: '1. Rate Locked' },
  { key: 'NGN_PROOF_UPLOADED', label: '2. NIP Proof' },
  { key: 'NGN_CONFIRMED_BY_BDC', label: '3. BDC Confirmed' },
  { key: 'FX_DELIVERED_RECEIPT_ISSUED', label: '4. QR Receipt' },
] as const;

export default function DealLightEscrowPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const { user, balanceMasked } = useCuboidOs();

  const [deal, setDeal] = useState<DealRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  // Tranche form
  const [amountNgn, setAmountNgn] = useState('');
  const [nipSessionId, setNipSessionId] = useState('');
  const [senderBank, setSenderBank] = useState<string>(NIGERIAN_BANKS[0]);
  const [senderName, setSenderName] = useState('');

  // KYC form
  const [bvn, setBvn] = useState('');
  const [tin, setTin] = useState('');
  const [idType, setIdType] = useState<'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE'>('NIN');
  const [idNumber, setIdNumber] = useState('');

  function freshNipCode() {
    const rand = String(Math.floor(100000000000 + Math.random() * 899999999999));
    return `000013261217153000${rand}`;
  }

  function hydrateFormFromDeal(d: DealRecord) {
    setDeal(d);
    upsertClientDeal(d);
    const paid = d.tranches.reduce((s, t) => s + t.amountNgn, 0);
    const remaining = Math.max(0, d.totalNgn - paid);
    setAmountNgn(String(remaining > 0 ? Math.min(remaining, 5000000) : d.totalNgn));
    setNipSessionId((prev) => (prev && prev.length >= 12 ? prev : freshNipCode()));
    setSenderName(d.customerName);
    setBvn(d.customerBvn || '22345678910');
    setTin(d.customerTin || '10492837-0001');
    setIdType(d.customerIdType || 'NIN');
    setIdNumber(d.customerIdNumber || '64829103847');
  }

  async function loadDeal() {
    setLoading(true);
    try {
      const res = await fetch(`/api/deals/${id}`);
      const json = await res.json();
      if (json.success && json.data) {
        hydrateFormFromDeal(json.data as DealRecord);
        return;
      }

      // Cross-Lambda serverless resilience: hydrate from client deal ledger if server cold-started
      const localDeal = getClientDeal(id);
      if (localDeal) {
        hydrateFormFromDeal(localDeal);
        void fetch(`/api/deals/${id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'hydrate', dealSnapshot: localDeal }),
        }).catch(() => undefined);
      }
    } catch {
      const localDeal = getClientDeal(id);
      if (localDeal) hydrateFormFromDeal(localDeal);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) void loadDeal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function postAction(payload: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/deals/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          actor: `${user.name} (${user.shortTitle})`,
          dealSnapshot: deal,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setNotice({ type: 'err', text: json.message || 'Action rejected' });
        return false;
      }
      const updated = json.data as DealRecord;
      setDeal(updated);
      upsertClientDeal(updated);

      if (payload.action === 'uploadProof') {
        const paid = updated.tranches.reduce((s, t) => s + t.amountNgn, 0);
        const remaining = Math.max(0, updated.totalNgn - paid);
        setAmountNgn(String(remaining > 0 ? Math.min(remaining, 5000000) : 0));
        setNipSessionId(freshNipCode());
      }

      if (json.warning) {
        setNotice({ type: 'warn', text: json.warning });
      } else {
        setNotice({ type: 'ok', text: okMsg });
      }
      return true;
    } catch {
      setNotice({ type: 'err', text: 'Network error communicating with escrow ledger.' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function generateFreshNip() {
    setNipSessionId(freshNipCode());
  }

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <div className="h-24 rounded-2xl bg-white/[0.04] animate-pulse" />
        <div className="h-64 rounded-2xl bg-white/[0.04] animate-pulse" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center space-y-3">
        <p className="text-white font-semibold">Deal not found in ledger.</p>
        <Link href="/app/trade" className="text-sm text-[#5E8DFF] underline">
          Back to Chat-to-Trade
        </Link>
      </div>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.key === deal.status);
  const paidNgn = deal.tranches.reduce((s, t) => s + t.amountNgn, 0);
  const progressPct = Math.min(100, Math.round((paidNgn / Math.max(1, deal.totalNgn)) * 100));
  const purposeLabel =
    CBN_PURPOSE_CODES.find((p) => p.code === deal.purposeCode)?.label ?? deal.purposeCode;

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/app/trade"
            className="inline-flex items-center gap-1.5 text-xs text-[#AAB7D1] hover:text-white mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Trade Desk
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl lg:text-2xl font-bold text-white">{deal.receiptNo}</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#00B8D9]/15 border border-[#00B8D9]/35 text-[11px] font-mono text-[#00B8D9]">
              Non-Custodial Light Escrow
            </span>
          </div>
          <p className="text-xs text-[#AAB7D1] mt-1">
            {deal.customerName} · {deal.bdcName} ({deal.bdcLicenseNo}) · {purposeLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReceipt(true)}
          className="min-h-[44px] px-4 rounded-2xl bg-[#17C964]/15 border border-[#17C964]/45 text-xs font-semibold text-[#17C964] inline-flex items-center gap-2 cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          View QR CBN Receipt
        </button>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {STEPS.map((s, idx) => {
          const done = stepIndex >= idx;
          return (
            <div
              key={s.key}
              className={`p-3 rounded-2xl border text-xs font-medium flex items-center gap-2 ${
                done
                  ? 'bg-[#0A2A66]/45 border-[#5E8DFF]/50 text-white'
                  : 'bg-[#0B1020] border-white/[0.08] text-[#7183A6]'
              }`}
            >
              {done ? (
                <CheckCircle2 className="w-4 h-4 text-[#17C964] shrink-0" />
              ) : (
                <Clock className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* Deal Financials & Tranche Progress */}
      <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
          <div>
            <span className="text-[11px] text-[#7183A6] font-sans block">FX Order</span>
            <span className="text-base font-bold text-white">
              {balanceMasked ? '••••' : `${deal.amount.toLocaleString()} ${deal.currency}`}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#7183A6] font-sans block">Locked Rate</span>
            <span className="text-base font-bold text-[#5E8DFF]">₦{deal.rate.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-[11px] text-[#7183A6] font-sans block">Total NGN</span>
            <span className="text-base font-bold text-white">
              {balanceMasked ? '₦••••••' : `₦${deal.totalNgn.toLocaleString('en-NG')}`}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#7183A6] font-sans block">NGN Uploaded</span>
            <span className="text-base font-bold text-[#17C964]">
              {balanceMasked ? '₦••••••' : `₦${paidNgn.toLocaleString('en-NG')}`} ({progressPct}%)
            </span>
          </div>
        </div>

        <div className="h-2.5 rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#5E8DFF] to-[#17C964] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            notice.type === 'ok'
              ? 'bg-[#17C964]/10 border-[#17C964]/35 text-[#17C964]'
              : notice.type === 'warn'
              ? 'bg-[#F5A524]/10 border-[#F5A524]/35 text-[#F5A524]'
              : 'bg-[#F31260]/10 border-[#F31260]/35 text-[#F31260]'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Multi-Tranche Naira NIP Proof Uploader */}
        <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Step 2: Multi-Tranche NIP Transfer Proof
              </h2>
              <p className="text-[11px] text-[#7183A6]">
                Supports split ₦5M NIP caps · Blocks duplicate Session ID replay fraud
              </p>
            </div>
            <Lock className="w-4 h-4 text-[#00B8D9]" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={generateFreshNip}
              className="px-2.5 py-1.5 rounded-lg bg-[#5E8DFF]/15 text-[#5E8DFF] text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" /> Generate Valid NIP ID
            </button>
            <button
              type="button"
              onClick={() => setNipSessionId('000013261214102245000019283746')}
              className="px-2.5 py-1.5 rounded-lg bg-[#F31260]/15 text-[#F31260] text-[11px] font-mono cursor-pointer"
            >
              Test Replay Fraud (409)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">Tranche Amount (NGN)</span>
              <input
                type="number"
                value={amountNgn}
                onChange={(e) => setAmountNgn(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm font-mono text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">Sender Bank</span>
              <select
                value={senderBank}
                onChange={(e) => setSenderBank(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                {NIGERIAN_BANKS.map((b) => (
                  <option key={b} value={b} className="bg-[#0B1020]">
                    {b}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] text-[#AAB7D1] block mb-1">NIBSS 30-Digit NIP Session ID</span>
            <input
              type="text"
              value={nipSessionId}
              onChange={(e) => setNipSessionId(e.target.value)}
              placeholder="000013261215153000..."
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
          </label>

          <label className="block">
            <span className="text-[11px] text-[#AAB7D1] block mb-1">Sender Account Name</span>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
            />
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              postAction(
                {
                  action: 'uploadProof',
                  amountNgn: Number(amountNgn),
                  nipSessionId,
                  senderBank,
                  senderName,
                },
                'NIP transfer tranche verified & logged (unique Session ID).'
              )
            }
            className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            Attach Naira NIP Proof
          </button>

          {deal.tranches.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-white/[0.08]">
              <p className="text-[11px] font-mono text-[#7183A6]">
                Uploaded Tranches ({deal.tranches.length})
              </p>
              {deal.tranches.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.06] text-xs space-y-1"
                >
                  <div className="flex justify-between">
                    <span className="font-mono font-semibold text-white">
                      ₦{t.amountNgn.toLocaleString('en-NG')} · {t.senderBank}
                    </span>
                    <span className={t.confirmedByBdc ? 'text-[#17C964]' : 'text-[#F5A524]'}>
                      {t.confirmedByBdc ? '✓ Confirmed' : 'Pending BDC'}
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-[#7183A6] break-all">
                    NIP: {t.nipSessionId}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: BDC Confirmation + Mandatory CBN KYC + Release FX */}
        <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Steps 3 &amp; 4: BDC Confirm, KYC &amp; Release FX
              </h2>
              <p className="text-[11px] text-[#7183A6]">
                CBN mandates 11-digit BVN + NIN/Passport before issuing final FX receipt
              </p>
            </div>
            <FileCheck2 className="w-4 h-4 text-[#17C964]" />
          </div>

          <button
            type="button"
            disabled={busy || deal.tranches.length === 0}
            onClick={() =>
              postAction(
                { action: 'confirmNgn' },
                'BDC confirmed Naira bank credit across all tranches.'
              )
            }
            className="w-full min-h-[44px] rounded-2xl bg-[#00B8D9]/15 border border-[#00B8D9]/40 text-xs font-semibold text-[#00B8D9] cursor-pointer disabled:opacity-40"
          >
            3. Confirm Naira Credit (BDC Desk Action)
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08]">
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">Customer 11-Digit BVN</span>
              <input
                type="text"
                maxLength={11}
                value={bvn}
                onChange={(e) => setBvn(e.target.value.replace(/\D/g, ''))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">TIN (Optional SME)</span>
              <input
                type="text"
                value={tin}
                onChange={(e) => setTin(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">ID Type</span>
              <select
                value={idType}
                onChange={(e) =>
                  setIdType(e.target.value as 'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE')
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                <option value="NIN" className="bg-[#0B1020]">NIN</option>
                <option value="PASSPORT" className="bg-[#0B1020]">Intl Passport</option>
                <option value="DRIVERS_LICENSE" className="bg-[#0B1020]">Driver&apos;s License</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] text-[#AAB7D1] block mb-1">ID Number</span>
              <input
                type="text"
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              postAction(
                {
                  action: 'saveKyc',
                  customerBvn: bvn,
                  customerTin: tin,
                  customerIdType: idType,
                  customerIdNumber: idNumber,
                },
                'Customer BVN & ID attached for CBN FXBT / NFIU goAML.'
              )
            }
            className="w-full min-h-[44px] rounded-2xl bg-white/[0.06] border border-white/[0.14] text-xs font-medium text-white cursor-pointer"
          >
            Save Customer KYC for FXBT Export
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              const ok = await postAction(
                {
                  action: 'deliverFx',
                  customerBvn: bvn,
                  customerTin: tin,
                  customerIdType: idType,
                  customerIdNumber: idNumber,
                },
                'FX released & CBN QR Digital Receipt signed!'
              );
              if (ok) setShowReceipt(true);
            }}
            className="w-full min-h-[48px] rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            4. Deliver FX &amp; Sign CBN QR Receipt
          </button>
        </div>
      </div>

      {/* Cryptographic Audit Log */}
      <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <h2 className="text-sm font-semibold text-white">Cryptographic Settlement Audit Trail</h2>
        <div className="space-y-2">
          {deal.events.map((evt) => (
            <div
              key={evt.id}
              className="p-3 rounded-xl bg-[#05070D] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
            >
              <div>
                <span className="font-mono text-[10px] text-[#5E8DFF] mr-2">{evt.action}</span>
                <span className="text-white">{evt.summary}</span>
              </div>
              <span className="font-mono text-[10px] text-[#7183A6] shrink-0">{evt.hash}</span>
            </div>
          ))}
        </div>
      </div>

      {showReceipt && <CbnReceiptModal deal={deal} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}
