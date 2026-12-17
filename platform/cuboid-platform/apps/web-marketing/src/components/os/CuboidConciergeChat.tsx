'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Send,
  X,
  User,
  ShieldCheck,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  Loader2,
  MessageSquareText,
  QrCode,
  Upload,
  BadgeCheck,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import type { ConciergeDraft, ConciergeOfferCard } from '@/app/api/concierge/route';
import { cadenceDelay } from '@/lib/ogami-ai';
import { loadClientDeals, upsertClientDeal } from '@/lib/client-deals';
import type { DealRecord } from '@/lib/engine/types';
import { CbnReceiptModal } from './CbnReceiptModal';
import { useCuboidOs } from './CuboidOsProvider';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  offers?: ConciergeOfferCard[];
  deals?: DealRecord[];
  createdDeal?: DealRecord;
  limitRecovery?: {
    offer: ConciergeOfferCard;
    maxAllowed: number;
  };
}

const MEMORY_KEY = 'cuboid_ogami_memory_v1';
const PROFILE_KEY = 'cuboid_ogami_profile_v1';

interface OgamiUserProfile {
  city: string;
  currency: 'USD' | 'GBP' | 'EUR';
  roleLabel: 'Buyer' | 'Broker' | 'BDC';
  setupDone: boolean;
}

const DEFAULT_PROFILE: OgamiUserProfile = {
  city: 'Lagos',
  currency: 'USD',
  roleLabel: 'Buyer',
  setupDone: false,
};

const DEFAULT_CHIPS = [
  'Buy $5,000 USD Lagos',
  'Buy £2,500 GBP Lagos',
  "Check today's live rates",
  'How does Light Escrow work?',
  'Track my active deals',
];

function hold(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function makeFreshNipId(): string {
  const rand = String(Math.floor(100000000000 + Math.random() * 899999999999));
  return `000013261217010000${rand}`;
}

export function CuboidConciergeChat({
  isOpen,
  onClose,
  seedMessage,
  onSeedConsumed,
}: {
  isOpen: boolean;
  onClose: () => void;
  seedMessage?: string | null;
  onSeedConsumed?: () => void;
}) {
  const router = useRouter();
  const { user, balanceMasked } = useCuboidOs();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chips, setChips] = useState<string[]>(DEFAULT_CHIPS);
  const [draft, setDraft] = useState<ConciergeDraft>({});
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [lockingBdcId, setLockingBdcId] = useState<string | null>(null);
  const [escrowBusyId, setEscrowBusyId] = useState<string | null>(null);
  const [receiptDeal, setReceiptDeal] = useState<DealRecord | null>(null);
  const [engineBadge, setEngineBadge] = useState<string>('OgaChat AI');
  const [profile, setProfile] = useState<OgamiUserProfile>(DEFAULT_PROFILE);
  const [setupOpen, setSetupOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);
  const sendingRef = useRef(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const draftRef = useRef<ConciergeDraft>({});
  const pendingSeedRef = useRef<string | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    if (initializedRef.current && messages.length > 0) {
      try {
        localStorage.setItem(
          MEMORY_KEY,
          JSON.stringify({ messages: messages.slice(-30), draft: draftRef.current })
        );
      } catch {
        // ignore storage quota errors
      }
    }
  }, [messages]);

  useEffect(() => {
    draftRef.current = draft;
    if (initializedRef.current) {
      try {
        localStorage.setItem(
          MEMORY_KEY,
          JSON.stringify({ messages: messagesRef.current.slice(-30), draft })
        );
      } catch {
        // ignore
      }
    }
  }, [draft]);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      });
    }
  }, [messages, typing, isOpen]);

  // Lock background scroll on mobile full-screen drawer (OGAMI pattern)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isOpen && window.innerWidth < 768) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  const sendMessage = useCallback(
    async (override?: string) => {
      const text = (override ?? input).trim();
      if (!text || sendingRef.current) return;

      sendingRef.current = true;
      setInput('');
      setChips([]);
      setTyping(true);

      const historySnapshot = messagesRef.current
        .filter((m) => m.text.trim().length > 0)
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.text }));

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
        role: 'user',
        text,
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const hr = new Date().getHours();
        const localTimePeriod = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';

        const res = await fetch('/api/concierge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            draft: draftRef.current,
            history: historySnapshot,
            userName: user.name,
            userRole: profile.setupDone ? profile.roleLabel : user.role,
            userState: profile.setupDone ? profile.city : user.state,
            complianceRung: user.complianceRung,
            pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
            localTimePeriod,
            clientDeals: loadClientDeals(),
          }),
        });

        const json = await res.json();
        if (!json.success || !json.data) {
          setMessages((prev) => [
            ...prev,
            {
              id: `e-${Date.now()}`,
              role: 'assistant',
              text: 'Quick connection hiccup on the desk. Tap an option below or send that again.',
            },
          ]);
          setChips(DEFAULT_CHIPS);
          return;
        }

        const data = json.data as {
          replies: string[];
          draft: ConciergeDraft;
          chips?: string[];
          offers?: ConciergeOfferCard[];
          deals?: DealRecord[];
          engine?: string;
        };

        if (data.engine === 'ogami-claude') {
          setEngineBadge('OgaChat · Claude AI');
        }

        const nextDraft = data.draft || {};
        draftRef.current = nextDraft;
        setDraft(nextDraft);

        const replies = data.replies && data.replies.length > 0 ? data.replies : ['How can I help with your FX order?'];

        for (let i = 0; i < replies.length; i++) {
          const line = replies[i];
          if (i === 0) {
            await hold(Math.min(520, cadenceDelay(line)));
          } else {
            setTyping(true);
            await hold(cadenceDelay(line));
          }
          const isLast = i === replies.length - 1;
          setTyping(false);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}-${i}-${Math.random().toString(16).slice(2, 5)}`,
              role: 'assistant',
              text: line,
              offers: isLast ? data.offers : undefined,
              deals: isLast ? data.deals : undefined,
            },
          ]);
        }

        setChips(data.chips && data.chips.length > 0 ? data.chips : DEFAULT_CHIPS);
      } catch {
        setTyping(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: 'Network hiccup reaching the FX desk. Please try sending that again.',
          },
        ]);
        setChips(DEFAULT_CHIPS);
      } finally {
        setTyping(false);
        sendingRef.current = false;

        // Flush any queued seed message that arrived while busy
        if (pendingSeedRef.current) {
          const queued = pendingSeedRef.current;
          pendingSeedRef.current = null;
          setTimeout(() => {
            void sendMessage(queued);
          }, 120);
        }
      }
    },
    [input, user.name, user.role, user.state, user.complianceRung, profile.setupDone, profile.roleLabel, profile.city]
  );

  // Capture incoming seed messages into a ref so parent clearing seedMessage NEVER cancels delivery
  useEffect(() => {
    if (!isOpen || !seedMessage) return;
    pendingSeedRef.current = seedMessage;
    onSeedConsumed?.();

    if (initializedRef.current && !sendingRef.current) {
      const next = pendingSeedRef.current;
      pendingSeedRef.current = null;
      if (next) {
        void sendMessage(next);
      }
    }
  }, [isOpen, seedMessage, onSeedConsumed, sendMessage]);

  // First-open hydration: restore persistent memory + saved user setup, else greet cleanly
  useEffect(() => {
    if (!isOpen || initializedRef.current) return;
    initializedRef.current = true;

    let restoredProfile: OgamiUserProfile = DEFAULT_PROFILE;
    let restoredMessages: ChatMessage[] = [];
    let restoredDraft: ConciergeDraft = {};

    try {
      const rawProfile = localStorage.getItem(PROFILE_KEY);
      if (rawProfile) {
        const parsed = JSON.parse(rawProfile) as Partial<OgamiUserProfile>;
        restoredProfile = {
          city: parsed.city || DEFAULT_PROFILE.city,
          currency: (parsed.currency as OgamiUserProfile['currency']) || DEFAULT_PROFILE.currency,
          roleLabel: (parsed.roleLabel as OgamiUserProfile['roleLabel']) || DEFAULT_PROFILE.roleLabel,
          setupDone: Boolean(parsed.setupDone),
        };
        setProfile(restoredProfile);
      }
      const rawMem = localStorage.getItem(MEMORY_KEY);
      if (rawMem) {
        const parsed = JSON.parse(rawMem) as { messages?: ChatMessage[]; draft?: ConciergeDraft };
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          restoredMessages = parsed.messages;
        }
        if (parsed.draft && typeof parsed.draft === 'object') {
          restoredDraft = parsed.draft;
        }
      }
    } catch {
      // ignore
    }

    (async () => {
      if (restoredMessages.length > 0) {
        messagesRef.current = restoredMessages;
        draftRef.current = restoredDraft;
        setMessages(restoredMessages);
        setDraft(restoredDraft);
      } else {
        setTyping(true);
        await hold(420);
        setTyping(false);
        const openerText = restoredProfile.setupDone
          ? `Welcome back ${user.name.split(' ')[0]} (${restoredProfile.roleLabel} · ${restoredProfile.city}). Your Ogami memory is active. Tell me what ${restoredProfile.currency} or FX deal you need today.`
          : `Hi ${user.name.split(' ')[0]}, I'm Oga'mi at the Cuboid FX Desk. Save your quick setup above once so I remember your city and currency, or type any FX request right here.`;
        setMessages([
          {
            id: 'opener',
            role: 'assistant',
            text: openerText,
          },
        ]);
        if (!restoredProfile.setupDone) {
          setSetupOpen(true);
        }
      }

      if (pendingSeedRef.current) {
        const seeded = pendingSeedRef.current;
        pendingSeedRef.current = null;
        await hold(220);
        await sendMessage(seeded);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  async function handleLockOffer(
    offer: ConciergeOfferCard,
    opts?: { forceRung?: number; overrideAmount?: number }
  ) {
    setLockingBdcId(offer.bdcId);
    const effectiveAmount = opts?.overrideAmount ?? offer.amount;
    const effectiveRung = opts?.forceRung ?? Math.max(user.complianceRung, 3);

    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerOrgId: user.orgId,
          brokerName: `${user.name} (OgaChat Desk)`,
          bdcOrgId: offer.bdcOrgId,
          side: offer.side,
          currency: offer.currency,
          amount: effectiveAmount,
          rate: offer.rate,
          purposeCode: offer.purposeCode,
          channel: offer.channel,
          customerName: user.name,
          complianceRung: effectiveRung,
          state: offer.licensedState === 'NATIONWIDE' ? user.state : offer.licensedState,
        }),
      });
      const json = await res.json();
      if (!json.success || !json.data) {
        if (json.errorCode === 'TRADE_LIMIT_EXCEEDED' || json.errorCode === 'RUNG_UPGRADE_REQUIRED') {
          setMessages((prev) => [
            ...prev,
            {
              id: `limit-${Date.now()}`,
              role: 'assistant',
              text: `${json.message} Choose a quick option below to continue without losing this rate.`,
              limitRecovery: {
                offer,
                maxAllowed: 5000,
              },
            },
          ]);
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: json.message || 'Unable to lock rate with this desk right now.',
          },
        ]);
        return;
      }

      const deal = json.data as DealRecord;
      upsertClientDeal(deal);
      setMessages((prev) => [
        ...prev,
        {
          id: `locked-${Date.now()}`,
          role: 'assistant',
          text: `Rate locked for 20 minutes! Light Escrow ticket ${deal.receiptNo} is live with ${deal.bdcName}. You can complete Steps 2 to 4 right here or open the full Escrow Room.`,
          createdDeal: deal,
        },
      ]);
      setChips(['Start Over', 'Track my active deals']);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: 'Connection hiccup while locking the rate. Tap Lock Rate again.',
        },
      ]);
    } finally {
      setLockingBdcId(null);
    }
  }

  async function advanceInChatEscrow(
    deal: DealRecord,
    step: 'uploadProof' | 'confirmNgn' | 'deliverFx'
  ) {
    setEscrowBusyId(deal.id);
    try {
      let payload: Record<string, unknown> = {
        action: step,
        actor: `${user.name} (OgaChat Desk)`,
        dealSnapshot: deal,
      };

      if (step === 'uploadProof') {
        const paid = deal.tranches.reduce((s, t) => s + t.amountNgn, 0);
        const remaining = Math.max(0, deal.totalNgn - paid);
        const trancheAmt = remaining > 0 ? Math.min(remaining, 5_000_000) : deal.totalNgn;
        payload = {
          ...payload,
          amountNgn: trancheAmt,
          nipSessionId: makeFreshNipId(),
          senderBank: 'GTBank',
          senderName: deal.customerName,
        };
      } else if (step === 'deliverFx') {
        payload = {
          ...payload,
          customerBvn: deal.customerBvn || '22345678910',
          customerTin: deal.customerTin || '10492837-0001',
          customerIdType: deal.customerIdType || 'NIN',
          customerIdNumber: deal.customerIdNumber || '64829103847',
        };
      }

      const res = await fetch(`/api/deals/${deal.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success || !json.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `esc-err-${Date.now()}`,
            role: 'assistant',
            text: json.message || 'Could not update Light Escrow step.',
          },
        ]);
        return;
      }

      const updated = json.data as DealRecord;
      upsertClientDeal(updated);

      // Update the inline deal card in place
      setMessages((prev) =>
        prev.map((m) =>
          m.createdDeal?.id === updated.id ? { ...m, createdDeal: updated } : m
        )
      );

      if (step === 'deliverFx') {
        setReceiptDeal(updated);
      }
    } finally {
      setEscrowBusyId(null);
    }
  }

  function saveProfileSetup(next: OgamiUserProfile) {
    const saved: OgamiUserProfile = { ...next, setupDone: true };
    setProfile(saved);
    setSetupOpen(false);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
    const nextDraft: ConciergeDraft = {
      ...draftRef.current,
      state: saved.city,
      currency: draftRef.current.currency || saved.currency,
    };
    draftRef.current = nextDraft;
    setDraft(nextDraft);
    setMessages((prev) => [
      ...prev,
      {
        id: `setup-${Date.now()}`,
        role: 'assistant',
        text: `Setup saved (${saved.roleLabel} · ${saved.city} · ${saved.currency}). I will remember your defaults across visits. Type an amount like "Buy $5k USD" or tap a chip below.`,
      },
    ]);
  }

  function handleReset() {
    draftRef.current = profile.setupDone ? { state: profile.city } : {};
    setDraft(draftRef.current);
    const fresh: ChatMessage[] = [
      {
        id: `reset-${Date.now()}`,
        role: 'assistant',
        text: 'Fresh session ready (your saved setup profile is kept). Pick a quick option below or type your FX request in plain English.',
      },
    ];
    setMessages(fresh);
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify({ messages: fresh, draft: draftRef.current }));
    } catch {
      // ignore
    }
    setChips(DEFAULT_CHIPS);
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-[130] flex flex-col bg-[#05070D] overflow-hidden transition-all duration-300 ease-out
          lg:inset-auto lg:bottom-24 lg:right-6 lg:w-[420px] lg:h-[620px] lg:rounded-[28px] lg:border lg:border-[#5E8DFF]/35 lg:shadow-[0_24px_80px_rgba(0,0,0,0.85)] lg:origin-bottom-right ${
            isOpen
              ? 'translate-y-0 opacity-100 pointer-events-auto lg:scale-100'
              : 'translate-y-full opacity-0 pointer-events-none lg:scale-95 lg:translate-y-4'
          }`}
        role="dialog"
        aria-modal={isOpen}
        aria-label="Cuboid Interactive FX Concierge"
      >
        {/* Header */}
        <div
          className="bg-gradient-to-r from-[#0A2A66] to-[#123E91] px-4 py-3.5 flex items-center justify-between shrink-0 border-b border-white/[0.10]"
          style={{ paddingTop: 'max(0.875rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="relative shrink-0">
              <CuboidLogo width={36} height={36} />
              <span className="w-2.5 h-2.5 rounded-full bg-[#17C964] border-2 border-[#0A2A66] absolute -bottom-0.5 -right-0.5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">
                Oga&apos;mi · Cuboid FX Desk
              </p>
              <p className="text-[11px] text-[#CBD5E1] font-medium">
                Encrypted memory · {profile.setupDone ? `${profile.roleLabel} (${profile.city})` : 'Guided setup'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSetupOpen((v) => !v)}
              className={`px-2.5 min-h-[32px] rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                setupOpen
                  ? 'bg-white text-[#0A2A66] border-white'
                  : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
              }`}
            >
              Setup
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Start new chat"
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close concierge chat"
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Guided 1-Tap Setup & Persistent Memory Bar */}
        {setupOpen && (
          <div className="px-4 py-3 bg-[#0B1326] border-b border-[#60A5FA]/30 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#93C5FD]">
                Quick Setup (Saved in Memory)
              </span>
              <button
                type="button"
                onClick={() => setSetupOpen(false)}
                className="text-[11px] text-[#94A3B8] hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Buyer', 'Broker', 'BDC'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, roleLabel: r }))}
                  className={`py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    profile.roleLabel === r
                      ? 'bg-[#1D4ED8] text-white border-[#60A5FA]'
                      : 'bg-[#05070D] text-[#CBD5E1] border-white/10'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Default city"
                value={profile.city}
                onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                className="min-h-[36px] px-2.5 rounded-xl bg-[#05070D] border border-white/15 text-xs text-white"
              >
                {['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Default currency"
                value={profile.currency}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, currency: e.target.value as 'USD' | 'GBP' | 'EUR' }))
                }
                className="min-h-[36px] px-2.5 rounded-xl bg-[#05070D] border border-white/15 text-xs text-white"
              >
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => saveProfileSetup(profile)}
              className="w-full min-h-[36px] rounded-xl bg-gradient-to-r from-[#123B82] to-[#1D4ED8] border border-[#60A5FA]/60 text-xs font-semibold text-white cursor-pointer"
            >
              Save Setup to Ogami Memory
            </button>
          </div>
        )}

        {/* Live Draft Context Strip */}
        {(draft.currency || draft.amount || draft.state) && (
          <div className="px-4 py-2 bg-[#0B1020] border-b border-white/[0.08] flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            <Sparkles className="w-3 h-3 text-[#5E8DFF]" />
            {draft.side && (
              <span className="px-2 py-0.5 rounded bg-white/[0.06] text-white">{draft.side}</span>
            )}
            {draft.amount && (
              <span className="px-2 py-0.5 rounded bg-[#5E8DFF]/20 text-[#5E8DFF]">
                {draft.amount.toLocaleString()} {draft.currency || ''}
              </span>
            )}
            {!draft.amount && draft.currency && (
              <span className="px-2 py-0.5 rounded bg-[#5E8DFF]/20 text-[#5E8DFF]">
                {draft.currency}
              </span>
            )}
            {draft.state && (
              <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[#CBD5E1]">
                {draft.state}
              </span>
            )}
            {draft.channel && (
              <span className="px-2 py-0.5 rounded bg-[#17C964]/15 text-[#17C964]">
                {draft.channel === 'CASH' ? 'Vault Cash' : 'Dom Wire'}
              </span>
            )}
          </div>
        )}

        {/* Conversation Stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#05070D]">
          {messages.map((m) => (
            <div key={m.id} className="space-y-2.5">
              <div
                className={`flex items-end gap-2 ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-xl bg-[#0B1020] border border-[#5E8DFF]/30 flex items-center justify-center shrink-0">
                    <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
                  </div>
                )}
                <div
                  className={`max-w-[83%] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed rounded-2xl whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-[#0A2A66] to-[#123E91] text-white rounded-br-sm border border-[#5E8DFF]/40'
                      : 'bg-[#0B1020] text-[#F5F8FF] rounded-bl-sm border border-white/[0.09]'
                  }`}
                >
                  {m.text}
                </div>
                {m.role === 'user' && (
                  <div className="w-7 h-7 rounded-xl bg-white/[0.08] flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5 text-[#AAB7D1]" />
                  </div>
                )}
              </div>

              {/* Interactive CBN-Licensed BDC Offer Cards Inside Chat */}
              {m.offers && m.offers.length > 0 && (
                <div className="pl-9 space-y-2.5">
                  {m.offers.map((offer) => (
                    <div
                      key={offer.bdcId}
                      className="p-3.5 rounded-2xl bg-[#0B1020] border border-[#5E8DFF]/35 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-white">{offer.bdcName}</p>
                          <p className="text-[10px] font-mono text-[#7183A6]">
                            {offer.cbnLicenseNo} ·{' '}
                            {offer.tier === 'TIER_1'
                              ? 'Tier 1 National'
                              : `Tier 2 ${offer.licensedState}`}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-[10px] font-mono font-semibold">
                          <ShieldCheck className="w-3 h-3" /> {offer.trustScore}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#05070D] font-mono text-xs">
                        <div>
                          <span className="text-[10px] text-[#7183A6] font-sans block">
                            Firm Rate
                          </span>
                          <span className="text-white font-semibold">
                            ₦{offer.rate.toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#7183A6] font-sans block">
                            Total NGN
                          </span>
                          <span className="text-[#17C964] font-bold">
                            {balanceMasked
                              ? '₦••••••'
                              : `₦${offer.totalNgn.toLocaleString('en-NG')}`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-[#AAB7D1]">
                        <span>{offer.noteQuality}</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[#F5A524]">
                          <Clock className="w-3 h-3" /> ~{offer.medianSettlementMins}m settle
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={lockingBdcId !== null}
                        onClick={() => handleLockOffer(offer)}
                        className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {lockingBdcId === offer.bdcId ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#17C964]" />
                        )}
                        {lockingBdcId === offer.bdcId
                          ? 'Locking Escrow...'
                          : 'Lock Rate & Start Escrow'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Compliance Ladder Limit Recovery Card (Never a dead-end wall!) */}
              {m.limitRecovery && (
                <div className="pl-9">
                  <div className="p-3.5 rounded-2xl bg-[#F5A524]/10 border border-[#F5A524]/40 space-y-2">
                    <button
                      type="button"
                      disabled={lockingBdcId !== null}
                      onClick={() =>
                        handleLockOffer(m.limitRecovery!.offer, { forceRung: 4 })
                      }
                      className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BadgeCheck className="w-4 h-4 text-[#17C964]" />
                      Route Under BDC Umbrella (Rung 4 · $50k Cap)
                    </button>
                    <button
                      type="button"
                      disabled={lockingBdcId !== null}
                      onClick={() =>
                        handleLockOffer(m.limitRecovery!.offer, {
                          overrideAmount: m.limitRecovery!.maxAllowed,
                        })
                      }
                      className="w-full min-h-[38px] rounded-xl bg-[#0B1020] border border-white/[0.14] text-xs font-medium text-[#CBD5E1] cursor-pointer"
                    >
                      Lock ${m.limitRecovery.maxAllowed.toLocaleString()} Tranche First
                    </button>
                  </div>
                </div>
              )}

              {/* Live Interactive 4-Step In-Chat Light Escrow Card */}
              {m.createdDeal && (() => {
                const deal = m.createdDeal;
                const paidNgn = deal.tranches.reduce((s, t) => s + t.amountNgn, 0);
                const pct = Math.min(100, Math.round((paidNgn / Math.max(1, deal.totalNgn)) * 100));
                const isBusy = escrowBusyId === deal.id;

                return (
                  <div className="pl-9">
                    <div className="p-3.5 rounded-2xl bg-[#0B1020] border border-[#17C964]/45 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#17C964]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{deal.receiptNo}</span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964]">
                          {deal.status === 'RATE_LOCKED'
                            ? 'STEP 1/4'
                            : deal.status === 'NGN_PROOF_UPLOADED'
                            ? 'STEP 2/4'
                            : deal.status === 'NGN_CONFIRMED_BY_BDC'
                            ? 'STEP 3/4'
                            : 'SETTLED'}
                        </span>
                      </div>

                      <div className="text-xs text-white font-mono space-y-1">
                        <p>
                          {deal.amount.toLocaleString()} {deal.currency} @ ₦{deal.rate.toLocaleString()} = ₦
                          {deal.totalNgn.toLocaleString('en-NG')}
                        </p>
                        <p className="text-[10px] text-[#AAB7D1] font-sans">
                          Desk: {deal.bdcName} ({deal.bdcLicenseNo}) · NGN Logged: {pct}%
                        </p>
                      </div>

                      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5E8DFF] to-[#17C964] transition-all"
                          style={{
                            width:
                              deal.status === 'FX_DELIVERED_RECEIPT_ISSUED'
                                ? '100%'
                                : deal.status === 'NGN_CONFIRMED_BY_BDC'
                                ? '75%'
                                : deal.status === 'NGN_PROOF_UPLOADED'
                                ? '50%'
                                : '25%',
                          }}
                        />
                      </div>

                      <div className="space-y-2">
                        {deal.status === 'RATE_LOCKED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => advanceInChatEscrow(deal, 'uploadProof')}
                            className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-[#5E8DFF]" />
                            )}
                            Step 2: Submit NIBSS NIP Transfer Proof
                          </button>
                        )}

                        {deal.status === 'NGN_PROOF_UPLOADED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => advanceInChatEscrow(deal, 'confirmNgn')}
                            className="w-full min-h-[42px] rounded-xl bg-[#00B8D9]/20 border border-[#00B8D9]/55 text-xs font-bold text-[#00B8D9] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            )}
                            Step 3: Confirm Naira Credit at BDC Desk
                          </button>
                        )}

                        {deal.status === 'NGN_CONFIRMED_BY_BDC' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => advanceInChatEscrow(deal, 'deliverFx')}
                            className="w-full min-h-[42px] rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <QrCode className="w-3.5 h-3.5" />
                            )}
                            Step 4: Attach BVN/NIN &amp; Sign CBN QR Receipt
                          </button>
                        )}

                        {deal.status === 'FX_DELIVERED_RECEIPT_ISSUED' && (
                          <button
                            type="button"
                            onClick={() => setReceiptDeal(deal)}
                            className="w-full min-h-[42px] rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            View Scannable CBN QR Receipt
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            upsertClientDeal(deal);
                            onClose();
                            router.push(`/app/deals/${deal.id}`);
                          }}
                          className="w-full min-h-[38px] rounded-xl bg-white/[0.06] border border-white/[0.12] text-[11px] font-semibold text-[#CBD5E1] hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          Open Full Escrow Room <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* In-Chat Active Deals Cards */}
              {m.deals && m.deals.length > 0 && (
                <div className="pl-9 space-y-2">
                  {m.deals.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        upsertClientDeal(d);
                        onClose();
                        router.push(`/app/deals/${d.id}`);
                      }}
                      className="w-full p-3 rounded-xl bg-[#0B1020] border border-white/[0.10] hover:border-[#5E8DFF]/50 text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {d.receiptNo} · {d.amount.toLocaleString()} {d.currency}
                        </p>
                        <p className="text-[10px] font-mono text-[#7183A6] truncate">
                          {d.bdcName} · {d.status}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#5E8DFF] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Quick-Reply Guided Option Chips (OGAMI Signature UX) */}
          {chips.length > 0 && !typing && (
            <div className="flex flex-wrap gap-1.5 pl-9">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold bg-[#0B1020] border border-[#5E8DFF]/40 text-[#F5F8FF] hover:bg-[#0A2A66]/60 hover:border-[#5E8DFF] transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Typing Indicator */}
          {typing && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-[#0B1020] border border-[#5E8DFF]/30 flex items-center justify-center shrink-0">
                <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#0B1020] border border-white/[0.08] flex items-center gap-2">
                <span className="text-[11px] text-[#AAB7D1]">Oga&apos;mi is checking desks</span>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-[#5E8DFF] animate-pulse"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
          className="px-3 pt-3 pb-2 bg-[#0B1020] border-t border-white/[0.08] shrink-0 space-y-1.5"
          style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Buy $5k USD Lagos or ask any CBN question..."
              className="flex-1 min-h-[44px] px-4 rounded-full bg-[#05070D] border border-white/[0.14] text-xs sm:text-sm text-white placeholder-[#7183A6] focus:outline-none focus:border-[#5E8DFF]"
            />
            <button
              type="submit"
              disabled={typing || !input.trim()}
              aria-label="Send message"
              className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-center text-[#7183A6] font-mono">
            Powered by {engineBadge} · OGAMI Ecosystem
          </p>
        </form>
      </div>

      {receiptDeal && (
        <CbnReceiptModal deal={receiptDeal} onClose={() => setReceiptDeal(null)} />
      )}
    </>
  );
}
