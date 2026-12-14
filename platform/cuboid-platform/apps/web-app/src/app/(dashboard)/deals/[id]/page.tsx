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
} from 'lucide-react';
import { useAuthStore, selectBalanceMasked } from '@/features/auth';
import type { DealRecord } from '@/lib/deal-store';
import { CbnReceiptModal } from '@/components/receipt/CbnReceiptModal';

const STEPS = [
  { key: 'RATE_LOCKED', label: 'Rate Locked with Licensed BDC' },
  { key: 'NGN_PROOF_UPLOADED', label: 'Naira Proof & NIP Session Uploaded' },
  { key: 'NGN_CONFIRMED_BY_BDC', label: 'BDC Confirmed Naira Receipt' },
  { key: 'FX_DELIVERED_RECEIPT_ISSUED', label: 'FX Delivered & CBN QR Receipt Issued' },
];

export default function DealEscrowDetailPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const balanceMasked = useAuthStore(selectBalanceMasked);

  const [deal, setDeal] = useState<DealRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  // Proof tranche form
  const [amountNgn, setAmountNgn] = useState('');
  const [nipSessionId, setNipSessionId] = useState('');
  const [senderBank, setSenderBank] = useState('GTBank');
  const [senderName, setSenderName] = useState('');

  // KYC form
  const [bvn, setBvn] = useState('');
  const [tin, setTin] = useState('');
  const [idType, setIdType] = useState<'NIN' | 'PASSPORT' | 'DRIVERS_LICENSE'>('NIN');
  const [idNumber, setIdNumber] = useState('');

  async function loadDeal() {
    setLoading(true);
    try {
      const res = await fetch(`/api/deals/${id}`);
      const json = await res.json();
      if (json.success) {
        setDeal(json.data);
        setAmountNgn(String(json.data.totalNgn));
        setSenderName(json.data.customerName);
        setBvn(json.data.customerBvn || '');
        setTin(json.data.customerTin || '');
        setIdNumber(json.data.customerIdNumber || '');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) loadDeal();
  }, [id]);

  async function postAction(payload: Record<string, any>) {
    setMessage(null);
    const res = await fetch(`/api/deals/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!json.success) {
      setMessage({ type: 'err', text: json.message || 'Action failed' });
      return;
    }
    setDeal(json.data);
    if (json.warning) {
      setMessage({ type: 'warn', text: json.warning });
    } else {
      setMessage({ type: 'ok', text: 'Settlement state updated & logged.' });
    }
  }

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <div className="h-32 rounded-[24px] bg-white/[0.04] animate-pulse" />
        <div className="h-64 rounded-[24px] bg-white/[0.04] animate-pulse" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center py-20">
        <p className="text-lg text-[#F5F8FF]">Deal not found.</p>
        <Link href="/trade" className="text-sm text-[#5E8DFF] mt-2 inline-block">
          Return to Chat-to-Trade
        </Link>
      </div>
    );
  }

  const paidNgn = deal.tranches.reduce((s, t) => s + t.amountNgn, 0);
  const progressPct = Math.min(100, Math.round((paidNgn / Math.max(1, deal.totalNgn)) * 100));
  const currentStepIdx = STEPS.findIndex((s) => s.key === deal.status);

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/trade"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB7D1] hover:text-white min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Trade Desk
        </Link>
        <button
          type="button"
          onClick={() => setShowReceipt(true)}
          className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#5E8DFF]/15 border border-[#5E8DFF]/35 text-xs font-semibold text-[#5E8DFF] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          CBN Digital Receipt
        </button>
      </div>

      {/* Deal Summary Card */}
      <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#00B8D9]">
              Non-Custodial Light Escrow · {deal.receiptNo}
            </span>
            <h1 className="text-xl md:text-2xl font-display font-medium text-[#F5F8FF] mt-1">
              {balanceMasked ? '•••' : `${deal.amount.toLocaleString()} ${deal.currency}`} ↔{' '}
              {balanceMasked ? '₦ ••••••' : `₦${deal.totalNgn.toLocaleString()}`}
            </h1>
            <p className="text-xs text-[#AAB7D1] mt-1">
              Counterparty: <span className="text-[#F5F8FF] font-medium">{deal.bdcName}</span> ({deal.bdcLicenseNo})
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-mono font-semibold ${
              deal.status === 'FX_DELIVERED_RECEIPT_ISSUED'
                ? 'bg-[#17C964]/20 text-[#17C964]'
                : deal.status === 'DISPUTED'
                ? 'bg-[#F31260]/20 text-[#F31260]'
                : 'bg-[#00B8D9]/20 text-[#00B8D9]'
            }`}
          >
            {deal.status.replace(/_/g, ' ')}
          </span>
        </div>

        {/* Multi-Tranche Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono tabular-nums">
            <span className="text-[#AAB7D1]">Naira Tranches Uploaded</span>
            <span className="text-[#F5F8FF]">
              {balanceMasked ? '•••' : `₦${paidNgn.toLocaleString()} / ₦${deal.totalNgn.toLocaleString()}`} ({progressPct}%)
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div className="h-full bg-[#00B8D9] transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>

        {/* 4-Step Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
          {STEPS.map((step, idx) => {
            const done = currentStepIdx >= idx;
            return (
              <div
                key={step.key}
                className={`p-3 rounded-2xl border text-xs ${
                  done
                    ? 'bg-[#17C964]/10 border-[#17C964]/30 text-[#F5F8FF]'
                    : 'bg-white/[0.03] border-white/[0.06] text-[#AAB7D1]'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#17C964]" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#7183A6]" />
                  )}
                  <span className="font-mono text-[10px]">Step {idx + 1}</span>
                </div>
                <p className="leading-snug">{step.label}</p>
              </div>
            );
          })}
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2 ${
            message.type === 'err'
              ? 'bg-[#F31260]/10 border-[#F31260]/30 text-[#F31260]'
              : message.type === 'warn'
              ? 'bg-[#F5A524]/10 border-[#F5A524]/30 text-[#F5A524]'
              : 'bg-[#17C964]/10 border-[#17C964]/30 text-[#17C964]'
          }`}
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Step 2: Upload NIP Transfer Proof */}
        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3.5">
          <h2 className="text-sm font-semibold text-[#F5F8FF] flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#00B8D9]" />
            Log Naira Transfer Tranche (NIP Check)
          </h2>
          <input
            type="number"
            value={amountNgn}
            onChange={(e) => setAmountNgn(e.target.value)}
            placeholder="Tranche amount (NGN)"
            className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm font-mono text-[#F5F8FF]"
          />
          <input
            type="text"
            value={nipSessionId}
            onChange={(e) => setNipSessionId(e.target.value)}
            placeholder="NIBSS NIP Session ID (e.g. 000014261214...)"
            className="w-full min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-[#F5F8FF]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={senderBank}
              onChange={(e) => setSenderBank(e.target.value)}
              placeholder="Sender Bank"
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs text-[#F5F8FF]"
            />
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Sender Name"
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs text-[#F5F8FF]"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              postAction({
                action: 'uploadProof',
                amountNgn: Number(amountNgn),
                nipSessionId: nipSessionId || `000014${Date.now()}`,
                senderBank,
                senderName,
              })
            }
            className="w-full min-h-[44px] rounded-2xl bg-[#00B8D9]/20 border border-[#00B8D9]/40 text-xs font-semibold text-[#00B8D9] hover:bg-[#00B8D9]/30 cursor-pointer"
          >
            Submit Transfer Proof &amp; Deduplicate NIP ID
          </button>
        </div>

        {/* Step 3 & 4: CBN BVN/NIN KYC + BDC Confirmation */}
        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3.5">
          <h2 className="text-sm font-semibold text-[#F5F8FF] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#17C964]" />
            CBN Retail KYC (BVN / TIN / ID) &amp; Release
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={11}
              value={bvn}
              onChange={(e) => setBvn(e.target.value)}
              placeholder="11-digit BVN"
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-[#F5F8FF]"
            />
            <input
              type="text"
              value={tin}
              onChange={(e) => setTin(e.target.value)}
              placeholder="TIN (optional)"
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-[#F5F8FF]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={idType}
              onChange={(e) => setIdType(e.target.value as any)}
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs text-[#F5F8FF]"
            >
              <option value="NIN" className="bg-[#0B1020]">NIN</option>
              <option value="PASSPORT" className="bg-[#0B1020]">Int&apos;l Passport</option>
              <option value="DRIVERS_LICENSE" className="bg-[#0B1020]">Driver&apos;s License</option>
            </select>
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder="ID Number"
              className="min-h-[44px] px-3 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-[#F5F8FF]"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              postAction({
                action: 'saveKyc',
                customerBvn: bvn,
                customerTin: tin || undefined,
                customerIdType: idType,
                customerIdNumber: idNumber,
              })
            }
            className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/[0.14] text-xs font-medium text-[#F5F8FF] hover:bg-white/[0.14] cursor-pointer"
          >
            Save Customer BVN &amp; ID
          </button>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => postAction({ action: 'confirmNgn' })}
              className="min-h-[44px] rounded-2xl bg-[#5E8DFF]/20 border border-[#5E8DFF]/40 text-xs font-semibold text-[#5E8DFF] cursor-pointer"
            >
              BDC: Confirm NGN
            </button>
            <button
              type="button"
              onClick={() => postAction({ action: 'deliverFx' })}
              className="min-h-[44px] rounded-2xl bg-[#17C964]/20 border border-[#17C964]/40 text-xs font-semibold text-[#17C964] cursor-pointer"
            >
              Deliver FX + Receipt
            </button>
          </div>
        </div>
      </div>

      {/* Tranche Ledger */}
      <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#F5F8FF]">Settlement Tranches ({deal.tranches.length})</h2>
          <button
            type="button"
            onClick={() => postAction({ action: 'dispute' })}
            className="text-xs text-[#F31260] hover:underline cursor-pointer"
          >
            Freeze / Dispute Trade
          </button>
        </div>
        {deal.tranches.length === 0 ? (
          <p className="text-xs text-[#AAB7D1]">No Naira transfer tranches logged yet.</p>
        ) : (
          <div className="space-y-2">
            {deal.tranches.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-white/[0.04] text-xs"
              >
                <div>
                  <p className="font-semibold text-[#F5F8FF]">
                    {t.senderName} · {t.senderBank}
                  </p>
                  <p className="font-mono text-[11px] text-[#AAB7D1]">NIP: {t.nipSessionId}</p>
                </div>
                <div className="text-right font-mono">
                  <p className="font-semibold text-[#F5F8FF]">₦{t.amountNgn.toLocaleString()}</p>
                  <span className={t.confirmedByBdc ? 'text-[#17C964]' : 'text-[#F5A524]'}>
                    {t.confirmedByBdc ? 'Confirmed' : 'Pending BDC Check'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showReceipt && <CbnReceiptModal deal={deal} onClose={() => setShowReceipt(false)} />}
    </div>
  );
}
