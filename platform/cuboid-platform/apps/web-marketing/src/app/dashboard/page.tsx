'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCuboidOs } from '@/components/os/CuboidOsProvider';

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { user } = useCuboidOs();

  useEffect(() => {
    router.replace(user.redirectTo || '/app/trade');
  }, [router, user.redirectTo]);

  return (
    <main className="min-h-screen bg-[#05070D] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#5E8DFF] border-t-transparent rounded-full animate-spin" />
    </main>
  );
}
