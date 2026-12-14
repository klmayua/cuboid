'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Download, WifiOff, RefreshCw, X, Share, PlusSquare, Smartphone, CheckCircle2 } from 'lucide-react';
import { flushOfflineDrafts, listOfflineDrafts } from '@/lib/offline-queue';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaContextValue {
  isOnline: boolean;
  queuedCount: number;
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  promptInstall: () => Promise<void>;
  openInstallModal: () => void;
  closeInstallModal: () => void;
  syncNow: () => Promise<void>;
  refreshQueueCount: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  isOnline: true,
  queuedCount: 0,
  canInstall: false,
  isInstalled: false,
  isIos: false,
  promptInstall: async () => {},
  openInstallModal: () => {},
  closeInstallModal: () => {},
  syncNow: async () => {},
  refreshQueueCount: async () => {},
});

export function usePwa() {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [queuedCount, setQueuedCount] = useState(0);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showInstallSheet, setShowInstallSheet] = useState(false);
  const [installFeedback, setInstallFeedback] = useState<string | null>(null);

  const refreshQueueCount = useCallback(async () => {
    const items = await listOfflineDrafts();
    setQueuedCount(items.length);
  }, []);

  const syncNow = useCallback(async () => {
    const res = await flushOfflineDrafts();
    setQueuedCount(res.remaining);
  }, []);

  useEffect(() => {
    setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
    refreshQueueCount();

    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIos(iosDevice);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
      setShowBanner(false);
      setShowInstallSheet(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    if (!standalone) {
      const dismissed = sessionStorage.getItem('cuboid_pwa_dismissed') === '1';
      if (!dismissed) {
        fallbackTimer = setTimeout(() => {
          setShowBanner(true);
        }, 1200);
      }
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, [refreshQueueCount, syncNow]);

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

  const closeInstallModal = useCallback(() => {
    setShowInstallSheet(false);
    setInstallFeedback(null);
  }, []);

  return (
    <PwaContext.Provider
      value={{
        isOnline,
        queuedCount,
        canInstall: !isInstalled,
        isInstalled,
        isIos,
        promptInstall,
        openInstallModal,
        closeInstallModal,
        syncNow,
        refreshQueueCount,
      }}
    >
      {children}

      {/* Offline / Pending Drafts Pill */}
      {(!isOnline || queuedCount > 0) && (
        <div className="fixed top-16 md:top-4 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#10182B]/95 border border-[#F5A524]/40 text-xs text-[#F5F8FF] shadow-lg backdrop-blur-xl">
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

      {/* Bottom-First Auto Install Prompt Banner */}
      {showBanner && !isInstalled && !showInstallSheet && (
        <div
          className="fixed bottom-20 md:bottom-6 right-3 left-3 md:left-auto md:w-88 z-[65] p-3.5 rounded-[22px] bg-[#0B1020]/95 border border-[#5E8DFF]/40 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 flex items-center justify-center shrink-0">
                <Download className="w-4 h-4 text-[#5E8DFF]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F5F8FF]">Install Cuboid FX</p>
                <p className="text-xs text-[#AAB7D1] mt-0.5 leading-snug">
                  Add to your home screen for instant quotes, offline drafts &amp; full-screen trading.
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
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/45 text-xs font-semibold text-white hover:border-[#5E8DFF] transition-colors cursor-pointer"
            >
              {installEvent ? 'Install App (1-Tap)' : 'How to Install App'}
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

      {/* Install Instructions Bottom Sheet (iOS / Fallback / Desktop) */}
      {showInstallSheet && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Cuboid PWA"
          onClick={closeInstallModal}
        >
          <div
            className="w-full md:max-w-md rounded-t-[28px] md:rounded-[28px] bg-[#0B1020] border border-[#5E8DFF]/30 p-5 md:p-6 space-y-4 shadow-2xl"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto md:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/40 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-[#5E8DFF]" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">Install Cuboid PWA</h2>
                  <p className="text-xs text-[#AAB7D1]">
                    {isInstalled ? 'Already installed on this device' : 'Works offline on Android, iOS & Desktop'}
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
                <span>Cuboid is running as an installed standalone app.</span>
              </div>
            ) : installEvent ? (
              <button
                type="button"
                onClick={promptInstall}
                className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#0A2A66] to-[#123E91] border border-[#5E8DFF]/50 text-sm font-semibold text-white cursor-pointer"
              >
                Install Cuboid Now
              </button>
            ) : (
              <div className="space-y-2.5 text-xs text-[#CBD5E1]">
                {isIos ? (
                  <>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
                      <Share className="w-4 h-4 text-[#5E8DFF] shrink-0" />
                      <span>
                        1. Tap the <strong>Share</strong> icon in Safari&apos;s bottom bar.
                      </span>
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center gap-3">
                      <PlusSquare className="w-4 h-4 text-[#17C964] shrink-0" />
                      <span>
                        2. Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                      <strong>Chrome / Android:</strong> Tap the browser menu (<strong>⋮</strong>) and choose{' '}
                      <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
                      <strong>Desktop Chrome / Edge:</strong> Click the install icon in the right side of the address bar.
                    </div>
                    <p className="text-[11px] text-[#7183A6]">
                      Note: On a mobile phone outside localhost, the URL must be served over <strong>HTTPS</strong> to trigger native 1-tap install.
                    </p>
                  </>
                )}
              </div>
            )}

            {installFeedback && (
              <p className="text-xs text-[#17C964]">{installFeedback}</p>
            )}
          </div>
        </div>
      )}
    </PwaContext.Provider>
  );
}
