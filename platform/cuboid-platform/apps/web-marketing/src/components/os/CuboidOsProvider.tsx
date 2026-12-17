'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Download,
  WifiOff,
  RefreshCw,
  X,
  Share,
  PlusSquare,
  CheckCircle2,
  MessageSquareText,
  Zap,
  ShieldCheck,
  Wifi,
  Loader2,
} from 'lucide-react';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, UserRole } from '@/lib/engine/types';
import { flushOfflineDrafts, listOfflineDrafts } from '@/lib/offline-queue';
import { CuboidConciergeChat } from './CuboidConciergeChat';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __cuboidDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

interface CuboidOsContextValue {
  user: DemoPersona;
  isAuthenticated: boolean;
  balanceMasked: boolean;
  highContrastFieldMode: boolean;
  isOnline: boolean;
  queuedCount: number;
  isInstalled: boolean;
  hasNativeInstallPrompt: boolean;
  isIos: boolean;
  switchPersona: (target: DemoPersona | UserRole) => Promise<string>;
  setAuthenticatedUser: (persona: DemoPersona) => void;
  logout: () => Promise<void>;
  toggleBalanceMask: () => void;
  toggleHighContrastFieldMode: () => void;
  promptInstall: () => Promise<void>;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  openConcierge: (seed?: string) => void;
  closeConcierge: () => void;
  conciergeOpen: boolean;
  syncNow: () => Promise<void>;
  refreshQueueCount: () => Promise<void>;
}

const CuboidOsContext = createContext<CuboidOsContextValue | null>(null);

export function useCuboidOs() {
  const ctx = useContext(CuboidOsContext);
  if (!ctx) {
    throw new Error('useCuboidOs must be used within CuboidOsProvider');
  }
  return ctx;
}

export function CuboidOsProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DemoPersona>(DEMO_PERSONAS[0]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [balanceMasked, setBalanceMasked] = useState(false);
  const [highContrastFieldMode, setHighContrastFieldMode] = useState(false);

  const [isOnline, setIsOnline] = useState(true);
  const [queuedCount, setQueuedCount] = useState(0);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [showInstallSheet, setShowInstallSheet] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [conciergeSeed, setConciergeSeed] = useState<string | null>(null);

  const refreshQueueCount = useCallback(async () => {
    const items = await listOfflineDrafts();
    setQueuedCount(items.length);
  }, []);

  const syncNow = useCallback(async () => {
    const res = await flushOfflineDrafts();
    setQueuedCount(res.remaining);
  }, []);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('cuboid_os_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser) as DemoPersona;
        if (parsed?.role) {
          setUser(parsed);
          setIsAuthenticated(true);
        }
      }
      setBalanceMasked(localStorage.getItem('cuboid_os_mask') === '1');
      setHighContrastFieldMode(localStorage.getItem('cuboid_os_contrast') === '1');
    } catch {
      // ignore
    }

    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data?.authenticated && json.data?.user) {
          setUser(json.data.user);
          setIsAuthenticated(true);
        }
      })
      .catch(() => undefined);

    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    refreshQueueCount();

    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent || '';
    setIsIos(/iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    // Pick up any early beforeinstallprompt captured before React hydration
    if (window.__cuboidDeferredPrompt) {
      setInstallEvent(window.__cuboidDeferredPrompt);
    }

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      const ev = e as BeforeInstallPromptEvent;
      window.__cuboidDeferredPrompt = ev;
      setInstallEvent(ev);
    };
    const handleEarlyReady = () => {
      if (window.__cuboidDeferredPrompt) {
        setInstallEvent(window.__cuboidDeferredPrompt);
      }
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setJustInstalled(true);
      setInstalling(false);
      setInstallEvent(null);
      window.__cuboidDeferredPrompt = null;
      setTimeout(() => setJustInstalled(false), 4500);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('cuboid:install-ready', handleEarlyReady);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('cuboid:install-ready', handleEarlyReady);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [refreshQueueCount, syncNow]);

  const setAuthenticatedUser = useCallback((persona: DemoPersona) => {
    setUser(persona);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('cuboid_os_user', JSON.stringify(persona));
    } catch {
      // ignore
    }
  }, []);

  const switchPersona = useCallback(
    async (target: DemoPersona | UserRole): Promise<string> => {
      const persona =
        typeof target === 'string'
          ? DEMO_PERSONAS.find((p) => p.role === target) ?? DEMO_PERSONAS[0]
          : target;

      setAuthenticatedUser(persona);
      try {
        await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ personaId: persona.id, role: persona.role }),
        });
      } catch {
        document.cookie = `cuboid-demo-session=true; path=/; SameSite=Lax`;
        document.cookie = `cuboid-demo-role=${persona.role}; path=/; SameSite=Lax`;
      }
      return persona.redirectTo;
    },
    [setAuthenticatedUser]
  );

  const logout = useCallback(async () => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem('cuboid_os_user');
      await fetch('/api/auth/session', { method: 'DELETE' });
    } catch {
      // ignore
    }
  }, []);

  const toggleBalanceMask = useCallback(() => {
    setBalanceMasked((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cuboid_os_mask', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleHighContrastFieldMode = useCallback(() => {
    setHighContrastFieldMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cuboid_os_contrast', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const promptInstall = useCallback(async () => {
    const activeEvent = installEvent || window.__cuboidDeferredPrompt;
    if (activeEvent) {
      setInstalling(true);
      try {
        await activeEvent.prompt();
        const choice = await activeEvent.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          setJustInstalled(true);
          setShowInstallSheet(false);
        }
      } finally {
        setInstalling(false);
        setInstallEvent(null);
        window.__cuboidDeferredPrompt = null;
      }
      return;
    }
    setShowInstallSheet(true);
  }, [installEvent]);

  const openInstallModal = useCallback(() => {
    setShowInstallSheet(true);
  }, []);

  const closeInstallModal = useCallback(() => setShowInstallSheet(false), []);

  const openConcierge = useCallback((seed?: string) => {
    if (seed) setConciergeSeed(seed);
    setConciergeOpen(true);
  }, []);

  const closeConcierge = useCallback(() => setConciergeOpen(false), []);

  return (
    <CuboidOsContext.Provider
      value={{
        user,
        isAuthenticated,
        balanceMasked,
        highContrastFieldMode,
        isOnline,
        queuedCount,
        isInstalled,
        hasNativeInstallPrompt: Boolean(installEvent),
        isIos,
        switchPersona,
        setAuthenticatedUser,
        logout,
        toggleBalanceMask,
        toggleHighContrastFieldMode,
        promptInstall,
        openInstallModal,
        closeInstallModal,
        openConcierge,
        closeConcierge,
        conciergeOpen,
        syncNow,
        refreshQueueCount,
      }}
    >
      <div className={highContrastFieldMode ? 'contrast-125 brightness-105' : ''}>{children}</div>

      {/* Offline / Pending Drafts Pill */}
      {(!isOnline || queuedCount > 0) && (
        <div className="fixed top-20 lg:top-4 left-1/2 -translate-x-1/2 z-[75] flex items-center gap-2 px-4 py-2 rounded-full bg-[#10182B]/95 border border-[#F5A524]/45 text-xs text-[#F5F8FF] shadow-lg backdrop-blur-xl">
          <WifiOff className="w-3.5 h-3.5 text-[#F5A524]" />
          <span>
            {!isOnline
              ? `Offline mode${queuedCount > 0 ? ` · ${queuedCount} draft(s) queued` : ' · drafts save locally'}`
              : `${queuedCount} offline draft(s) ready to sync`}
          </span>
          {isOnline && queuedCount > 0 && (
            <button
              type="button"
              onClick={syncNow}
              className="ml-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#5E8DFF]/20 text-[#5E8DFF] hover:bg-[#5E8DFF]/30 font-medium cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Sync
            </button>
          )}
        </div>
      )}

      {/* Installed Confirmation Toast */}
      {justInstalled && (
        <div className="fixed top-20 lg:top-6 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#0B1020] border border-[#17C964]/50 text-xs font-semibold text-[#17C964] shadow-2xl">
          <CheckCircle2 className="w-4 h-4" />
          <span>Cuboid FX installed to your home screen.</span>
        </div>
      )}

      {/* Optimized Frictionless Install Bottom Sheet */}
      {showInstallSheet && (
        <div
          className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Install Cuboid FX App"
          onClick={closeInstallModal}
        >
          <div
            className="w-full lg:max-w-md rounded-t-[30px] lg:rounded-[30px] bg-[#0B1020] border border-white/[0.14] p-6 lg:p-7 space-y-6 shadow-2xl"
            style={{ paddingBottom: 'calc(1.75rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto lg:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-[#0E0E0E] border border-[#5E8DFF]/40 overflow-hidden flex items-center justify-center shadow-inner shrink-0">
                  <img src="/icons/icon-192.png" alt="Cuboid FX" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Install Cuboid FX</h2>
                  <p className="text-xs text-[#AAB7D1] mt-1">
                    Fast home screen app · Under 2 MB · Free
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeInstallModal}
                aria-label="Close install dialog"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] flex items-center justify-center text-[#AAB7D1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Clean Benefits */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[
                { icon: Zap, label: 'Instant Launch' },
                { icon: Wifi, label: 'Offline Drafts' },
                { icon: ShieldCheck, label: 'Full Screen' },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.label}
                    className="p-3 rounded-2xl bg-[#05070D] border border-white/[0.08] flex flex-col items-center gap-1.5"
                  >
                    <Icon className="w-4 h-4 text-[#5E8DFF]" />
                    <span className="text-[11px] font-medium text-[#CBD5E1]">{b.label}</span>
                  </div>
                );
              })}
            </div>

            {isInstalled ? (
              <div className="p-4 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/35 flex items-center gap-3 text-xs text-[#17C964]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Cuboid FX is already installed on this device.</span>
              </div>
            ) : installEvent ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={installing}
                  onClick={promptInstall}
                  className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 text-sm font-semibold text-white flex items-center justify-center gap-2 hover:border-[#5E8DFF] cursor-pointer disabled:opacity-60"
                >
                  {installing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 text-[#5E8DFF]" />
                  )}
                  {installing ? 'Opening System Installer...' : 'Install Cuboid FX Now'}
                </button>
                <p className="text-[11px] text-center text-[#7183A6]">
                  Uses your browser&apos;s native secure install dialog. Zero app store wait.
                </p>
              </div>
            ) : isIos ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-white">Install on iPhone or iPad (2 taps):</p>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3 text-xs text-[#CBD5E1]">
                  <span className="w-8 h-8 rounded-xl bg-[#5E8DFF]/15 text-[#5E8DFF] flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. Tap the <strong>Share</strong> button at the bottom of Safari.
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3 text-xs text-[#CBD5E1]">
                  <span className="w-8 h-8 rounded-xl bg-[#17C964]/15 text-[#17C964] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. Scroll and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-white">Install via your browser menu (2 taps):</p>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                  <strong>Android Chrome:</strong> Tap <strong>⋮</strong> in the top-right corner and select{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </div>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                  <strong>Desktop Chrome or Edge:</strong> Click the install icon on the right side of the address bar.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Site-Wide Floating Desktop Concierge Orb */}
      {!conciergeOpen && (
        <button
          type="button"
          onClick={() => openConcierge()}
          aria-label="Open Cuboid FX Interactive Concierge"
          className="hidden lg:inline-flex fixed bottom-7 right-7 z-[70] items-center gap-2.5 pl-4 pr-5 py-3.5 rounded-full bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 shadow-[0_14px_40px_rgba(10,42,102,0.75)] text-white text-xs font-semibold hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#17C964] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#17C964]" />
          </span>
          <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
          <span>Ask Oga&apos;mi AI</span>
        </button>
      )}

      {/* Global Interactive FX Concierge Chat */}
      <CuboidConciergeChat
        isOpen={conciergeOpen}
        onClose={closeConcierge}
        seedMessage={conciergeSeed}
        onSeedConsumed={() => setConciergeSeed(null)}
      />
    </CuboidOsContext.Provider>
  );
}
