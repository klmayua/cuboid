'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  MessageCircle,
  UserPlus,
  Phone,
  Receipt,
  WifiOff,
  Clock,
} from 'lucide-react';
import { useAuthStore, selectUser } from '@/features/auth';
import { usePwa } from '@/components/pwa/PwaProvider';
import { enqueueOfflineDraft } from '@/lib/offline-queue';

const DEFAULT_CLIENTS = [
  {
    id: 'cli-1',
    clientName: 'Adebayo Ogunleye',
    clientPhone: '+2348035550911',
    whatsappNumber: '+2348035550911',
    customerType: 'INDIVIDUAL',
    notes: 'Prefers crisp $100 bills; UK university tuition every quarter.',
    lastDeal: '$5,000 USD @ ₦1,518',
    followUp: 'Due in 5 days',
  },
  {
    id: 'cli-2',
    clientName: 'Dr. Chioma Okafor',
    clientPhone: '+2348025550442',
    whatsappNumber: '+2348025550442',
    customerType: 'INDIVIDUAL',
    notes: 'Pays via Zenith Bank corporate; needs CBN QR receipt.',
    lastDeal: '£3,200 GBP @ ₦1,939',
    followUp: 'Completed today',
  },
  {
    id: 'cli-3',
    clientName: 'Mansa Imports Ltd',
    clientPhone: '+2348095550331',
    whatsappNumber: '+2348095550331',
    customerType: 'SME',
    notes: 'Weekly $15k-$25k supplier wire; split Naira tranches.',
    lastDeal: '$15,000 USD @ ₦1,522',
    followUp: 'Follow up Friday',
  },
];

export default function ClientsCrmPage() {
  const user = useAuthStore(selectUser);
  const { isOnline, refreshQueueCount } = usePwa();
  const orgId = user?.orgId ?? '11111111-1111-4111-8111-111111111101';

  const [clients, setClients] = useState<any[]>(DEFAULT_CLIENTS);
  const [filter, setFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientName: '',
    clientPhone: '',
    customerType: 'INDIVIDUAL',
    notes: '',
  });

  useEffect(() => {
    fetch(`/api/broker?organizationId=${orgId}&action=clients`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setClients(json.data);
        }
      })
      .catch(() => undefined);
  }, [orgId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      action: 'createClient',
      organizationId: orgId,
      clientName: form.clientName,
      clientPhone: form.clientPhone,
      whatsappNumber: form.clientPhone,
      customerType: form.customerType,
      notes: form.notes,
      actorId: user?.id || '22222222-2222-4222-8222-222222222201',
    };

    const localRecord = { id: `cli-${Date.now()}`, ...payload, lastDeal: 'New client', followUp: 'Today' };
    setClients((prev) => [localRecord, ...prev]);
    setForm({ clientName: '', clientPhone: '', customerType: 'INDIVIDUAL', notes: '' });
    setShowForm(false);

    if (!isOnline) {
      await enqueueOfflineDraft({ type: 'CLIENT_NOTE', endpoint: '/api/broker', payload });
      await refreshQueueCount();
      setStatusMsg('Saved offline — client record queued for sync.');
      return;
    }

    fetch('/api/broker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(async () => {
      await enqueueOfflineDraft({ type: 'CLIENT_NOTE', endpoint: '/api/broker', payload });
      await refreshQueueCount();
    });
  }

  const filtered = clients.filter((c) =>
    JSON.stringify(c).toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-medium text-[#F5F8FF]">
            Client Book (CRM)
          </h1>
          <p className="text-xs md:text-sm text-[#AAB7D1]">
            Offline-ready customer history, note preferences &amp; 1-tap WhatsApp follow-ups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Client'}
        </button>
      </div>

      {!isOnline && (
        <div className="p-3 rounded-2xl bg-[#F5A524]/10 border border-[#F5A524]/30 text-xs text-[#F5A524] flex items-center gap-2">
          <WifiOff className="w-4 h-4" /> Offline mode active — new clients save to local IndexedDB queue.
        </div>
      )}

      {statusMsg && (
        <p className="text-xs text-[#17C964] bg-[#17C964]/10 border border-[#17C964]/25 px-3 py-2 rounded-xl">
          {statusMsg}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-[24px] bg-[#0B1020] border border-white/[0.10] grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          <input
            required
            placeholder="Customer full name"
            value={form.clientName}
            onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
            className="min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm text-[#F5F8FF]"
          />
          <input
            required
            placeholder="Phone / WhatsApp (+234...)"
            value={form.clientPhone}
            onChange={(e) => setForm((f) => ({ ...f, clientPhone: e.target.value }))}
            className="min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm font-mono text-[#F5F8FF]"
          />
          <input
            placeholder="Private notes (e.g., prefers mint $100 bills, school fees)"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="md:col-span-2 min-h-[44px] px-3.5 rounded-[14px] bg-white/[0.06] border border-white/[0.12] text-sm text-[#F5F8FF]"
          />
          <button
            type="submit"
            className="md:col-span-2 min-h-[44px] rounded-2xl bg-[#5E8DFF] text-[#05070D] text-xs font-semibold cursor-pointer"
          >
            Save to Client Book
          </button>
        </form>
      )}

      <div className="relative">
        <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[#AAB7D1]" />
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search by client name, phone, or notes..."
          className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-[#0B1020] border border-white/[0.10] text-sm text-[#F5F8FF] placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((c) => {
          const phoneDigits = String(c.whatsappNumber || c.clientPhone || '').replace(/\D/g, '');
          return (
            <div
              key={c.id}
              className="p-4 rounded-[24px] bg-[#0B1020] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#5E8DFF]" />
                  <h3 className="text-sm font-semibold text-[#F5F8FF]">{c.clientName}</h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                    {c.customerType}
                  </span>
                </div>
                {c.notes && <p className="text-xs text-[#AAB7D1]">{c.notes}</p>}
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#7183A6]">
                  <span>{c.clientPhone || c.whatsappNumber}</span>
                  {c.lastDeal && <span className="text-[#17C964]">{c.lastDeal}</span>}
                  {c.followUp && (
                    <span className="inline-flex items-center gap-1 text-[#F5A524]">
                      <Clock className="w-3 h-3" /> {c.followUp}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {phoneDigits && (
                  <>
                    <a
                      href={`tel:${c.clientPhone}`}
                      aria-label={`Call ${c.clientName}`}
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/[0.06] border border-white/[0.10] flex items-center justify-center text-[#AAB7D1] hover:text-white"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                    <a
                      href={`https://wa.me/${phoneDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`WhatsApp ${c.clientName}`}
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-[#17C964]/15 border border-[#17C964]/35 flex items-center justify-center text-[#17C964]"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </>
                )}
                <Link
                  href="/quotes"
                  className="min-h-[44px] px-3.5 rounded-2xl bg-[#5E8DFF]/15 border border-[#5E8DFF]/35 text-xs font-semibold text-[#5E8DFF] inline-flex items-center gap-1.5"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Quote Again
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
