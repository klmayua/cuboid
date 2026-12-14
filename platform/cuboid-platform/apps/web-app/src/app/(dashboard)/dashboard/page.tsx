'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card, Button } from '@cuboid/design-system';
import { useAuthStore, selectUser, selectBalanceMasked } from '@/features/auth';
import {
  MessageSquare,
  Receipt,
  Building,
  Shield,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';

interface SummaryDeal {
  id: string;
  receiptNo: string;
  customerName: string;
  bdcName: string;
  currency: string;
  amount: number;
  rate: number;
  totalNgn: number;
  status: string;
}

export default function DashboardPage() {
  const user = useAuthStore(selectUser);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const [deals, setDeals] = useState<SummaryDeal[]>([]);

  useEffect(() => {
    fetch('/api/deals')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setDeals(json.data);
        }
      })
      .catch(() => undefined);
  }, []);

  const totalNgnVolume = deals.reduce((acc, d) => acc + (d.totalNgn || 0), 0);
  const settledCount = deals.filter((d) => d.status === 'FX_DELIVERED_RECEIPT_ISSUED').length;

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-[11px] font-mono text-[#5E8DFF] mb-2">
            Rung {user?.complianceRung ?? 4} · {user?.state ?? 'Lagos'}
          </span>
          <h1 className="text-2xl md:text-3xl font-display font-light text-white">
            Nigerian FX Command
          </h1>
          <p className="text-sm text-[#7183A6] mt-0.5">
            Active Desk: {user?.partnerBdcName ?? user?.bdcLicenseNumber ?? 'CBN-Licensed Network'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/trade">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Chat-to-Trade
            </Button>
          </Link>
          <Link href="/quotes">
            <Button variant="secondary" size="sm">
              Quick Quote
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[#7183A6]">Pipeline Volume</span>
            <Receipt className="w-4 h-4 text-[#5E8DFF]" />
          </div>
          <p className="text-lg md:text-2xl font-mono text-white">
            {balanceMasked ? '₦•••••••' : `₦${totalNgnVolume.toLocaleString('en-NG')}`}
          </p>
          <p className="text-[11px] text-[#17C964] mt-1">{deals.length} active deals</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[#7183A6]">CBN NFEM Ref</span>
            <ShieldCheck className="w-4 h-4 text-[#17C964]" />
          </div>
          <p className="text-lg md:text-2xl font-mono text-white">₦1,392</p>
          <p className="text-[11px] text-[#7183A6] mt-1">Parallel Mid ₦1,521</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[#7183A6]">QR Receipts</span>
            <CheckCircle2 className="w-4 h-4 text-[#00B8D9]" />
          </div>
          <p className="text-lg md:text-2xl font-display text-white">{settledCount}</p>
          <p className="text-[11px] text-[#7183A6] mt-1">FXBT / goAML ready</p>
        </Card>

        <Card variant="glass" size="compact">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[#7183A6]">Daily Limit</span>
            <Shield className="w-4 h-4 text-[#F5A524]" />
          </div>
          <p className="text-lg md:text-2xl font-mono text-white">
            ${(user?.dailyLimitUsd ?? 200000).toLocaleString('en-US')}
          </p>
          <p className="text-[11px] text-[#7183A6] mt-1">Rung {user?.complianceRung ?? 4}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <Card variant="glass" className="lg:col-span-2 p-4 md:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base md:text-lg font-medium text-white">Recent Light Escrow Deals</h2>
            <Link href="/trade" className="text-xs text-[#5E8DFF] hover:text-white">
              New Trade →
            </Link>
          </div>
          <div className="space-y-2.5">
            {deals.map((deal, i) => (
              <motion.div
                key={deal.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/deals/${deal.id}`}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {deal.customerName} · {deal.bdcName}
                    </p>
                    <p className="text-xs font-mono text-[#7183A6] mt-0.5">
                      {deal.receiptNo} ·{' '}
                      {balanceMasked
                        ? '••••'
                        : `${deal.amount.toLocaleString()} ${deal.currency} @ ₦${deal.rate}`}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] text-[11px] font-mono text-[#5E8DFF] shrink-0">
                    {deal.status === 'FX_DELIVERED_RECEIPT_ISSUED' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#17C964]" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-[#F5A524]" />
                    )}
                    {deal.status.split('_')[0]}
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </Card>

        <Card variant="glass" className="p-4 md:p-6 space-y-2.5">
          <h2 className="text-base md:text-lg font-medium text-white mb-3">Quick Workflows</h2>
          {[
            { label: 'Chat-to-Trade Matching', href: '/trade', icon: MessageSquare },
            { label: 'WhatsApp Quick Quote', href: '/quotes', icon: Receipt },
            { label: 'BDC Tower & 24h Clock', href: '/bdc', icon: Building },
            { label: '5-Rung Trust Ladder', href: '/trust', icon: Shield },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between p-3.5 min-h-[44px] rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] transition-colors"
              >
                <span className="flex items-center gap-2.5 text-sm text-white">
                  <Icon className="w-4 h-4 text-[#5E8DFF]" />
                  {item.label}
                </span>
                <ArrowRight className="w-4 h-4 text-[#7183A6]" />
              </Link>
            );
          })}
        </Card>
      </div>
    </div>
  );
}
