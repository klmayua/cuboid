'use client';

import { useMemo } from 'react';
import { X, Printer, MessageCircle, ShieldCheck } from 'lucide-react';
import { CuboidLogo } from '@cuboid/design-system';
import { getQrMatrix } from '@/lib/qr-svg';
import type { DealRecord } from '@/lib/deal-store';
import { CBN_PURPOSE_CODES } from '@/lib/nigerian-fx';

function maskValue(val?: string) {
  if (!val) return 'Not Provided';
  if (val.length <= 4) return '••••';
  return `•••••••${val.slice(-4)}`;
}

export function CbnReceiptModal({
  deal,
  onClose,
}: {
  deal: DealRecord;
  onClose: () => void;
}) {
  const verifyUrl = `https://app.cuboid.ng/verify/${deal.receiptNo}`;
  const qr = useMemo(() => getQrMatrix(verifyUrl), [verifyUrl]);
  const purposeLabel =
    CBN_PURPOSE_CODES.find((p) => p.code === deal.purposeCode)?.label || deal.purposeCode;

  const shareReceipt = () => {
    const msg = [
      `*CUBOID CBN-COMPLIANT DIGITAL RECEIPT*`,
      `Receipt: ${deal.receiptNo}`,
      `BDC: ${deal.bdcName} (${deal.bdcLicenseNo})`,
      `Client: ${deal.customerName} (BVN: ${maskValue(deal.customerBvn)})`,
      `FX: ${deal.amount.toLocaleString()} ${deal.currency} @ ₦${deal.rate}`,
      `Naira Value: ₦${deal.totalNgn.toLocaleString()}`,
      `Purpose: ${purposeLabel}`,
      `Verify QR: ${verifyUrl}`,
    ].join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="w-full md:max-w-lg rounded-t-[28px] md:rounded-[28px] bg-[#F5F8FF] text-[#08111F] p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <CuboidLogo variant="mark" mode="dark" width={34} height={34} />
            <div>
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#0A2A66] font-semibold">
                CBN Retail FX Official Receipt
              </p>
              <h2 className="text-base font-bold text-[#08111F]">{deal.bdcName}</h2>
              <p className="text-[11px] font-mono text-slate-600">{deal.bdcLicenseNo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Receipt No</span>
            <span className="font-mono font-semibold">{deal.receiptNo}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Customer Name</span>
            <span className="font-semibold">{deal.customerName}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">BVN / ID ({deal.customerIdType || 'NIN'})</span>
            <span className="font-mono">
              {maskValue(deal.customerBvn)} · {maskValue(deal.customerIdNumber)}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">CBN Purpose Code</span>
            <span className="font-medium">{purposeLabel}</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Foreign Currency</span>
            <span className="font-mono font-bold text-sm">
              {deal.amount.toLocaleString()} {deal.currency}
            </span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Exchange Rate</span>
            <span className="font-mono">₦{deal.rate.toLocaleString()} / {deal.currency}</span>
          </div>
          <div className="flex justify-between py-2 bg-[#0A2A66]/5 px-3 rounded-xl">
            <span className="font-semibold text-[#0A2A66]">Total Naira Settled</span>
            <span className="font-mono font-bold text-base text-[#0A2A66]">
              ₦{deal.totalNgn.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Scannable QR Code */}
        <div className="mt-5 p-4 rounded-2xl bg-white border border-slate-200 flex items-center gap-4">
          <svg
            viewBox={`0 0 ${qr.size} ${qr.size}`}
            className="w-24 h-24 flex-shrink-0"
            role="img"
            aria-label={`QR verification code for ${deal.receiptNo}`}
          >
            <rect width={qr.size} height={qr.size} fill="#FFFFFF" />
            {qr.modules.map((row, rIdx) =>
              row.map((cell, cIdx) =>
                cell ? (
                  <rect
                    key={`${rIdx}-${cIdx}`}
                    x={cIdx}
                    y={rIdx}
                    width={1}
                    height={1}
                    fill="#08111F"
                  />
                ) : null
              )
            )}
          </svg>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[#0A2A66] font-semibold text-xs mb-1">
              <ShieldCheck className="w-4 h-4 text-[#17C964]" />
              Immutable Audit Verification
            </div>
            <p className="text-[11px] text-slate-600 break-all font-mono">{verifyUrl}</p>
            <p className="text-[10px] text-slate-500 mt-1">Hash: {deal.auditHash}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-5 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#0A2A66] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={shareReceipt}
            className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
