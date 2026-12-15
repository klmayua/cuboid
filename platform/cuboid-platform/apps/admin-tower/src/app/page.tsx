import { ControlTowerSidebar } from '@/components/Sidebar';
import { Card } from '@cuboid/design-system';
import {
  Activity,
  Users,
  ShieldCheck,
  AlertTriangle,
  Clock,
  TrendingUp,
  Lock,
} from 'lucide-react';

const NIGERIAN_LIVE_FLOWS = [
  {
    id: 'RCP-CBN-2026-9001',
    client: 'Adebayo Ogunleye',
    bdc: 'Abbufx BDC Ltd (Lagos T2)',
    amount: '$5,000 USD · ₦7.62M',
    purpose: 'P01 School Fees',
    status: 'NIP_PROOF_VERIFIED',
    time: '4m ago',
  },
  {
    id: 'RCP-CBN-2026-9000',
    client: 'Dr. Chioma Okafor',
    bdc: 'Trurate Global BDC (National T1)',
    amount: '£3,200 GBP · ₦6.20M',
    purpose: 'P02 Medical',
    status: 'QR_RECEIPT_ISSUED',
    time: '32m ago',
  },
  {
    id: 'RCP-CBN-2026-8999',
    client: 'Mansa Logistics Ltd',
    bdc: 'Dula Global BDC (Abuja T1)',
    amount: '$15,000 USD · ₦22.89M',
    purpose: 'P05 SME Import',
    status: 'BDC_CONFIRMED_NGN',
    time: '1h ago',
  },
];

export default function OpsDashboard() {
  return (
    <div className="flex min-h-screen bg-[#05070D] text-white">
      <div className="hidden md:block">
        <ControlTowerSidebar />
      </div>
      <main className="flex-1 md:ml-64 p-4 md:p-8 max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[11px] font-mono text-[#5E8DFF] mb-2">
              CBN 2026 BDC &amp; NFIU goAML Oversight
            </span>
            <h1 className="text-2xl md:text-3xl font-display text-white">
              Cuboid Compliance &amp; Operations Tower
            </h1>
            <p className="text-sm text-[#7183A6] mt-0.5">
              Real-time Nigerian FX Light Escrow, NIP replay shield, and 24-hour NFEM resale telemetry.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0B1020] border border-white/[0.10]">
              <span className="w-2 h-2 rounded-full bg-[#17C964] animate-pulse" />
              <span className="text-xs text-white">NFEM Ref ₦1,392 · Mid ₦1,521</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <Card variant="glass" className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-2">
              <Activity className="w-5 h-5 text-[#5E8DFF]" />
              <span className="text-xs text-[#17C964] flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> Live
              </span>
            </div>
            <p className="text-xl md:text-2xl font-mono text-white">₦1.48B</p>
            <p className="text-xs text-[#7183A6] mt-1">24h Light Escrow Volume</p>
          </Card>

          <Card variant="glass" className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-2">
              <ShieldCheck className="w-5 h-5 text-[#17C964]" />
              <span className="text-[11px] font-mono text-[#17C964]">100%</span>
            </div>
            <p className="text-xl md:text-2xl font-mono text-white">82 BDCs</p>
            <p className="text-xs text-[#7183A6] mt-1">2 Tier-1 · 80 Tier-2 Licensed</p>
          </Card>

          <Card variant="glass" className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-2">
              <Lock className="w-5 h-5 text-[#00B8D9]" />
            </div>
            <p className="text-xl md:text-2xl font-mono text-white">14</p>
            <p className="text-xs text-[#7183A6] mt-1">NIP Replays Blocked (30d)</p>
          </Card>

          <Card variant="glass" className="p-4 md:p-5">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle className="w-5 h-5 text-[#F5A524]" />
              <span className="text-xs font-mono text-[#F5A524]">2 Lots</span>
            </div>
            <p className="text-xl md:text-2xl font-mono text-white">&lt; 6h NFEM</p>
            <p className="text-xs text-[#7183A6] mt-1">24h Resale Alerts Active</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card variant="glass" className="lg:col-span-2 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Live Nigerian Light Escrow Settlements</h2>
              <span className="text-xs font-mono text-[#5E8DFF]">FXBT / goAML Synced</span>
            </div>
            <div className="space-y-2.5">
              {NIGERIAN_LIVE_FLOWS.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-xl bg-white/[0.04] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {tx.client} <span className="text-[#7183A6]">· {tx.bdc}</span>
                    </p>
                    <p className="text-xs font-mono text-[#AAB7D1] mt-0.5">
                      {tx.id} · {tx.amount} · {tx.purpose}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-[#17C964]/15 text-[#17C964] text-[10px] font-mono">
                      {tx.status}
                    </span>
                    <span className="text-xs text-[#7183A6]">{tx.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="glass" className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#00B8D9]" />
              <h2 className="text-base font-semibold text-white">Regulatory Health</h2>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-white/[0.04] flex justify-between">
                <span className="text-[#AAB7D1]">BOFIA s.57(1) BDC Routing</span>
                <span className="text-[#17C964] font-mono">ENFORCED</span>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] flex justify-between">
                <span className="text-[#AAB7D1]">Tier-2 State Geoboundary</span>
                <span className="text-[#17C964] font-mono">ACTIVE</span>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] flex justify-between">
                <span className="text-[#AAB7D1]">NIBSS NIP Replay Shield</span>
                <span className="text-[#17C964] font-mono">ONLINE</span>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.04] flex justify-between">
                <span className="text-[#AAB7D1]">CBN 24h NFEM Watch</span>
                <span className="text-[#F5A524] font-mono inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> 1.8h min
                </span>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
