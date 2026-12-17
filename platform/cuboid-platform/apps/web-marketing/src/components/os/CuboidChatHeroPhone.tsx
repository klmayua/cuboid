'use client';

import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, CheckCircle2, ArrowRight, Sparkles, QrCode } from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { useCuboidOs } from './CuboidOsProvider';

interface DemoMsg {
  role: 'customer' | 'desk';
  text: string;
  badge?: string;
}

const SCRIPT: DemoMsg[] = [
  { role: 'customer', text: 'Hi, I need $5,000 USD for UK tuition in Lagos today.' },
  {
    role: 'desk',
    text: 'On it. Checking verified CBN Tier 1 & Lagos Tier 2 desks right now...',
  },
  {
    role: 'desk',
    text: 'Best firm offer: Abbufx BDC Ltd (CBN/BDC/T2/LG/0042) · ₦1,524/USD · Total ₦7,620,000 · Mint $100 bills.',
    badge: 'RATE_OFFER',
  },
  { role: 'customer', text: 'Lock ₦1,524. Sending NIP transfer now.' },
  {
    role: 'desk',
    text: 'Rate locked for 20m. NIBSS NIP Session ID verified (zero replay risk). BVN/NIN attached for CBN FXBT.',
    badge: 'NIP_VERIFIED',
  },
  {
    role: 'desk',
    text: 'Settlement complete! Your scannable CBN QR Digital Receipt RCP-CBN-2026-9001 is signed and ready.',
    badge: 'QR_SIGNED',
  },
];

export function CuboidChatHeroPhone() {
  const { openConcierge } = useCuboidOs();
  const [visibleCount, setVisibleCount] = useState(1);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    function advance(current: number) {
      if (!active) return;
      if (current >= SCRIPT.length) {
        timer = setTimeout(() => {
          if (!active) return;
          setVisibleCount(1);
          advance(1);
        }, 3800);
        return;
      }

      const nextMsg = SCRIPT[current];
      if (nextMsg.role === 'desk') {
        setTyping(true);
        timer = setTimeout(() => {
          if (!active) return;
          setTyping(false);
          setVisibleCount(current + 1);
          timer = setTimeout(() => advance(current + 1), 1600);
        }, 1100);
      } else {
        timer = setTimeout(() => {
          if (!active) return;
          setVisibleCount(current + 1);
          advance(current + 1);
        }, 1200);
      }
    }

    advance(1);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    });
  }, [visibleCount, typing]);

  return (
    <div className="w-full max-w-[380px] mx-auto">
      {/* Sleek OGAMI-style Phone Frame */}
      <div className="rounded-[34px] p-2.5 bg-gradient-to-b from-white/[0.14] to-white/[0.04] border border-white/[0.15] shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
        <div className="rounded-[26px] bg-[#05070D] overflow-hidden border border-white/[0.08] flex flex-col h-[500px]">
          {/* Phone Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#0A2A66] to-[#123E91] flex items-center justify-between border-b border-white/[0.10]">
            <div className="flex items-center gap-2.5">
              <div className="relative w-8 h-8 rounded-xl bg-[#05070D]/60 flex items-center justify-center">
                <CuboidLogo width={20} height={20} />
                <span className="w-2 h-2 rounded-full bg-[#17C964] absolute -bottom-0.5 -right-0.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-tight">Oga&apos;mi · Cuboid Desk AI</p>
                <p className="text-[10px] text-[#CBD5E1]">CBN-Licensed · Settles in ~8m</p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-[#17C964]/20 text-[#17C964] text-[10px] font-mono">
              ONLINE
            </span>
          </div>

          {/* Animated Chat Body */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-2.5">
            {SCRIPT.slice(0, visibleCount).map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.role === 'customer' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[86%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                    m.role === 'customer'
                      ? 'bg-[#123E91] text-white rounded-br-sm'
                      : 'bg-[#0B1020] text-[#F5F8FF] border border-white/[0.09] rounded-bl-sm'
                  }`}
                >
                  {m.text}
                  {m.badge === 'RATE_OFFER' && (
                    <div className="mt-2 pt-2 border-t border-white/[0.08] flex items-center justify-between text-[10px] font-mono text-[#17C964]">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Trust 96/100
                      </span>
                      <span>20m Lock Ready</span>
                    </div>
                  )}
                  {m.badge === 'NIP_VERIFIED' && (
                    <div className="mt-2 pt-2 border-t border-white/[0.08] flex items-center gap-1 text-[10px] font-mono text-[#00B8D9]">
                      <CheckCircle2 className="w-3 h-3" /> NIP Session Deduplicated
                    </div>
                  )}
                  {m.badge === 'QR_SIGNED' && (
                    <div className="mt-2 pt-2 border-t border-white/[0.08] flex items-center gap-1 text-[10px] font-mono text-[#17C964]">
                      <QrCode className="w-3 h-3" /> SHA-256 Verified CBN Receipt
                    </div>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl rounded-bl-sm bg-[#0B1020] border border-white/[0.08]">
                <span className="text-[10px] text-[#AAB7D1]">Desk typing</span>
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className="w-1.5 h-1.5 rounded-full bg-[#5E8DFF] animate-pulse"
                    style={{ animationDelay: `${d * 140}ms` }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Interactive Try-Live Footer */}
          <div className="p-3 bg-[#0B1020] border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => openConcierge('Buy $5,000 USD school fees Lagos')}
              className="w-full min-h-[44px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-xs font-semibold text-white flex items-center justify-center gap-2 hover:border-[#5E8DFF] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#5E8DFF]" />
              Try This Interactive Chat Now
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
