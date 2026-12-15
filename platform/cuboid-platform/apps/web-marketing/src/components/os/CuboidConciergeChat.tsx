'use client';

import { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import type { ConciergeDraft, ConciergeOfferCard } from '@/app/api/concierge/route';
import type { DealRecord } from '@/lib/engine/types';
import { useCuboidOs } from './CuboidOsProvider';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  offers?: ConciergeOfferCard[];
  deals?: DealRecord[];
  createdDeal?: DealRecord;
}

const DEFAULT_CHIPS = [
  'Buy USD',
  'Buy GBP',
  'Buy EUR',
  'Check today’s live rates',
  'Track my active deals',
];

function cadenceMs(text: string): number {
  return Math.min(850, Math.max(320, text.length * 8));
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

  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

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

  useEffect(() => {
    if (!isOpen) return;
    if (!initialized.current) {
      initialized.current = true;
      setTyping(true);
      const t = setTimeout(() => {
        setTyping(false);
        setMessages([
          {
            id: 'opener',
            role: 'assistant',
            text: `Hi ${user.name.split(' ')[0]}. I'm your Cuboid Desk Concierge. Tell me what FX you need, or tap an option below, and I'll compare CBN-licensed BDC rates and lock Light Escrow right here.`,
          },
        ]);
      }, 420);
      return () => clearTimeout(t);
    }
  }, [isOpen, user.name]);

  useEffect(() => {
    if (isOpen && seedMessage && initialized.current) {
      const msg = seedMessage;
      onSeedConsumed?.();
      const t = setTimeout(() => {
        void sendMessage(msg);
      }, 520);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, seedMessage]);

  async function sendMessage(override?: string) {
    const text = (override ?? input).trim();
    if (!text || typing) return;
    setInput('');
    setChips([]);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    try {
      const res = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, draft, userState: user.state }),
      });
      const json = await res.json();
      if (!json.success || !json.data) {
        setMessages((prev) => [
          ...prev,
          { id: `e-${Date.now()}`, role: 'assistant', text: 'Quick connection hiccup. Tap an option or send that again.' },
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
      };

      setDraft(data.draft || {});
      const replies = data.replies || [];

      for (let i = 0; i < replies.length; i++) {
        const line = replies[i];
        await new Promise((r) => setTimeout(r, i === 0 ? cadenceMs(line) : 420));
        const isLast = i === replies.length - 1;
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}-${i}`,
            role: 'assistant',
            text: line,
            offers: isLast ? data.offers : undefined,
            deals: isLast ? data.deals : undefined,
          },
        ]);
      }

      setChips(data.chips && data.chips.length > 0 ? data.chips : DEFAULT_CHIPS);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', text: 'Network hiccup. Please try again.' },
      ]);
      setChips(DEFAULT_CHIPS);
    } finally {
      setTyping(false);
    }
  }

  async function handleLockOffer(offer: ConciergeOfferCard) {
    setLockingBdcId(offer.bdcId);
    try {
      const res = await fetch('/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brokerOrgId: user.orgId,
          brokerName: `${user.name} (Concierge)`,
          bdcOrgId: offer.bdcOrgId,
          side: offer.side,
          currency: offer.currency,
          amount: offer.amount,
          rate: offer.rate,
          purposeCode: offer.purposeCode,
          channel: offer.channel,
          customerName: user.name,
          complianceRung: Math.max(user.complianceRung, 3),
          state: offer.licensedState === 'NATIONWIDE' ? user.state : offer.licensedState,
        }),
      });
      const json = await res.json();
      if (!json.success || !json.data) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            text: json.message || 'Unable to lock rate with this desk.',
          },
        ]);
        return;
      }

      const deal = json.data as DealRecord;
      setMessages((prev) => [
        ...prev,
        {
          id: `locked-${Date.now()}`,
          role: 'assistant',
          text: `Rate locked for 20 minutes! Light Escrow ticket ${deal.receiptNo} is live with ${deal.bdcName}.`,
          createdDeal: deal,
        },
      ]);
      setChips(['Start Over', 'Track my active deals']);
    } finally {
      setLockingBdcId(null);
    }
  }

  function handleReset() {
    setDraft({});
    setMessages([
      {
        id: `reset-${Date.now()}`,
        role: 'assistant',
        text: 'Started a fresh session. Pick an option below or type your FX request in plain English.',
      },
    ]);
    setChips(DEFAULT_CHIPS);
  }

  return (
    <div
      className={`fixed inset-0 z-[130] flex flex-col bg-[#05070D] overflow-hidden transition-all duration-300 ease-out
        lg:inset-auto lg:bottom-24 lg:right-6 lg:w-[410px] lg:h-[600px] lg:rounded-[28px] lg:border lg:border-[#5E8DFF]/35 lg:shadow-[0_24px_80px_rgba(0,0,0,0.8)] lg:origin-bottom-right ${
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
          <div className="relative w-9 h-9 rounded-2xl bg-[#05070D]/60 border border-white/20 flex items-center justify-center shrink-0">
            <CuboidLogo width={24} height={24} />
            <span className="w-2.5 h-2.5 rounded-full bg-[#17C964] border-2 border-[#0A2A66] absolute -bottom-0.5 -right-0.5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Cuboid FX Concierge</p>
            <p className="text-[11px] text-[#CBD5E1] font-medium">
              Instant CBN-licensed quotes · Zero leaving platform
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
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

      {/* Live Draft Context Strip */}
      {(draft.currency || draft.amount || draft.state) && (
        <div className="px-4 py-2 bg-[#0B1020] border-b border-white/[0.08] flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
          <Sparkles className="w-3 h-3 text-[#5E8DFF]" />
          {draft.side && <span className="px-2 py-0.5 rounded bg-white/[0.06] text-white">{draft.side}</span>}
          {draft.amount && (
            <span className="px-2 py-0.5 rounded bg-[#5E8DFF]/20 text-[#5E8DFF]">
              {draft.amount.toLocaleString()} {draft.currency || ''}
            </span>
          )}
          {!draft.amount && draft.currency && (
            <span className="px-2 py-0.5 rounded bg-[#5E8DFF]/20 text-[#5E8DFF]">{draft.currency}</span>
          )}
          {draft.state && <span className="px-2 py-0.5 rounded bg-white/[0.06] text-[#CBD5E1]">{draft.state}</span>}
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
            <div className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && (
                <div className="w-7 h-7 rounded-xl bg-[#0B1020] border border-[#5E8DFF]/30 flex items-center justify-center shrink-0">
                  <MessageSquareText className="w-3.5 h-3.5 text-[#5E8DFF]" />
                </div>
              )}
              <div
                className={`max-w-[82%] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed rounded-2xl whitespace-pre-line ${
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
                          {offer.cbnLicenseNo} · {offer.tier === 'TIER_1' ? 'Tier 1 National' : `Tier 2 ${offer.licensedState}`}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#17C964]/15 text-[#17C964] text-[10px] font-mono font-semibold">
                        <ShieldCheck className="w-3 h-3" /> {offer.trustScore}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#05070D] font-mono text-xs">
                      <div>
                        <span className="text-[10px] text-[#7183A6] font-sans block">Firm Rate</span>
                        <span className="text-white font-semibold">₦{offer.rate.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#7183A6] font-sans block">Total NGN</span>
                        <span className="text-[#17C964] font-bold">
                          {balanceMasked ? '₦••••••' : `₦${offer.totalNgn.toLocaleString('en-NG')}`}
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
                      {lockingBdcId === offer.bdcId ? 'Locking Escrow...' : 'Lock Rate & Start Escrow'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* In-Chat Deal Created Confirmation Card */}
            {m.createdDeal && (
              <div className="pl-9">
                <div className="p-3.5 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#17C964]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Escrow Active · {m.createdDeal.receiptNo}</span>
                  </div>
                  <p className="text-xs text-white font-mono">
                    {m.createdDeal.amount.toLocaleString()} {m.createdDeal.currency} @ ₦{m.createdDeal.rate} = ₦
                    {m.createdDeal.totalNgn.toLocaleString('en-NG')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = m.createdDeal!.id;
                      onClose();
                      router.push(`/app/deals/${targetId}`);
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-[#17C964] text-[#05070D] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Upload NIP Proof &amp; Get QR Receipt <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* In-Chat Active Deals Cards */}
            {m.deals && m.deals.length > 0 && (
              <div className="pl-9 space-y-2">
                {m.deals.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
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
                onClick={() => sendMessage(chip)}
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
              <span className="text-[11px] text-[#AAB7D1]">Cuboid Desk is checking rates</span>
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
        className="px-3 py-3 bg-[#0B1020] border-t border-white/[0.08] flex items-center gap-2 shrink-0"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type e.g. Buy $3k USD school fees Lagos..."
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
      </form>
    </div>
  );
}
