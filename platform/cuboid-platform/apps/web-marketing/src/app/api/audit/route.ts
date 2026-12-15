import { NextResponse } from 'next/server';
import { getLedger } from '@/lib/engine/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ledger = getLedger();
  return NextResponse.json({
    success: true,
    data: ledger.auditLog,
    meta: { count: ledger.auditLog.length },
  });
}
