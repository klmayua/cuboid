'use client';

import Link from 'next/link';
import { WifiOff, RefreshCw, MessageSquare, Receipt } from 'lucide-react';
import { CuboidLogo } from '@cuboid/design-system';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-[#05070D] text-[#F5F8FF] flex flex-col items-center justify-center px-6 text-center">
      <CuboidLogo variant="mark" mode="light" width={48} height={48} className="mb-6" />
      <div className="w-14 h-14 rounded-2xl bg-[#F5A524]/15 border border-[#F5A524]/30 flex items-center justify-center mb-4">
        <WifiOff className="w-7 h-7 text-[#F5A524]" />
      </div>
      <h1 className="text-2xl font-display font-medium mb-2">You are currently offline</h1>
      <p className="text-sm text-[#AAB7D1] max-w-sm mb-6">
        Your network signal dropped. You can still compose quotes or save client notes—Cuboid will sync them automatically once data returns.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[44px] flex-1 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/30 text-sm font-medium inline-flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
        <Link
          href="/quotes"
          className="min-h-[44px] flex-1 px-4 py-3 rounded-2xl bg-white/[0.08] border border-white/[0.14] text-sm font-medium inline-flex items-center justify-center gap-2"
        >
          <Receipt className="w-4 h-4" />
          Offline Quotes
        </Link>
      </div>
      <Link
        href="/trade"
        className="mt-4 text-xs text-[#5E8DFF] inline-flex items-center gap-1.5"
      >
        <MessageSquare className="w-3.5 h-3.5" />
        Back to Chat-to-Trade
      </Link>
    </div>
  );
}
