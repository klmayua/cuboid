'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  MessageSquare,
  X,
} from 'lucide-react';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';
import { NIGERIAN_STATES } from '@/lib/engine/nigerian-fx';
import type { ClientRecord, FxCurrency } from '@/lib/engine/types';

export default function BrokerClientsPage() {
  const { balanceMasked } = useCuboidOs();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('0803');
  const [type, setType] = useState<'INDIVIDUAL' | 'SME' | 'CORPORATE'>('INDIVIDUAL');
  const [state, setState] = useState<string>('Lagos');
  const [bvn, setBvn] = useState('');
  const [tin, setTin] = useState('');
  const [preferredCurrency, setPreferredCurrency] = useState<FxCurrency>('USD');

  async function loadClients(search = '') {
    const res = await fetch(`/api/clients${search ? `?q=${encodeURIComponent(search)}` : ''}`);
    const json = await res.json();
    if (json.success && Array.isArray(json.data)) setClients(json.data);
  }

  useEffect(() => {
    void loadClients();
  }, []);

  async function handleAddClient(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, type, state, bvn, tin, preferredCurrency }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setClients((prev) => [json.data, ...prev]);
        setShowAdd(false);
        setName('');
        setBvn('');
        setTin('');
      }
    } finally {
      setSaving(false);
    }
  }

  const filtered = clients.filter(
    (c) =>
      !query.trim() ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.includes(query) ||
      c.state.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
            Broker Client Book (CRM)
          </h1>
          <p className="text-xs lg:text-sm text-[#AAB7D1]">
            BVN/TIN compliance tags, last quoted rate memory, and 1-tap trade launch.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add Nigerian Client
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#7183A6] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search client name, +234 phone, or state..."
          className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-[#0B1020] border border-white/[0.10] text-sm text-white focus:outline-none focus:border-[#5E8DFF]"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="p-4 lg:p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">{c.name}</h2>
                <p className="text-xs font-mono text-[#7183A6] mt-0.5">
                  {c.phone} · {c.state} · {c.type}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                  c.kycStatus === 'VERIFIED'
                    ? 'bg-[#17C964]/15 text-[#17C964]'
                    : 'bg-[#F5A524]/15 text-[#F5A524]'
                }`}
              >
                {c.kycStatus === 'VERIFIED' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5" />
                )}
                {c.kycStatus.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-white/[0.04] font-mono text-xs">
              <div>
                <span className="text-[10px] text-[#7183A6] font-sans block">Last Rate</span>
                <span className="text-white font-semibold">₦{c.lastQuotedRate.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#7183A6] font-sans block">Volume</span>
                <span className="text-[#5E8DFF] font-semibold">
                  {balanceMasked ? '•••' : `$${(c.lifetimeVolumeUsd / 1000).toFixed(1)}k`}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[#7183A6] font-sans block">Preferred</span>
                <span className="text-[#17C964]">{c.preferredCurrency}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Link
                href={`/app/quotes?client=${encodeURIComponent(c.name)}&currency=${c.preferredCurrency}&rate=${c.lastQuotedRate}`}
                className="flex-1 min-h-[42px] rounded-xl bg-white/[0.06] border border-white/[0.10] text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5 text-[#5E8DFF]" /> Quick Quote
              </Link>
              <Link
                href={`/app/trade?client=${encodeURIComponent(c.name)}&currency=${c.preferredCurrency}`}
                className="flex-1 min-h-[42px] rounded-xl bg-[#0A2A66]/60 border border-[#5E8DFF]/40 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#5E8DFF]" /> Start Trade
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Add Client Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={handleAddClient}
            onClick={(e) => e.stopPropagation()}
            className="w-full lg:max-w-md rounded-t-[28px] lg:rounded-[28px] bg-[#0B1020] border border-white/[0.14] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Onboard FX Client</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-white/[0.06] flex items-center justify-center text-[#AAB7D1]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name or SME business name"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-sm text-white"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0803 555 0199"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
              <select
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                {NIGERIAN_STATES.map((s) => (
                  <option key={s} value={s} className="bg-[#0B1020]">{s}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'INDIVIDUAL' | 'SME' | 'CORPORATE')}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                <option value="INDIVIDUAL" className="bg-[#0B1020]">Individual</option>
                <option value="SME" className="bg-[#0B1020]">SME Importer</option>
                <option value="CORPORATE" className="bg-[#0B1020]">Corporate</option>
              </select>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as FxCurrency)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white"
              >
                <option value="USD" className="bg-[#0B1020]">USD</option>
                <option value="GBP" className="bg-[#0B1020]">GBP</option>
                <option value="EUR" className="bg-[#0B1020]">EUR</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                maxLength={11}
                value={bvn}
                onChange={(e) => setBvn(e.target.value.replace(/\D/g, ''))}
                placeholder="11-digit BVN (optional)"
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
              <input
                type="text"
                value={tin}
                onChange={(e) => setTin(e.target.value)}
                placeholder="TIN (optional)"
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs font-mono text-white"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-2xl bg-[#17C964] text-[#05070D] text-sm font-bold cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Client'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
