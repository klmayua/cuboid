import { useAuthStore } from '@/features/auth';
import type { User, UserRole, AuthTokens } from '@/features/auth';
import { DEMO_USERS, type DemoUser } from '@/lib/demo-users';

export function performDemoLogin(demoUser: DemoUser): void {
  const store = useAuthStore.getState();

  const user: User = {
    id: demoUser.id,
    orgId: demoUser.orgId,
    email: demoUser.email,
    phone: demoUser.phone,
    firstName: 'Demo',
    lastName: demoUser.title,
    role: demoUser.role,
    kycStatus: 'verified',
    onboardingComplete: true,
    complianceRung: demoUser.complianceRung,
    state: demoUser.state,
    partnerBdcId: demoUser.partnerBdcId,
    partnerBdcName: demoUser.partnerBdcName,
    bdcLicenseNumber: demoUser.bdcLicenseNumber,
    bdcTier: demoUser.bdcTier,
    dailyLimitUsd: demoUser.dailyLimitUsd,
  };

  const tokens: AuthTokens = {
    accessToken: `demo-access-${Date.now()}`,
    refreshToken: `demo-refresh-${Date.now()}`,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  };

  store.login(user, tokens);

  if (typeof document !== 'undefined') {
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toUTCString();
    document.cookie = `cuboid-demo-session=true; path=/; expires=${expires}; SameSite=Lax`;
  }
}

export function switchDemoPersona(target: DemoUser | UserRole): string {
  const demoUser =
    typeof target === 'string'
      ? DEMO_USERS.find((u) => u.role === target) ?? DEMO_USERS[0]
      : target;

  performDemoLogin(demoUser);
  return demoUser.redirectTo;
}
