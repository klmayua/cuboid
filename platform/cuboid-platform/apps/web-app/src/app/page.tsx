'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore, selectIsAuthenticated, selectUserRole } from '@/features/auth';
import { getRoleDefaultRedirect } from '@/config/rbac';
import type { UserRole } from '@/features/auth';

export default function RootAuthRedirect() {
  const router = useRouter();
  const isAuthenticated = useAuthStore(selectIsAuthenticated);
  const role = useAuthStore(selectUserRole);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(getRoleDefaultRedirect(role as UserRole));
    } else {
      router.replace('/signin');
    }
  }, [isAuthenticated, role, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#05070D]">
      <div className="w-8 h-8 border-2 border-[#5E8DFF] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
