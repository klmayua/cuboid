'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  MessageSquare,
  Receipt,
  Users,
  Building,
  MapPin,
  Shield,
  ShieldCheck,
  Package,
  LayoutGrid,
  Download,
  Eye,
  EyeOff,
  Sun,
  X,
  LogOut,
  Check,
  Briefcase,
  Building2,
  Landmark,
  Wallet,
} from 'lucide-react';
import {
  useAuthStore,
  selectUser,
  selectUserRole,
  selectBalanceMasked,
  selectHighContrastFieldMode,
} from '@/features/auth';
import { DEMO_USERS, type DemoUser } from '@/lib/demo-users';
import { switchDemoPersona } from '@/lib/auth/demo-login';
import { usePwa } from '@/components/pwa/PwaProvider';

const ROLE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Building2,
  Landmark,
  Wallet,
  ShieldCheck,
};

export function MobileBottomNav() {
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

  const [drawerOpen, setDrawerOpen] = useState(false);

  const isBdc = role === 'BDC_OPERATOR' || role === 'COMPLIANCE' || role === 'REGULATOR';

  const tabs = isBdc
    ? [
        { label: 'Desk', href: '/bdc', icon: Building },
        { label: '24h Clock', href: '/bdc/inventory', icon: Package },
        { label: 'FXBT', href: '/bdc/compliance', icon: ShieldCheck, primary: true },
        { label: 'Trade', href: '/trade', icon: MessageSquare },
      ]
    : [
        { label: 'Trade', href: '/trade', icon: MessageSquare },
        { label: 'Clients', href: '/clients', icon: Users },
        { label: 'Quote', href: '/quotes', icon: Receipt, primary: true },
        { label: 'BDCs', href: '/nearest-bdc', icon: MapPin },
      ];

  const isActive = (href: string) =>
    pathname === href || (href !== '/bdc' && pathname.startsWith(`${href}/`));

  function handleSelectPersona(demoUser: DemoUser) {
    const dest = switchDemoPersona(demoUser);
    setDrawerOpen(false);
    router.push(dest);
  }

  function handleLogout() {
    document.cookie = 'cuboid-demo-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.cookie = 'cuboid-access-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setDrawerOpen(false);
    logout();
    router.push('/signin');
  }

  return (
    <>
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#05070D]/95 backdrop-blur-2xl border-t border-white/[0.10]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="h-16 px-2 flex items-center justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);

            if (tab.primary) {
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className="flex flex-col items-center justify-center -mt-5 min-w-[58px] min-h-[48px]"
                >
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 shadow-[0_6px_24px_rgba(94,141,255,0.4)] flex items-center justify-center active:scale-95 transition-transform">
                    <Icon className="w-5 h-5 text-[#F5F8FF]" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#5E8DFF] mt-0.5">
                    {tab.label}
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[48px] px-2 py-1 rounded-xl transition-colors ${
                  active ? 'text-[#5E8DFF]' : 'text-[#AAB7D1] hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{tab.label}</span>
              </Link>
            );
          })}

          {/* Thumb-Zone Drawer Trigger: Demo Roles, Install & Tools */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open Demo Role Switcher and App Menu"
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[54px] min-h-[48px] px-2 py-1 rounded-xl transition-colors cursor-pointer ${
              drawerOpen ? 'text-[#5E8DFF]' : 'text-[#AAB7D1] hover:text-white'
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium">Roles</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom-First Sheet: 5-Role Switcher + Install App + Shortcuts */}
      {drawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-[75] bg-black/75 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Demo Roles and Quick Actions"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[86vh] overflow-y-auto rounded-t-[28px] bg-[#0B1020] border-t border-white/[0.12] p-5 space-y-5 shadow-2xl"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">Demo Role Switcher</h2>
                <p className="text-xs text-[#7183A6]">
                  Active: {user?.lastName ?? role} · Rung {user?.complianceRung ?? 4}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#AAB7D1] hover:text-white bg-white/[0.05]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 5 Nigerian Pilot Personas */}
            <div className="space-y-2">
              {DEMO_USERS.map((demoUser) => {
                const Icon = ROLE_ICON[demoUser.icon] ?? Briefcase;
                const selected = role === demoUser.role && user?.orgId === demoUser.orgId;
                return (
                  <button
                    key={demoUser.id}
                    type="button"
                    onClick={() => handleSelectPersona(demoUser)}
                    className={`w-full min-h-[54px] p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0A2A66]/45 border-[#5E8DFF]/60'
                        : 'bg-white/[0.03] border-white/[0.08] active:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${demoUser.accent}20`, color: demoUser.accent }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-white truncate">
                            {demoUser.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#AAB7D1]">
                            R{demoUser.complianceRung}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#7183A6] truncate">{demoUser.description}</p>
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#5E8DFF] shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Install App CTA */}
            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  openInstallModal();
                }}
                className="w-full min-h-[48px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#5E8DFF]" />
                Install Cuboid PWA to Home Screen
              </button>
            )}

            {/* Quick Links & Field Toggles */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={toggleBalanceMask}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-xs text-white flex items-center justify-center gap-2"
              >
                {balanceMasked ? (
                  <EyeOff className="w-4 h-4 text-[#F5A524]" />
                ) : (
                  <Eye className="w-4 h-4 text-[#5E8DFF]" />
                )}
                {balanceMasked ? 'Reveal Balances' : 'Mask Balances'}
              </button>
              <button
                type="button"
                onClick={toggleHighContrast}
                className={`min-h-[44px] px-3 rounded-2xl border text-xs flex items-center justify-center gap-2 ${
                  highContrast
                    ? 'bg-[#5E8DFF]/20 border-[#5E8DFF]/40 text-[#5E8DFF]'
                    : 'bg-white/[0.04] border-white/[0.08] text-white'
                }`}
              >
                <Sun className="w-4 h-4" />
                Sun Contrast
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link
                href="/trust"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] text-[#CBD5E1] flex items-center gap-2"
              >
                <Shield className="w-4 h-4 text-[#5E8DFF]" />
                5-Rung Ladder
              </Link>
              <Link
                href="/deals/deal-ng-9001"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] text-[#CBD5E1] flex items-center gap-2"
              >
                <Receipt className="w-4 h-4 text-[#00B8D9]" />
                Escrow #9001
              </Link>
              <Link
                href="/bdc/inventory"
                onClick={() => setDrawerOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] text-[#CBD5E1] flex items-center gap-2"
              >
                <Package className="w-4 h-4 text-[#F5A524]" />
                24h NFEM Clock
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] px-3 rounded-2xl bg-[#F31260]/10 text-[#F31260] flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
