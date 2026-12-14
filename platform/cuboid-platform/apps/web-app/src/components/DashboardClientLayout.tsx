'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AppSidebar } from '@/components/AppSidebar';
import { MobileHeader } from '@/components/MobileHeader';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import {
  useAuthStore,
  selectIsAuthenticated,
  selectIsOnboardingComplete,
  selectUserRole,
  selectHighContrastFieldMode,
} from '@/features/auth';
import { isRouteAllowed, getRoleDefaultRedirect } from '@/config/rbac';
import type { UserRole } from '@/features/auth';

const isMockMode =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    document.cookie.includes('mock=true') ||
    document.cookie.includes('cuboid-demo-session'));

export function DashboardClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const isOnboardingComplete = useAuthStore(selectIsOnboardingComplete);
  const role = useAuthStore(selectUserRole);
  const highContrast = useAuthStore(selectHighContrastFieldMode);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/signin');
      return;
    }

    if (!isOnboardingComplete) {
      router.push('/welcome');
      return;
    }

    if (pathname && !isRouteAllowed(role as UserRole, pathname)) {
      const redirectTo = getRoleDefaultRedirect(role as UserRole);
      router.push(redirectTo);
    }
  }, [isAuthenticated, isOnboardingComplete, role, pathname, router]);

  if (!isAuthenticated || !isOnboardingComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#05070D]">
        <div className="w-8 h-8 border-2 border-[#5E8DFF] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className={`flex min-h-screen bg-[#05070D] ${highContrast ? 'field-contrast' : ''}`}>
      <AppSidebar />
      <MobileHeader />
      <main className="flex-1 w-full md:ml-64 pt-14 md:pt-0 pb-32 md:pb-8 relative min-w-0">
        {isMockMode && (
          <div className="hidden md:block absolute top-4 right-4 z-30">
            <div className="px-3 py-1.5 rounded-full bg-[#0B1020] border border-[#5E8DFF]/30 text-[10px] font-medium tracking-wider text-[#5E8DFF] uppercase">
              Nigerian Pilot Simulation
            </div>
          </div>
        )}
        {children}
      </main>
      <MobileBottomNav />
    </div>
  );
}
