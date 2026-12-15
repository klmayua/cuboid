'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Download,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Users,
  Lock,
  UserCheck,
  Building2,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { LICENSED_BDC_OFFERS, getComplianceRungLimits } from '@/lib/engine/nigerian-fx';
import type { AuditEvent, UmbrellaAgent } from '@/lib/engine/types';

interface ComplianceDealRow {
  id: string;
  receiptNo: string;
  customerName: string;
  bdcName: string;
  currency: string;
  amount: number;
  totalNgn: number;
  hasBvn: boolean;
  hasTin: boolean;
  hasId: boolean;
  hasNipProof: boolean;
  status: string;
}

export default function ComplianceLadderPage() {
  const { user } = useCuboidOs();
  const [deals, setDeals] = useState<ComplianceDealRow[]>([]);
  const [agents, setAgents] = useState<UmbrellaAgent[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [summary, setSummary] = useState({ totalDeals: 0, fxbtReadyCount: 0, pendingKycCount: 0 });

  const [bvn, setBvn] = useState('22345678910');
  const [nin, setNin] = useState('64829103847');
  const [selectedBdcId, setSelectedBdcId] = useState(LICENSED_BDC_OFFERS[2].id);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadAll() {
    const [compRes, auditRes] = await Promise.all([
      fetch('/api/compliance/export').then((r) => r.json()).catch(() => ({ success: false })),
      fetch('/api/audit').then((r) => r.json()).catch(() => ({ success: false })),
    ]);
    if (compRes.success && compRes.data) {
      setDeals(compRes.data.deals ?? []);
      setAgents(compRes.data.umbrellaAgents ?? []);
      setSummary({
        totalDeals: compRes.data.totalDeals ?? 0,
        fxbtReadyCount: compRes.data.fxbtReadyCount ?? 0,
        pendingKycCount: compRes.data.pendingKycCount ?? 0,
      });
    }
    if (auditRes.success && Array.isArray(auditRes.data)) {
      setAuditLog(auditRes.data.slice(0, 12));
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleVerifyKyc() {
    const res = await fetch('/api/compliance/kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verifyKyc', bvn, nin, agentName: user.name }),
    });
    const json = await res.json();
    setNotice(json.success ? json.data.message : json.message);
    if (json.success) void loadAll();
  }

  async function handleRequestUmbrella() {
    const res = await fetch('/api/compliance/kyc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'requestUmbrella',
        bdcId: selectedBdcId,
        agentName: user.name,
        phone: user.phone,
        state: user.state,
      }),
    });
    const json = await res.json();
    setNotice(json.success ? json.data.message : json.message);
    if (json.success) void loadAll();
  }

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/35 text-[11px] text-[#5E8DFF] mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            BOFIA s.57(1) · CBN FXBT · NFIU goAML
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Compliance Ladder &amp; Regulatory Exports
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            1-click CBN FXBT CSV &amp; NFIU goAML XML downloads generated straight from settled Light Escrow deals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/compliance/export?format=fxbt-csv"
            download="cbn-fxbt-report-2026.csv"
            className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" /> FXBT CSV
          </a>
          <a
            href="/api/compliance/export?format=goaml-xml"
            download="nfiu-goaml-ctr-2026.xml"
            className="min-h-[44px] px-4 rounded-2xl bg-white/[0.06] border border-white/[0.14] text-xs font-semibold text-white inline-flex items-center gap-2"
          >
            <FileCode2 className="w-4 h-4 text-[#5E8DFF]" /> goAML XML
          </a>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/35 text-xs text-[#17C964] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#0B1020] border border-white/[0.08]">
          <p className="text-xs text-[#7183A6]">Tracked Deals</p>
          <p className="text-2xl font-bold text-white mt-1">{summary.totalDeals}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0B1020] border border-white/[0.08]">
          <p className="text-xs text-[#7183A6]">FXBT Ready</p>
          <p className="text-2xl font-bold text-[#17C964] mt-1">{summary.fxbtReadyCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0B1020] border border-white/[0.08]">
          <p className="text-xs text-[#7183A6]">Pending KYC</p>
          <p className="text-2xl font-bold text-[#F5A524] mt-1">{summary.pendingKycCount}</p>
        </div>
      </div>

      {/* Deal Compliance Readiness */}
      <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <h2 className="text-sm font-semibold text-white">Deal-Level FXBT / goAML Audit</h2>
        <div className="space-y-2">
          {deals.map((row) => {
            const ready = row.hasBvn && row.hasId && row.hasNipProof;
            return (
              <div
                key={row.id}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-semibold text-white">
                    <span className="font-mono text-[#5E8DFF] mr-2">{row.receiptNo}</span>
                    {row.customerName} · {row.amount.toLocaleString()} {row.currency}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-1 text-[11px]">
                    <span className={row.hasBvn ? 'text-[#17C964]' : 'text-[#F31260]'}>
                      {row.hasBvn ? '✓ BVN' : '✕ Missing BVN'}
                    </span>
                    <span className={row.hasId ? 'text-[#17C964]' : 'text-[#F31260]'}>
                      {row.hasId ? '✓ ID' : '✕ Missing ID'}
                    </span>
                    <span className={row.hasNipProof ? 'text-[#17C964]' : 'text-[#F5A524]'}>
                      {row.hasNipProof ? '✓ NIP Proof' : '• Awaiting NIP'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] inline-flex items-center gap-1 ${
                      ready ? 'bg-[#17C964]/15 text-[#17C964]' : 'bg-[#F5A524]/15 text-[#F5A524]'
                    }`}
                  >
                    {ready ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    {ready ? 'Export Ready' : 'Action Needed'}
                  </span>
                  <Link
                    href={`/app/deals/${row.id}`}
                    className="text-xs text-[#5E8DFF] inline-flex items-center gap-1 px-2"
                  >
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5-Rung Progressive Ladder */}
      <div className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">5-Rung Progressive Compliance Ladder</h2>
          <span className="text-xs font-mono text-[#5E8DFF]">Active: Rung {user.complianceRung}</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-2.5">
          {[1, 2, 3, 4, 5].map((r) => {
            const lim = getComplianceRungLimits(r);
            const active = user.complianceRung === r;
            const unlocked = user.complianceRung >= r;
            return (
              <div
                key={r}
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  active
                    ? 'bg-[#0A2A66]/45 border-[#5E8DFF]/60'
                    : unlocked
                    ? 'bg-white/[0.03] border-[#17C964]/30'
                    : 'bg-white/[0.02] border-white/[0.08] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#5E8DFF]">R{r}</span>
                  {unlocked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#17C964]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#7183A6]" />
                  )}
                </div>
                <p className="text-xs font-semibold text-white leading-snug">
                  {lim.label.split(' · ')[1]}
                </p>
                <p className="text-[11px] font-mono text-[#AAB7D1]">
                  {lim.maxTradeUsd === 0 ? 'Tools Only' : `$${lim.maxTradeUsd.toLocaleString()}/trade`}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Rung 3 KYC + Rung 4 Umbrella Enrollment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <UserCheck className="w-4 h-4 text-[#5E8DFF]" /> Verify BVN &amp; NIN (Rung 3)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              maxLength={11}
              value={bvn}
              onChange={(e) => setBvn(e.target.value.replace(/\D/g, ''))}
              placeholder="11-digit BVN"
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
            <input
              type="text"
              maxLength={11}
              value={nin}
              onChange={(e) => setNin(e.target.value.replace(/\D/g, ''))}
              placeholder="11-digit NIN"
              className="min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleVerifyKyc}
            className="w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white cursor-pointer"
          >
            Run NIBSS / NIMC Checksum Validation
          </button>
        </div>

        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Building2 className="w-4 h-4 text-[#00B8D9]" /> Activate BDC Umbrella (Rung 4)
          </div>
          <select
            value={selectedBdcId}
            onChange={(e) => setSelectedBdcId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
          >
            {LICENSED_BDC_OFFERS.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#0B1020]">
                {b.name} ({b.tier === 'TIER_1' ? 'Tier 1 National' : `Tier 2 · ${b.licensedState}`})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRequestUmbrella}
            className="w-full min-h-[44px] rounded-2xl bg-[#17C964] text-[#05070D] text-xs font-bold cursor-pointer"
          >
            Submit Authorized Agent Umbrella Packet
          </button>
        </div>
      </div>

      {/* Rung 4 Umbrella Roster & Live Cryptographic Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Users className="w-4 h-4 text-[#00B8D9]" /> Rung 4 Authorized Agent Roster ({agents.length})
          </div>
          <div className="space-y-2">
            {agents.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-xl bg-[#05070D] border border-white/[0.06] flex items-center justify-between text-xs"
              >
                <div>
                  <p className="text-white font-medium">{a.name}</p>
                  <p className="text-[11px] font-mono text-[#7183A6]">
                    {a.sponsorBdc} · {a.state}
                  </p>
                </div>
                <span className="font-mono text-[#5E8DFF]">
                  ${a.dailyUsedUsd.toLocaleString()} / ${(a.dailyCapUsd / 1000).toFixed(0)}k
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.08] space-y-3">
          <h2 className="text-sm font-semibold text-white">Live Platform Audit Chain (SHA-256)</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {auditLog.map((e) => (
              <div
                key={e.id}
                className="p-2.5 rounded-xl bg-[#05070D] border border-white/[0.06] text-[11px] space-y-0.5"
              >
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-[#5E8DFF]">{e.action}</span>
                  <span className="font-mono text-[#7183A6]">{e.hash}</span>
                </div>
                <p className="text-[#CBD5E1]">{e.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
