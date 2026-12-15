'use client';

import Link from 'next/link';
import { WifiOff, RefreshCw, ArrowRight } from 'lucide-react';

export default function OfflinePage() {
  return (
    <main className="min-h-screen bg-[#05070D] text-[#F5F8FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full p-6 rounded-[28px] bg-[#0B1020] border border-white/[0.10] text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#F5A524]/15 border border-[#F5A524]/40 flex items-center justify-center mx-auto">
          <WifiOff className="w-7 h-7 text-[#F5A524]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-white">You&apos;re Offline</h1>
          <p className="text-sm text-[#AAB7D1]">
            Cuboid FX keeps your Quick Quote calculator and offline drafts ready. Any saved quotes sync automatically once MTN / Airtel / Glo data returns.
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Connection
          </button>
          <Link
            href="/app/quotes"
            className="w-full min-h-[46px] rounded-2xl bg-white/[0.06] border border-white/[0.10] text-sm text-[#CBD5E1] flex items-center justify-center gap-2"
          >
            Open Offline Quick Quotes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
