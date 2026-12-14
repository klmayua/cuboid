export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDealById, isNipSessionIdUsed, persistDealStore, registerNipSessionId } from '@/lib/deal-store';

const ProofSchema = z.object({
  action: z.literal('uploadProof'),
  amountNgn: z.number().positive(),
  nipSessionId: z.string().min(12),
  senderBank: z.string().min(2),
  senderName: z.string().min(2),
});

const KycSchema = z.object({
  action: z.literal('saveKyc'),
  customerBvn: z.string().length(11),
  customerTin: z.string().min(6).optional(),
  customerIdType: z.enum(['NIN', 'PASSPORT', 'DRIVERS_LICENSE']),
  customerIdNumber: z.string().min(6),
});

export async function GET(
  _req: Request,
  context: { params: { id: string } }
) {
  const deal = getDealById(context.params.id);
  if (!deal) {
    return NextResponse.json({ success: false, message: 'Deal not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, data: deal });
}

export async function POST(
  req: Request,
  context: { params: { id: string } }
) {
  const deal = getDealById(context.params.id);
  if (!deal) {
    return NextResponse.json({ success: false, message: 'Deal not found' }, { status: 404 });
  }

  try {
    const body = await req.json();

    if (body.action === 'uploadProof') {
      const parsed = ProofSchema.parse(body);
      if (isNipSessionIdUsed(parsed.nipSessionId)) {
        return NextResponse.json(
          {
            success: false,
            errorCode: 'DUPLICATE_NIP_SESSION',
            message: 'Duplicate NIBSS NIP Session ID detected. This transfer receipt has already been used.',
          },
          { status: 409 }
        );
      }

      registerNipSessionId(parsed.nipSessionId);
      deal.tranches.push({
        id: `trn-${Date.now()}`,
        amountNgn: parsed.amountNgn,
        nipSessionId: parsed.nipSessionId.trim(),
        senderBank: parsed.senderBank,
        senderName: parsed.senderName,
        uploadedAt: new Date().toISOString(),
        confirmedByBdc: false,
      });
      if (deal.status === 'RATE_LOCKED') {
        deal.status = 'NGN_PROOF_UPLOADED';
      }
      persistDealStore();

      const nameMismatchWarning =
        deal.customerName &&
        !parsed.senderName.toLowerCase().includes(deal.customerName.toLowerCase().split(' ')[0]);

      return NextResponse.json({
        success: true,
        data: deal,
        warning: nameMismatchWarning
          ? 'Third-party Naira sender detected (sender name differs from client KYC name). Verify authorization.'
          : undefined,
      });
    }

    if (body.action === 'confirmNgn') {
      deal.tranches = deal.tranches.map((t) => ({ ...t, confirmedByBdc: true }));
      deal.status = 'NGN_CONFIRMED_BY_BDC';
      persistDealStore();
      return NextResponse.json({ success: true, data: deal });
    }

    if (body.action === 'saveKyc') {
      const parsed = KycSchema.parse(body);
      deal.customerBvn = parsed.customerBvn;
      deal.customerTin = parsed.customerTin;
      deal.customerIdType = parsed.customerIdType;
      deal.customerIdNumber = parsed.customerIdNumber;
      persistDealStore();
      return NextResponse.json({ success: true, data: deal });
    }

    if (body.action === 'deliverFx') {
      if (!deal.customerBvn || !deal.customerIdNumber) {
        return NextResponse.json(
          {
            success: false,
            errorCode: 'CBN_KYC_REQUIRED',
            message: 'CBN guidelines require customer BVN and ID (NIN/Passport) before issuing final FX & digital receipt.',
          },
          { status: 400 }
        );
      }
      deal.status = 'FX_DELIVERED_RECEIPT_ISSUED';
      deal.completedAt = new Date().toISOString();
      persistDealStore();
      return NextResponse.json({ success: true, data: deal });
    }

    if (body.action === 'dispute') {
      deal.status = 'DISPUTED';
      persistDealStore();
      return NextResponse.json({ success: true, data: deal });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { success: false, message: (err as Error).message },
      { status: 400 }
    );
  }
}
