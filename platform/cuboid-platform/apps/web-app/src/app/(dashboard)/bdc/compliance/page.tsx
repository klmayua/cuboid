'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, Button } from '@cuboid/design-system';
import {
  FileSpreadsheet,
  FileCode2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Users,
  ArrowRight,
  Download,
} from 'lucide-react';

interface DealComplianceRow {
  id: string;
  receiptNo: string;
  customerName: string;
  currency: string;
  amount: number;
  totalNgn: number;
  hasBvn: boolean;
  hasTin: boolean;
  hasId: boolean;
  hasNipProof: boolean;
  status: string;
}

const UMBRELLA_AGENTS = [
  {
    id: 'agent-1',
    name: 'Tunde Bakare',
    phone: '+2348035550101',
    state: 'Lagos',
    rung: 4,
    dailyUsedUsd: 18500,
    dailyCapUsd: 200000,
    status: 'ACTIVE',
  },
  {
    id: 'agent-2',
    name: 'Sadiq Abdullahi',
    phone: '+2348065550199',
    state: 'FCT',
    rung: 4,
    dailyUsedUsd: 42000,
    dailyCapUsd: 200000,
    status: 'ACTIVE',
  },
  {
    id: 'agent-3',
    name: 'Ngozi Eze',
    phone: '+2348095550244',
    state: 'Rivers',
    rung: 3,
    dailyUsedUsd: 4500,
    dailyCapUsd: 20000,
    status: 'PENDING_TIN',
  },
];

export default function BdcComplianceExportPage() {
  const [rows, setRows] = useState<DealComplianceRow[]>([]);
  const [summary, setSummary] = useState({ totalDeals: 0, fxbtReadyCount: 0, pendingKycCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/compliance/export')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          setRows(json.data.deals ?? []);
          setSummary({
            totalDeals: json.data.totalDeals ?? 0,
            fxbtReadyCount: json.data.fxbtReadyCount ?? 0,
            pendingKycCount: json.data.pendingKycCount ?? 0,
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0A2A66]/60 border border-[#5E8DFF]/30 text-xs text-[#5E8DFF] mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            CBN FXBT &amp; NFIU goAML Automation
          </div>
          <h1 className="text-2xl md:text-3xl font-display font-light text-white">
            Regulatory Returns &amp; Umbrella Roster
          </h1>
          <p className="text-sm text-[#7183A6] mt-1">
            Generate zero-typing CBN FX BDC Purchase Tracker CSVs and NFIU goAML CTR XML packets straight from settled deals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/compliance/export?format=fxbt-csv" download="cbn-fxbt-report-2026.csv">
            <Button variant="primary" size="sm" leftIcon={<Download className="w-4 h-4" />}>
              Download FXBT CSV
            </Button>
          </a>
          <a href="/api/compliance/export?format=goaml-xml" download="nfiu-goaml-ctr-2026.xml">
            <Button variant="secondary" size="sm" leftIcon={<FileCode2 className="w-4 h-4" />}>
              Download goAML XML
            </Button>
          </a>
        </div>
      </div>

      {/* Readiness Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Tracked Deals</p>
          <p className="text-2xl font-display text-white mt-1">{summary.totalDeals}</p>
          <p className="text-xs text-[#7183A6] mt-1">Current reporting cycle</p>
        </Card>
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">FXBT / goAML Complete</p>
          <p className="text-2xl font-display text-[#17C964] mt-1">{summary.fxbtReadyCount}</p>
          <p className="text-xs text-[#7183A6] mt-1">BVN + ID + NIP Session ID attached</p>
        </Card>
        <Card variant="glass" size="compact">
          <p className="text-xs text-[#7183A6]">Action Needed</p>
          <p
            className={`text-2xl font-display mt-1 ${
              summary.pendingKycCount > 0 ? 'text-[#F5A524]' : 'text-[#17C964]'
            }`}
          >
            {summary.pendingKycCount}
          </p>
          <p className="text-xs text-[#7183A6] mt-1">Missing KYC or NIP proof</p>
        </Card>
      </div>

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card variant="glass" className="p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-white font-medium">
              <FileSpreadsheet className="w-4 h-4 text-[#17C964]" />
              <span>CBN FX BDC Purchase Tracker (FXBT)</span>
            </div>
            <p className="text-xs text-[#7183A6]">
              Includes BDC License, Purpose Code, Customer BVN/TIN, NIP Session IDs, and cryptographic receipt hash.
            </p>
          </div>
          <a href="/api/compliance/export?format=fxbt-csv" download="cbn-fxbt-report-2026.csv" className="shrink-0">
            <Button variant="secondary" size="sm">Export CSV</Button>
          </a>
        </Card>

        <Card variant="glass" className="p-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-white font-medium">
              <FileCode2 className="w-4 h-4 text-[#5E8DFF]" />
              <span>NFIU goAML CTR / STR Schema</span>
            </div>
            <p className="text-xs text-[#7183A6]">
              Schema-aligned XML wrapping customer KYC, local NGN equivalents, FX rates, and BDC entity metadata.
            </p>
          </div>
          <a href="/api/compliance/export?format=goaml-xml" download="nfiu-goaml-ctr-2026.xml" className="shrink-0">
            <Button variant="secondary" size="sm">Export XML</Button>
          </a>
        </Card>
      </div>

      {/* Deal-level Audit Readiness */}
      <Card variant="glass" className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-white">Deal Compliance Audit</h2>
          <span className="text-xs text-[#7183A6]">Click any incomplete deal to attach BVN/NIN</span>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-white/[0.04] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row) => {
              const ready = row.hasBvn && row.hasId && row.hasNipProof;
              return (
                <div
                  key={row.id}
                  className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#5E8DFF]">{row.receiptNo}</span>
                      <span className="text-sm font-medium text-white">{row.customerName}</span>
                      <span className="text-xs font-mono text-[#CBD5E1]">
                        {row.amount.toLocaleString('en-US')} {row.currency} · ₦
                        {row.totalNgn.toLocaleString('en-NG')}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]">
                      <span className={row.hasBvn ? 'text-[#17C964]' : 'text-[#F31260]'}>
                        {row.hasBvn ? '✓ BVN' : '✕ Missing BVN'}
                      </span>
                      <span className={row.hasTin ? 'text-[#17C964]' : 'text-[#F5A524]'}>
                        {row.hasTin ? '✓ TIN' : '• TIN Optional'}
                      </span>
                      <span className={row.hasId ? 'text-[#17C964]' : 'text-[#F31260]'}>
                        {row.hasId ? '✓ ID' : '✕ Missing ID'}
                      </span>
                      <span className={row.hasNipProof ? 'text-[#17C964]' : 'text-[#F5A524]'}>
                        {row.hasNipProof ? '✓ NIP Proof' : '• Awaiting NIP'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {ready ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#17C964]/15 text-[#17C964] text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5A524]/15 text-[#F5A524] text-xs">
                        <AlertTriangle className="w-3.5 h-3.5" /> Fix KYC
                      </span>
                    )}
                    <Link
                      href={`/deals/${row.id}`}
                      className="inline-flex items-center gap-1 text-xs text-[#5E8DFF] hover:text-white min-h-[36px] px-2"
                    >
                      Inspect <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Rung 4 Authorized Agent Umbrella Roster */}
      <Card variant="glass" className="p-4 md:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00B8D9]" />
            <h2 className="text-lg font-medium text-white">Rung 4 Authorized Agent Umbrella Roster</h2>
          </div>
          <span className="text-xs font-mono text-[#7183A6]">{UMBRELLA_AGENTS.length} Sponsored Brokers</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {UMBRELLA_AGENTS.map((agent) => (
            <div
              key={agent.id}
              className="p-3.5 rounded-xl bg-[#05070D]/60 border border-white/[0.08] space-y-2"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-white">{agent.name}</p>
                <span className="px-2 py-0.5 rounded-full bg-[#0A2A66] text-[#5E8DFF] text-[10px] font-mono">
                  Rung {agent.rung}
                </span>
              </div>
              <p className="text-xs font-mono text-[#7183A6]">
                {agent.phone} · {agent.state}
              </p>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-white/[0.06]">
                <span className="text-[#7183A6]">Daily Utilization</span>
                <span className="font-mono text-white">
                  ${agent.dailyUsedUsd.toLocaleString('en-US')} / $
                  {agent.dailyCapUsd.toLocaleString('en-US')}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
