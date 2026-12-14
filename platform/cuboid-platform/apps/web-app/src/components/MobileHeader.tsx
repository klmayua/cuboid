'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CuboidLogo } from '@cuboid/design-system';
import { Eye, EyeOff, Sun, WifiOff, ArrowLeftRight, Download } from 'lucide-react';
import {
  useAuthStore,
  selectUser,
  selectUserRole,
  selectBalanceMasked,
  selectHighContrastFieldMode,
} from '@/features/auth';
import { switchDemoPersona } from '@/lib/auth/demo-login';
import { usePwa } from '@/components/pwa/PwaProvider';

export function MobileHeader() {
  const router = useRouter();
  const user = useAuthStore(selectUser);
  const role = useAuthStore(selectUserRole);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const highContrast = useAuthStore(selectHighContrastFieldMode);
  const toggleBalanceMask = useAuthStore((s) => s.toggleBalanceMask);
  const toggleHighContrast = useAuthStore((s) => s.toggleHighContrastFieldMode);
  const { isOnline, isInstalled, openInstallModal } = usePwa();

  const isBdc = role === 'BDC_OPERATOR';

  const handleQuickFlip = () => {
    const nextRole = isBdc ? 'BROKER' : 'BDC_OPERATOR';
    const dest = switchDemoPersona(nextRole);
    router.push(dest);
  };

  return (
    <header
      className="md:hidden fixed top-0 left-0 right-0 z-50 bg-[#05070D]/95 backdrop-blur-xl border-b border-white/[0.08]"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="h-14 px-3.5 flex items-center justify-between gap-2">
        <Link href="/trade" className="flex items-center gap-2.5 min-w-0">
          <CuboidLogo variant="mark" mode="light" width={28} height={28} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-[#F5F8FF] tracking-tight">CUBOID</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[#17C964]' : 'bg-[#F5A524]'}`}
                title={isOnline ? 'Online' : 'Offline'}
              />
            </div>
            <p className="text-[10px] font-mono text-[#5E8DFF] truncate">
              Rung {user?.complianceRung ?? 4} · {user?.state ?? 'Lagos'}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleQuickFlip}
            aria-label="Quick switch Broker and BDC mode"
            className={`min-h-[36px] px-2.5 py-1 rounded-full text-[11px] font-medium border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              isBdc
                ? 'bg-[#17C964]/15 text-[#17C964] border-[#17C964]/35'
                : 'bg-[#5E8DFF]/15 text-[#5E8DFF] border-[#5E8DFF]/35'
            }`}
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span>{isBdc ? 'BDC' : 'Broker'}</span>
          </button>

          {!isInstalled && (
            <button
              type="button"
              onClick={openInstallModal}
              aria-label="Install Cuboid PWA"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#5E8DFF] hover:bg-white/[0.06] cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleBalanceMask}
            aria-label={balanceMasked ? 'Reveal balances' : 'Mask balances'}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#AAB7D1] hover:text-white hover:bg-white/[0.06]"
          >
            {balanceMasked ? <EyeOff className="w-4 h-4 text-[#F5A524]" /> : <Eye className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleHighContrast}
            aria-label="Toggle outdoor high contrast mode"
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl ${
              highContrast ? 'text-[#5E8DFF] bg-[#5E8DFF]/15' : 'text-[#AAB7D1] hover:text-white'
            }`}
          >
            {isOnline ? <Sun className="w-4 h-4" /> : <WifiOff className="w-4 h-4 text-[#F5A524]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
