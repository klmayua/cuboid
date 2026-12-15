'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Download,
  WifiOff,
  RefreshCw,
  X,
  Share,
  PlusSquare,
  Smartphone,
  CheckCircle2,
  MessageSquareText,
} from 'lucide-react';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, UserRole } from '@/lib/engine/types';
import { flushOfflineDrafts, listOfflineDrafts } from '@/lib/offline-queue';
import { CuboidConciergeChat } from './CuboidConciergeChat';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface CuboidOsContextValue {
  user: DemoPersona;
  isAuthenticated: boolean;
  balanceMasked: boolean;
  highContrastFieldMode: boolean;
  isOnline: boolean;
  queuedCount: number;
  isInstalled: boolean;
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
  const [showBanner, setShowBanner] = useState(false);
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
    // Hydrate local preferences & persona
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

    // Reconcile with server cookie session
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data?.authenticated && json.data?.user) {
          setUser(json.data.user);
          setIsAuthenticated(true);
        }
      })
      .catch(() => undefined);

    // PWA & network listeners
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

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => setIsOnline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
      setShowBanner(false);
      setShowInstallSheet(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    let timer: ReturnType<typeof setTimeout> | undefined;
    if (!standalone) {
      try {
        if (sessionStorage.getItem('cuboid_pwa_dismissed') !== '1') {
          timer = setTimeout(() => setShowBanner(true), 1400);
        }
      } catch {
        timer = setTimeout(() => setShowBanner(true), 1400);
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      if (timer) clearTimeout(timer);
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
        // cookie fallback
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

  const dismissBanner = useCallback(() => {
    setShowBanner(false);
    try {
      sessionStorage.setItem('cuboid_pwa_dismissed', '1');
    } catch {
      // ignore
    }
  }, []);

  const promptInstall = useCallback(async () => {
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setShowBanner(false);
        setShowInstallSheet(false);
      }
      setInstallEvent(null);
      return;
    }
    setShowBanner(false);
    setShowInstallSheet(true);
  }, [installEvent]);

  const openInstallModal = useCallback(() => {
    if (installEvent) {
      void promptInstall();
      return;
    }
    setShowInstallSheet(true);
  }, [installEvent, promptInstall]);

  const closeInstallModal = useCallback(() => setShowInstallSheet(false), []);

  const openConcierge = useCallback((seed?: string) => {
    setShowBanner(false);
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
        <div className="fixed top-16 lg:top-4 left-1/2 -translate-x-1/2 z-[75] flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#10182B]/95 border border-[#F5A524]/45 text-xs text-[#F5F8FF] shadow-lg backdrop-blur-xl">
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
              className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#5E8DFF]/20 text-[#5E8DFF] hover:bg-[#5E8DFF]/30 font-medium"
            >
              <RefreshCw className="w-3 h-3" />
              Sync
            </button>
          )}
        </div>
      )}

      {/* Bottom-First Install Cuboid PWA Prompt */}
      {showBanner && !isInstalled && !showInstallSheet && (
        <div
          className="fixed bottom-20 lg:bottom-6 right-3 left-3 lg:left-auto lg:w-96 z-[65] p-4 rounded-[22px] bg-[#0B1020]/95 border border-[#5E8DFF]/45 shadow-[0_14px_45px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4 text-[#5E8DFF]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F5F8FF]">Install Cuboid FX PWA</p>
                <p className="text-xs text-[#AAB7D1] mt-0.5 leading-snug">
                  1-tap home screen launch, offline quote drafts &amp; full-screen mobile trading.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#AAB7D1] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={promptInstall}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-xs font-semibold text-white hover:border-[#5E8DFF] transition-colors cursor-pointer"
            >
              {installEvent ? 'Install App Now' : 'Install to Home Screen'}
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white/[0.06] text-xs text-[#AAB7D1] hover:text-white cursor-pointer"
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* Install Instructions Modal / Bottom Sheet */}
      {showInstallSheet && (
        <div
          className="fixed inset-0 z-[85] bg-black/75 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Cuboid PWA"
          onClick={closeInstallModal}
        >
          <div
            className="w-full lg:max-w-md rounded-t-[28px] lg:rounded-[28px] bg-[#0B1020] border border-[#5E8DFF]/35 p-5 lg:p-6 space-y-4 shadow-2xl"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto lg:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-[#5E8DFF]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">Install Cuboid FX</h2>
                  <p className="text-xs text-[#AAB7D1]">
                    {isInstalled ? 'Installed standalone app' : 'Works offline on Android, iOS & Desktop'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeInstallModal}
                aria-label="Close install instructions"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#AAB7D1] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInstalled ? (
              <div className="p-3.5 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/30 flex items-center gap-2.5 text-xs text-[#17C964]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Cuboid FX is already running in standalone app mode.</span>
              </div>
            ) : installEvent ? (
              <button
                type="button"
                onClick={promptInstall}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-sm font-semibold text-white cursor-pointer"
              >
                Install Cuboid Now (1-Tap)
              </button>
            ) : (
              <div className="space-y-2.5 text-xs text-[#CBD5E1]">
                {isIos ? (
                  <>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
                      <Share className="w-4 h-4 text-[#5E8DFF] shrink-0" />
                      <span>
                        1. Tap the <strong>Share</strong> icon in Safari&apos;s bottom toolbar.
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
                      <PlusSquare className="w-4 h-4 text-[#17C964] shrink-0" />
                      <span>
                        2. Tap <strong>Add to Home Screen</strong>, then confirm <strong>Add</strong>.
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                      <strong>Android Chrome:</strong> Tap <strong>⋮</strong> (top-right menu) and tap{' '}
                      <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                      <strong>Desktop Chrome / Edge:</strong> Click the install icon in the right of your address bar.
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Site-Wide Floating Desktop Concierge Orb (OGAMI pattern) */}
      {!conciergeOpen && (
        <button
          type="button"
          onClick={() => openConcierge()}
          aria-label="Open Cuboid FX Interactive Concierge"
          className="hidden lg:inline-flex fixed bottom-6 right-6 z-[70] items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/60 shadow-[0_12px_36px_rgba(10,42,102,0.75)] text-white text-xs font-semibold hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#17C964] opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#17C964]" />
          </span>
          <MessageSquareText className="w-4 h-4 text-[#5E8DFF]" />
          <span>Ask Cuboid Desk</span>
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
