'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CuboidLogo } from '@cuboid/design-system';
import {
  LayoutDashboard,
  Send,
  Wallet,
  Building2,
  LineChart,
  Shield,
  ShieldCheck,
  HelpCircle,
  Settings,
  Users,
  ArrowLeftRight,
  MapPin,
  HeartHandshake,
  Store,
  Bell,
  Activity,
  Briefcase,
  Building,
  Smartphone,
  MessageSquare,
  Receipt,
  Eye,
  EyeOff,
  Sun,
  LogOut,
  Download,
} from 'lucide-react';
import {
  useAuthStore,
  selectUser,
  selectUserRole,
  selectBalanceMasked,
  selectHighContrastFieldMode,
} from '@/features/auth';
import { getSidebarItemsForRole } from '@/config/rbac';
import type { UserRole } from '@/features/auth';
import { DEMO_USERS } from '@/lib/demo-users';
import { switchDemoPersona } from '@/lib/auth/demo-login';
import { usePwa } from '@/components/pwa/PwaProvider';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Send,
  Wallet,
  Building2,
  LineChart,
  Shield,
  ShieldCheck,
  HelpCircle,
  Settings,
  Users,
  ArrowLeftRight,
  MapPin,
  HeartHandshake,
  Store,
  Bell,
  Activity,
  Briefcase,
  Building,
  Smartphone,
  MessageSquare,
  Receipt,
};

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore(selectUser);
  const role = useAuthStore(selectUserRole);
  const balanceMasked = useAuthStore(selectBalanceMasked);
  const highContrast = useAuthStore(selectHighContrastFieldMode);
  const toggleBalanceMask = useAuthStore((s) => s.toggleBalanceMask);
  const toggleHighContrast = useAuthStore((s) => s.toggleHighContrastFieldMode);
  const logout = useAuthStore((s) => s.logout);
  const { isInstalled, openInstallModal } = usePwa();
  const { nav, bottom } = getSidebarItemsForRole(role as UserRole);

  const isActive = (href: string) => {
    if (href === '/dashboard' && pathname === '/dashboard') return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    document.cookie = 'cuboid-demo-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'cuboid-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    logout();
    router.push('/signin');
  };

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-64 bg-[#0B1020] border-r border-white/[0.08] p-4 flex-col z-40">
      <div className="mb-4 px-2 flex items-center justify-between">
        <Link href="/trade" className="flex items-center gap-3">
          <CuboidLogo variant="mark" mode="light" width={34} height={34} />
          <div>
            <span className="text-lg font-semibold text-[#F5F8FF] tracking-tight block leading-none">
              CUBOID
            </span>
            <span className="text-[10px] text-[#5E8DFF] font-mono uppercase tracking-wider">
              Rung {user?.complianceRung ?? 4} · {user?.state ?? 'Lagos'}
            </span>
          </div>
        </Link>
      </div>

      {/* 5-Role Demo Persona Switcher + Field Controls */}
      <div className="mb-4 p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] space-y-2">
        <label htmlFor="desktop-demo-role" className="text-[10px] font-mono uppercase tracking-wider text-[#7183A6] block px-1">
          Demo Persona
        </label>
        <select
          id="desktop-demo-role"
          value={DEMO_USERS.find((d) => d.role === role)?.id ?? DEMO_USERS[0].id}
          onChange={(e) => {
            const target = DEMO_USERS.find((d) => d.id === e.target.value);
            if (target) {
              const dest = switchDemoPersona(target);
              router.push(dest);
            }
          }}
          className="w-full min-h-[38px] px-2.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white focus:outline-none focus:border-[#5E8DFF] cursor-pointer"
        >
          {DEMO_USERS.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title} (Rung {d.complianceRung})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={toggleBalanceMask}
            aria-label={balanceMasked ? 'Show balances' : 'Mask balances'}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] text-[#AAB7D1] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {balanceMasked ? <EyeOff className="w-3.5 h-3.5 text-[#F5A524]" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{balanceMasked ? 'Masked' : 'Privacy'}</span>
          </button>
          <button
            type="button"
            onClick={toggleHighContrast}
            aria-label="Toggle high contrast field mode"
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] transition-colors cursor-pointer ${
              highContrast ? 'bg-[#5E8DFF]/20 text-[#5E8DFF]' : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Field</span>
          </button>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
        {nav.map((item) => {
          const Icon = iconMap[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-2xl text-sm transition-colors ${
                isActive(item.href)
                  ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/30 font-medium'
                  : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.08] pt-3 space-y-1">
        {!isInstalled && (
          <button
            type="button"
            onClick={openInstallModal}
            className="w-full flex items-center gap-3 px-3.5 py-2 min-h-[40px] rounded-xl text-xs bg-[#0A2A66]/50 text-[#5E8DFF] border border-[#5E8DFF]/30 hover:bg-[#0A2A66]/80 transition-colors cursor-pointer mb-1"
          >
            <Download className="w-4 h-4 flex-shrink-0" />
            <span>Install Cuboid App</span>
          </button>
        )}

        {bottom.map((item) => {
          const Icon = iconMap[item.icon];
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2 min-h-[40px] rounded-xl text-xs transition-colors ${
                isActive(item.href)
                  ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/30'
                  : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {Icon && <Icon className="w-4 h-4 flex-shrink-0" />}
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2 min-h-[40px] rounded-xl text-xs text-[#F31260] hover:bg-[#F31260]/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

export default AppSidebar;
