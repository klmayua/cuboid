export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getDealStore } from '@/lib/deal-store';

export async function GET() {
  return NextResponse.json({
    success: true,
    data: getDealStore(),
  });
}
