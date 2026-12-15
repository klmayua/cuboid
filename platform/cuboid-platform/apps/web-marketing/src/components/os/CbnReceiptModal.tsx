'use client';

import { useMemo, useState } from 'react';
import { X, Printer, CheckCircle2, Copy, Check, MessageCircle, ShieldCheck } from 'lucide-react';
import { generateQrSvg } from '@/lib/qr-svg';
import { CBN_PURPOSE_CODES } from '@/lib/engine/nigerian-fx';
import type { DealRecord } from '@/lib/engine/types';

export function CbnReceiptModal({
  deal,
  onClose,
}: {
  deal: DealRecord;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const purposeLabel =
    CBN_PURPOSE_CODES.find((p) => p.code === deal.purposeCode)?.label ?? deal.purposeCode;

  const verifyPayload = useMemo(
    () =>
      `CUBOID-CBN-RCP|${deal.receiptNo}|${deal.bdcLicenseNo}|${deal.currency}${deal.amount}|NGN${deal.totalNgn}|${deal.auditHash}`,
    [deal]
  );

  const qrSvg = useMemo(() => generateQrSvg(verifyPayload, 160), [verifyPayload]);

  function handleCopy() {
    navigator.clipboard?.writeText(verifyPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleWhatsAppShare() {
    const text = [
      `*CBN DIGITAL FX RECEIPT — CUBOID*`,
      `Receipt No: ${deal.receiptNo}`,
      `Licensed BDC: ${deal.bdcName} (${deal.bdcLicenseNo})`,
      `Client: ${deal.customerName}`,
      `FX Amount: ${deal.amount.toLocaleString()} ${deal.currency} @ ₦${deal.rate.toLocaleString()}`,
      `Naira Total: ₦${deal.totalNgn.toLocaleString('en-NG')}`,
      `Purpose: ${purposeLabel}`,
      `Audit Hash: ${deal.auditHash}`,
      `Status: VERIFIED & SETTLED`,
    ].join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="CBN Verified FX Digital Receipt"
      onClick={onClose}
    >
      <div
        className="w-full lg:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[28px] lg:rounded-[28px] bg-[#0B1020] border border-[#17C964]/40 p-5 lg:p-6 space-y-5 shadow-2xl"
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#17C964]/15 border border-[#17C964]/40 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#17C964]" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#17C964]">
                CBN FXBT &amp; NFIU goAML Compliant
              </p>
              <h2 className="text-base font-bold text-white">{deal.receiptNo}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] flex items-center justify-center text-[#AAB7D1] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scannable QR & Hash */}
        <div className="p-4 rounded-2xl bg-[#05070D] border border-white/[0.10] flex flex-col sm:flex-row items-center gap-4">
          <div
            className="p-2.5 rounded-xl bg-white shrink-0"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="space-y-1.5 text-xs w-full min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#17C964]/15 text-[#17C964] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Cryptographically Signed
            </div>
            <p className="text-[#AAB7D1]">
              Scan to verify CBN-licensed BDC settlement, NIP proof deduplication, and BVN/ID audit linkage.
            </p>
            <p className="font-mono text-[11px] text-[#5E8DFF] break-all">{deal.auditHash}</p>
          </div>
        </div>

        {/* Structured Receipt Grid */}
        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">Licensed BDC</span>
            <span className="text-white font-medium text-right">{deal.bdcName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">CBN License / Tier</span>
            <span className="font-mono text-[#5E8DFF] text-right">
              {deal.bdcLicenseNo} · {deal.bdcTier}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">Client Name</span>
            <span className="text-white text-right">{deal.customerName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">KYC (BVN / ID)</span>
            <span className="font-mono text-white text-right">
              BVN ****{deal.customerBvn?.slice(-4) ?? '----'} · {deal.customerIdType ?? 'ID'}{' '}
              {deal.customerIdNumber ? `****${deal.customerIdNumber.slice(-4)}` : ''}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">CBN Purpose</span>
            <span className="text-white text-right">{purposeLabel}</span>
          </div>
          <div className="flex justify-between gap-2 pt-2 border-t border-white/[0.08]">
            <span className="text-[#7183A6]">FX Delivered</span>
            <span className="font-mono font-bold text-white">
              {deal.amount.toLocaleString()} {deal.currency} @ ₦{deal.rate.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#7183A6]">Total NGN Settled</span>
            <span className="font-mono font-bold text-[#17C964] text-sm">
              ₦{deal.totalNgn.toLocaleString('en-NG')}
            </span>
          </div>
          {deal.tranches.length > 0 && (
            <div className="pt-2 border-t border-white/[0.08]">
              <p className="text-[#7183A6] mb-1">Verified NIP Session IDs ({deal.tranches.length})</p>
              {deal.tranches.map((t) => (
                <p key={t.id} className="font-mono text-[10px] text-[#CBD5E1] break-all">
                  • {t.senderBank}: {t.nipSessionId} (₦{t.amountNgn.toLocaleString('en-NG')})
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="min-h-[44px] px-3 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-3 rounded-2xl bg-white/[0.08] border border-white/[0.12] text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#17C964]" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy Hash'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-3 rounded-2xl bg-[#0A2A66]/70 border border-[#5E8DFF]/40 text-xs font-medium text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>
    </div>
  );
}
