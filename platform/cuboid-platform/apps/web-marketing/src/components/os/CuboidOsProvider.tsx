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
  MoreVertical,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { DEMO_PERSONAS } from '@/lib/engine/nigerian-fx';
import type { DemoPersona, UserRole } from '@/lib/engine/types';
import { flushOfflineDrafts, listOfflineDrafts } from '@/lib/offline-queue';
import { CuboidLogo } from '@/components/CuboidLogo';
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
  isAndroid: boolean;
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
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIosNonSafari, setIsIosNonSafari] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const [showInstallSheet, setShowInstallSheet] = useState(false);
  const [installTab, setInstallTab] = useState<'android' | 'iphone'>('android');
  const [bannerMinimized, setBannerMinimized] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [hydrated, setHydrated] = useState(false);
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
    setHydrated(true);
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
      // Only minimize within the active session if user tapped collapse; never permanently hide across visits
      if (sessionStorage.getItem('cuboid_install_minimized') === '1') {
        setBannerMinimized(true);
      }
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
    const iosDetected =
      (/iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    const androidDetected = /Android/i.test(ua);
    const nonSafariOnIos =
      iosDetected && /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp/i.test(ua);
    const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line|MicroMessenger|wv\)/i.test(ua);

    setIsIos(iosDetected);
    setIsAndroid(androidDetected);
    setIsIosNonSafari(nonSafariOnIos);
    setIsInAppBrowser(inApp);
    setInstallTab(iosDetected ? 'iphone' : 'android');

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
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
      setShowInstallSheet(false);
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
    setInstallTab(isIos ? 'iphone' : 'android');
    setShowInstallSheet(true);
  }, [installEvent, isIos]);

  const openInstallModal = useCallback(() => {
    setInstallTab(isIos ? 'iphone' : 'android');
    setShowInstallSheet(true);
  }, [isIos]);

  const closeInstallModal = useCallback(() => setShowInstallSheet(false), []);

  const minimizeBanner = useCallback(() => {
    setBannerMinimized(true);
    try {
      sessionStorage.setItem('cuboid_install_minimized', '1');
    } catch {
      // ignore
    }
  }, []);

  const handleCopySiteUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText('https://cuboid.farawa.co');
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // ignore
    }
  }, []);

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
        isAndroid,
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

      {/* PERSISTENT PWA INSTALL BAR (Android 1-Tap Download + iPhone Add to Home Screen Guide) */}
      {hydrated && !isInstalled && !conciergeOpen && !showInstallSheet && (
        bannerMinimized ? (
          <button
            type="button"
            onClick={() => {
              if (installEvent && !isIos) {
                void promptInstall();
              } else {
                openInstallModal();
              }
            }}
            aria-label={isIos ? 'Add Cuboid FX to iPhone Home Screen' : 'Install Cuboid FX App'}
            className="fixed bottom-[86px] left-3 lg:bottom-7 lg:left-7 z-[68] inline-flex items-center gap-2 pl-2.5 pr-3.5 py-2 rounded-full bg-[#0B152B]/95 border border-[#60A5FA]/55 shadow-[0_10px_30px_rgba(10,42,102,0.75)] text-white text-xs font-semibold backdrop-blur-xl hover:border-[#60A5FA] cursor-pointer"
          >
            <CuboidLogo width={22} height={22} />
            <span>{isIos ? 'Add to iPhone' : 'Install App'}</span>
            <Download className="w-3.5 h-3.5 text-[#60A5FA]" />
          </button>
        ) : (
          <div
            role="region"
            aria-label="Install Cuboid FX App"
            className="fixed bottom-[84px] left-3 right-3 lg:bottom-7 lg:left-7 lg:right-auto lg:w-[376px] z-[68] rounded-2xl bg-[#0B152B]/96 border border-[#60A5FA]/45 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl p-3 flex items-center gap-3"
          >
            <CuboidLogo width={38} height={38} className="shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white leading-tight truncate">
                {isIos ? 'Add Cuboid FX to iPhone' : 'Install Cuboid FX App'}
              </p>
              <p className="text-[11px] text-[#B8C7E0] leading-snug truncate mt-0.5">
                {isIos
                  ? 'Tap Share then Add to Home Screen'
                  : installEvent
                  ? '1-tap Android download · Works offline'
                  : 'Fast mobile app · Works offline · Free'}
              </p>
            </div>
            <button
              type="button"
              disabled={installing}
              onClick={() => {
                if (installEvent && !isIos) {
                  void promptInstall();
                } else {
                  openInstallModal();
                }
              }}
              className="shrink-0 min-h-[38px] px-3.5 rounded-xl bg-gradient-to-r from-[#123B82] to-[#1D4ED8] border border-[#60A5FA]/60 text-xs font-semibold text-white inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer disabled:opacity-60"
            >
              {installing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isIos ? (
                <Share className="w-3.5 h-3.5 text-[#DBEAFE]" />
              ) : (
                <Download className="w-3.5 h-3.5 text-[#DBEAFE]" />
              )}
              <span>{isIos ? 'How to Add' : installEvent ? 'Download' : 'Install'}</span>
            </button>
            <button
              type="button"
              onClick={minimizeBanner}
              aria-label="Minimize install bar"
              className="shrink-0 w-7 h-7 rounded-lg bg-white/[0.06] flex items-center justify-center text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      )}

      {/* Optimized Frictionless Install Bottom Sheet (Android + iPhone Tabs) */}
      {showInstallSheet && (
        <div
          className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Install Cuboid FX App"
          onClick={closeInstallModal}
        >
          <div
            className="w-full lg:max-w-md rounded-t-[30px] lg:rounded-[30px] bg-[#0B1020] border border-white/[0.14] p-6 lg:p-7 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{ paddingBottom: 'calc(1.75rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto lg:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CuboidLogo width={54} height={54} className="shrink-0" />
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">Install Cuboid FX</h2>
                  <p className="text-xs text-[#AAB7D1] mt-1">
                    Home screen PWA · Under 2 MB · Free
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
                    <Icon className="w-4 h-4 text-[#60A5FA]" />
                    <span className="text-[11px] font-medium text-[#CBD5E1]">{b.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Platform Switcher Tabs (Android vs iPhone) */}
            {!isInstalled && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#05070D] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setInstallTab('android')}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    installTab === 'android'
                      ? 'bg-[#123B82] text-white border border-[#60A5FA]/50'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setInstallTab('iphone')}
                  className={`min-h-[38px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    installTab === 'iphone'
                      ? 'bg-[#123B82] text-white border border-[#60A5FA]/50'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Share className="w-3.5 h-3.5" />
                  iPhone / iPad
                </button>
              </div>
            )}

            {isInstalled ? (
              <div className="p-4 rounded-2xl bg-[#17C964]/10 border border-[#17C964]/35 flex items-center gap-3 text-xs text-[#17C964]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Cuboid FX is already installed on this device.</span>
              </div>
            ) : installTab === 'android' ? (
              <div className="space-y-3">
                {installEvent ? (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={installing}
                      onClick={promptInstall}
                      className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#123B82] to-[#1D4ED8] border border-[#60A5FA]/60 text-sm font-semibold text-white flex items-center justify-center gap-2 hover:brightness-110 cursor-pointer disabled:opacity-60"
                    >
                      {installing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 text-[#DBEAFE]" />
                      )}
                      {installing ? 'Opening Android Installer...' : 'Download & Install Cuboid FX'}
                    </button>
                    <p className="text-[11px] text-center text-[#94A3B8]">
                      Opens Android&apos;s native secure install prompt. Zero Play Store wait.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 text-xs text-[#CBD5E1]">
                    {isInAppBrowser && (
                      <div className="p-3 rounded-2xl bg-[#123B82]/30 border border-[#60A5FA]/45 flex items-start gap-2.5">
                        <ExternalLink className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                        <span>
                          Inside WhatsApp or Instagram? Tap <strong>⋮</strong> top-right and choose{' '}
                          <strong>Open in Chrome</strong> first.
                        </span>
                      </div>
                    )}
                    <p className="font-semibold text-white">Install on Android (2 taps):</p>
                    <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#123B82]/60 text-[#93C5FD] flex items-center justify-center shrink-0">
                        <MoreVertical className="w-4 h-4" />
                      </span>
                      <span>
                        1. Tap the <strong>3-dot menu (⋮)</strong> at the top-right corner of Chrome.
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-[#123B82]/60 text-[#93C5FD] flex items-center justify-center shrink-0">
                        <Download className="w-4 h-4" />
                      </span>
                      <span>
                        2. Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>), then tap{' '}
                        <strong>Install</strong>.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-[#CBD5E1]">
                {isIosNonSafari && (
                  <div className="p-3.5 rounded-2xl bg-[#123B82]/35 border border-[#60A5FA]/50 space-y-2">
                    <p className="text-white font-semibold">Open in Safari first:</p>
                    <p className="text-[#CBD5E1]">
                      Apple only allows Home Screen apps to be added from <strong>Safari</strong>. Copy this link and
                      open it in Safari.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopySiteUrl()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUrl ? 'Copied cuboid.farawa.co' : 'Copy cuboid.farawa.co'}
                    </button>
                  </div>
                )}

                <p className="font-semibold text-white">Add Cuboid FX as an App on iPhone (3 taps):</p>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#123B82]/60 text-[#93C5FD] flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. In <strong>Safari</strong>, tap the <strong>Share</strong> icon at the bottom center of your
                    screen.
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#123B82]/60 text-[#93C5FD] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. Scroll down the menu and tap <strong>Add to Home Screen</strong>.
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#05070D] border border-white/[0.08] flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-[#123B82]/60 text-[#93C5FD] flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <span>
                    3. Tap <strong>Add</strong> in the top-right corner. Cuboid FX now opens full-screen from your Home
                    Screen.
                  </span>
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
