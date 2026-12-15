'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  MessageSquare,
  MessageSquareText,
  Receipt,
  Users,
  Building2,
  MapPin,
  ShieldCheck,
  LayoutGrid,
  Download,
  Eye,
  EyeOff,
  Sun,
  LogOut,
  X,
  Check,
  Briefcase,
  Landmark,
  Wallet,
} from 'lucide-react';
import { CuboidLogo } from '@/components/CuboidLogo';
import { useCuboidOs } from './CuboidOsProvider';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, UserRole } from '@/lib/engine/types';

const ROLE_ICON: Record<UserRole, React.ComponentType<{ className?: string }>> = {
  BROKER: Briefcase,
  BDC_OPERATOR: Building2,
  TREASURY: Landmark,
  USER: Wallet,
  ADMIN: ShieldCheck,
};

const DESKTOP_NAV = [
  { label: 'Customer Exchange', href: '/app/customer', icon: Wallet },
  { label: 'Chat to Trade', href: '/app/trade', icon: MessageSquare },
  { label: 'Quick Quotes', href: '/app/quotes', icon: Receipt },
  { label: 'Client Book', href: '/app/clients', icon: Users },
  { label: 'BDC Tower', href: '/app/bdc', icon: Building2 },
  { label: 'FXBT & Ladder', href: '/app/compliance', icon: ShieldCheck },
  { label: 'Licensed BDCs', href: '/app/bdcs', icon: MapPin },
];

function TabPip({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={`block w-4 h-1 rounded-full transition-all duration-200 mb-1 ${
        active ? 'bg-[#5E8DFF] opacity-100 scale-x-100' : 'bg-transparent opacity-0 scale-x-50'
      }`}
    />
  );
}

export function CuboidShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    balanceMasked,
    highContrastFieldMode,
    isOnline,
    isInstalled,
    switchPersona,
    logout,
    toggleBalanceMask,
    toggleHighContrastFieldMode,
    openInstallModal,
    openConcierge,
  } = useCuboidOs();

  const [rolesDrawerOpen, setRolesDrawerOpen] = useState(false);

  const isBdcMode = user.role === 'BDC_OPERATOR' || user.role === 'TREASURY' || user.role === 'ADMIN';
  const isCustomerMode = user.role === 'USER';

  const mobileTabs: {
    label: string;
    href?: string;
    action?: 'concierge';
    icon: React.ComponentType<{ className?: string }>;
    primary?: boolean;
  }[] = isCustomerMode
    ? [
        { label: 'Exchange', href: '/app/customer', icon: Wallet },
        { label: 'Escrow', href: '/app/deals/deal-ng-9001', icon: ShieldCheck },
        { label: 'FX Chat', action: 'concierge', icon: MessageSquareText, primary: true },
        { label: 'BDCs', href: '/app/bdcs', icon: MapPin },
      ]
    : isBdcMode
    ? [
        { label: 'BDC', href: '/app/bdc', icon: Building2 },
        { label: 'Trade', href: '/app/trade', icon: MessageSquare },
        { label: 'FX Chat', action: 'concierge', icon: MessageSquareText, primary: true },
        { label: 'FXBT', href: '/app/compliance', icon: ShieldCheck },
      ]
    : [
        { label: 'Trade', href: '/app/trade', icon: MessageSquare },
        { label: 'Clients', href: '/app/clients', icon: Users },
        { label: 'FX Chat', action: 'concierge', icon: MessageSquareText, primary: true },
        { label: 'Quotes', href: '/app/quotes', icon: Receipt },
      ];

  const isActive = (href?: string) =>
    Boolean(href && (pathname === href || pathname.startsWith(`${href}/`)));

  async function handleSelectPersona(persona: DemoPersona) {
    const dest = await switchPersona(persona);
    setRolesDrawerOpen(false);
    router.push(dest);
  }

  async function handleLogout() {
    setRolesDrawerOpen(false);
    await logout();
    router.push('/signin');
  }

  return (
    <div className="min-h-screen bg-[#05070D] text-[#F5F8FF] flex">
      {/* Desktop Midnight Trust Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 bg-[#0B1020] border-r border-white/[0.08] p-5 flex-col z-40">
        <div className="mb-6 px-1">
          <Link href="/" className="flex items-center gap-3">
            <CuboidLogo width={32} height={32} />
            <div>
              <span className="text-base font-bold text-white tracking-tight block leading-none">
                CUBOID
              </span>
              <span className="text-[10px] font-mono text-[#5E8DFF] uppercase tracking-wider">
                Rung {user.complianceRung} · {user.state}
              </span>
            </div>
          </Link>
        </div>

        {/* 5-Role Switcher + Field Controls */}
        <div className="mb-4 p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <label
            htmlFor="desktop-persona-select"
            className="text-[10px] font-mono uppercase tracking-wider text-[#7183A6] block px-0.5"
          >
            Active Role
          </label>
          <select
            id="desktop-persona-select"
            value={user.id}
            onChange={(e) => {
              const target = DEMO_PERSONAS.find((p) => p.id === e.target.value);
              if (target) void handleSelectPersona(target);
            }}
            className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#05070D] border border-white/[0.12] text-xs text-white focus:outline-none focus:border-[#5E8DFF] cursor-pointer"
          >
            {DEMO_PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} (R{p.complianceRung})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={toggleBalanceMask}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] text-[#AAB7D1] hover:text-white hover:bg-white/[0.06] cursor-pointer"
            >
              {balanceMasked ? (
                <EyeOff className="w-3.5 h-3.5 text-[#F5A524]" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
              <span>{balanceMasked ? 'Hidden' : 'Privacy'}</span>
            </button>
            <button
              type="button"
              onClick={toggleHighContrastFieldMode}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] cursor-pointer ${
                highContrastFieldMode
                  ? 'bg-[#5E8DFF]/20 text-[#5E8DFF]'
                  : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Sun Mode</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openConcierge()}
          className="mb-4 w-full min-h-[44px] px-3.5 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white flex items-center gap-2.5 hover:border-[#5E8DFF] cursor-pointer"
        >
          <MessageSquareText className="w-4 h-4 text-[#5E8DFF] shrink-0" />
          <span>Guided FX Chat</span>
        </button>

        <nav className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] rounded-2xl text-sm transition-colors ${
                  active
                    ? 'bg-[#5E8DFF]/20 text-[#5E8DFF] border border-[#5E8DFF]/35 font-medium'
                    : 'text-[#AAB7D1] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.08] pt-4 space-y-2">
          {!isInstalled && (
            <button
              type="button"
              onClick={openInstallModal}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold bg-[#0A2A66]/55 text-[#5E8DFF] border border-[#5E8DFF]/35 hover:bg-[#0A2A66] cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Install App</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs text-[#F31260] hover:bg-[#F31260]/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* PROPER Mobile Top Header: Clean, Airy, LOGO DEAD-CENTER TOP */}
      <header
        className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#05070D]/95 backdrop-blur-xl border-b border-white/[0.07]"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="h-16 px-4 grid grid-cols-[44px_1fr_44px] items-center">
          {/* Left slot: Balance Privacy */}
          <button
            type="button"
            onClick={toggleBalanceMask}
            aria-label={balanceMasked ? 'Reveal balances' : 'Hide balances'}
            className="w-11 h-11 flex items-center justify-center rounded-xl text-[#AAB7D1] hover:text-white active:scale-95 transition-transform cursor-pointer"
          >
            {balanceMasked ? (
              <EyeOff className="w-4 h-4 text-[#F5A524]" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>

          {/* Center slot: Brand Logo Centered */}
          <Link href="/" className="justify-self-center flex flex-col items-center">
            <div className="flex items-center gap-2">
              <CuboidLogo width={26} height={26} />
              <span className="text-[15px] font-bold text-white tracking-tight">CUBOID</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[#17C964]' : 'bg-[#F5A524]'}`}
              />
            </div>
            <span className="text-[10px] font-mono text-[#5E8DFF] leading-none mt-1">
              {user.shortTitle} · Rung {user.complianceRung}
            </span>
          </Link>

          {/* Right slot: Install App (or Sun Mode when installed) */}
          {!isInstalled ? (
            <button
              type="button"
              onClick={openInstallModal}
              aria-label="Install Cuboid FX App"
              className="w-11 h-11 justify-self-end flex items-center justify-center rounded-xl bg-[#0A2A66]/55 border border-[#5E8DFF]/40 text-[#5E8DFF] active:scale-95 transition-transform cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleHighContrastFieldMode}
              aria-label="Toggle sun contrast mode"
              className={`w-11 h-11 justify-self-end flex items-center justify-center rounded-xl ${
                highContrastFieldMode ? 'text-[#5E8DFF] bg-[#5E8DFF]/15' : 'text-[#AAB7D1]'
              }`}
            >
              <Sun className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area with Generous Whitespace & Bottom Nav Clearance */}
      <main className="flex-1 w-full lg:ml-64 pt-20 lg:pt-2 pb-40 lg:pb-12 min-w-0">
        {children}
      </main>

      {/* PROPER Bottom-First Mobile Navbar (< lg) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#05070D]/96 backdrop-blur-2xl border-t border-white/[0.10]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="h-[68px] px-2 grid grid-cols-5 items-center">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.href);

            if (tab.primary && tab.action === 'concierge') {
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => openConcierge()}
                  className="flex flex-col items-center justify-center -mt-6 min-h-[52px] cursor-pointer"
                >
                  <div className="relative w-13 h-13 w-[52px] h-[52px] rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/70 shadow-[0_8px_28px_rgba(94,141,255,0.45)] flex items-center justify-center active:scale-95 transition-transform">
                    <Icon className="w-5 h-5 text-white" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#17C964] border-2 border-[#05070D] absolute -top-0.5 -right-0.5" />
                  </div>
                  <span className="text-[10px] font-semibold text-[#5E8DFF] mt-1">
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={tab.href}
                href={tab.href!}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl transition-colors active:scale-95 ${
                  active ? 'text-[#5E8DFF]' : 'text-[#AAB7D1]'
                }`}
              >
                <TabPip active={active} />
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5">{tab.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setRolesDrawerOpen(true)}
            aria-label="Open Roles and Menu"
            className={`flex flex-col items-center justify-center min-h-[52px] rounded-xl cursor-pointer active:scale-95 ${
              rolesDrawerOpen ? 'text-[#5E8DFF]' : 'text-[#AAB7D1]'
            }`}
          >
            <TabPip active={rolesDrawerOpen} />
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium mt-0.5">Menu</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet: 5-Role Switcher + Install App + Field Controls */}
      {rolesDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace Menu and Role Switcher"
          onClick={() => setRolesDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[88vh] overflow-y-auto rounded-t-[30px] bg-[#0B1020] border-t border-white/[0.14] p-6 space-y-5 shadow-2xl"
            style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Switch Role or Action</h2>
                <p className="text-xs text-[#7183A6] mt-0.5">
                  Active: {user.title} · Rung {user.complianceRung}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRolesDrawerOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#AAB7D1] bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {DEMO_PERSONAS.map((persona) => {
                const Icon = ROLE_ICON[persona.role];
                const selected = user.id === persona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => handleSelectPersona(persona)}
                    className={`w-full min-h-[56px] p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer ${
                      selected
                        ? 'bg-[#0A2A66]/45 border-[#5E8DFF]/60'
                        : 'bg-white/[0.03] border-white/[0.08] active:bg-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${persona.accent}22`, color: persona.accent }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {persona.title}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-[#AAB7D1]">
                            R{persona.complianceRung}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#7183A6] truncate">{persona.description}</p>
                      </div>
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#5E8DFF] shrink-0" />}
                  </button>
                );
              })}
            </div>

            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setRolesDrawerOpen(false);
                  openInstallModal();
                }}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/55 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#5E8DFF]" />
                Install Cuboid FX to Home Screen
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                type="button"
                onClick={toggleHighContrastFieldMode}
                className={`min-h-[44px] px-3 rounded-2xl border flex items-center justify-center gap-2 cursor-pointer ${
                  highContrastFieldMode
                    ? 'bg-[#5E8DFF]/20 border-[#5E8DFF]/40 text-[#5E8DFF]'
                    : 'bg-white/[0.04] border-white/[0.08] text-white'
                }`}
              >
                <Sun className="w-4 h-4" /> Sun Contrast
              </button>
              <Link
                href="/app/compliance"
                onClick={() => setRolesDrawerOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1] flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-[#17C964]" /> FXBT &amp; Ladder
              </Link>
              <Link
                href="/app/bdc"
                onClick={() => setRolesDrawerOpen(false)}
                className="min-h-[44px] px-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-[#CBD5E1] flex items-center justify-center gap-2"
              >
                <Building2 className="w-4 h-4 text-[#F5A524]" /> 24h NFEM Clock
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] px-3 rounded-2xl bg-[#F31260]/10 text-[#F31260] flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
