'use client';

import { useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Briefcase, Building2, Landmark, Wallet, ShieldCheck, Loader2 } from 'lucide-react';
import { DEMO_USERS } from '@/lib/demo-users';
import { performDemoLogin } from '@/lib/auth/demo-login';
import type { DemoUser } from '@/lib/demo-users';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Building2,
  Landmark,
  Wallet,
  ShieldCheck,
};

const DEMO_TIMEOUT_MS = 2000;

export function DemoAccessCards() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSafeguard = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const handleDemoLogin = useCallback(
    (demoUser: DemoUser) => {
      setLoadingRole(demoUser.id);
      clearSafeguard();
      timeoutRef.current = setTimeout(() => setLoadingRole(null), DEMO_TIMEOUT_MS);
      try {
        performDemoLogin(demoUser);
        setTimeout(() => router.push(demoUser.redirectTo), 50);
      } catch {
        clearSafeguard();
        setLoadingRole(null);
      }
    },
    [router, clearSafeguard]
  );

  return (
    <div className="w-full">
      <div className="text-center mb-4">
        <h2 className="text-xs font-semibold tracking-wider text-[#F5F8FF] uppercase">
          Instant Pilot Preview (Nigeria 2026 Roles)
        </h2>
        <p className="text-xs text-[#AAB7D1] mt-1">
          Tap any role to launch the mobile-first PWA workspace immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {DEMO_USERS.map((demoUser) => {
          const Icon = iconMap[demoUser.icon] || Briefcase;
          const isLoading = loadingRole === demoUser.id;

          return (
            <button
              key={demoUser.id}
              type="button"
              disabled={loadingRole !== null}
              onClick={() => handleDemoLogin(demoUser)}
              aria-label={`Demo sign in as ${demoUser.title}`}
              className={`relative flex flex-col items-start text-left p-4 rounded-[20px] min-h-[156px] bg-[#0B1020] border border-white/[0.10] transition-all duration-200 hover:border-[#5E8DFF]/50 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#5E8DFF]/40 disabled:opacity-60 cursor-pointer ${
                isLoading ? 'border-[#5E8DFF]/60 animate-pulse' : ''
              }`}
            >
              <div className="flex items-center justify-between w-full mb-2.5">
                <span
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl"
                  style={{ backgroundColor: `${demoUser.accent}18`, color: demoUser.accent }}
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.06] text-[#AAB7D1]">
                  Rung {demoUser.complianceRung}
                </span>
              </div>

              <span className="text-xs font-semibold text-[#F5F8FF]">{demoUser.title}</span>
              <span className="text-[11px] text-[#AAB7D1] mt-1 leading-snug">{demoUser.description}</span>

              <span className="mt-auto pt-3 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#5E8DFF]">
                {isLoading ? 'Entering...' : `Launch ${demoUser.state} Desk →`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
