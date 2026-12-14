import type { UserRole } from '@/features/auth';

export const ROLE_ROUTE_ACCESS: Record<UserRole, string[]> = {
  PUBLIC: ['/signin', '/signup', '/forgot-password', '/reset-password', '/verify'],
  USER: ['/app', '/trade', '/quotes', '/deals', '/nearest-bdc', '/wallets', '/transfer', '/escrow', '/beneficiaries', '/merchants', '/trust', '/notifications', '/support', '/settings', '/activity', '/dashboard'],
  BROKER: ['/trade', '/quotes', '/clients', '/deals', '/broker', '/nearest-bdc', '/escrow', '/beneficiaries', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  BDC_OPERATOR: ['/bdc', '/trade', '/quotes', '/deals', '/nearest-bdc', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  TREASURY: ['/treasury', '/bdc', '/trade', '/quotes', '/deals', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  COMPLIANCE: ['/bdc/compliance', '/ops', '/deals', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  ADMIN: ['/ops', '/ops/orchestration', '/ops/whatsapp', '/bdc', '/trade', '/quotes', '/deals', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  SUPER_ADMIN: ['/ops', '/bdc', '/broker', '/trade', '/quotes', '/clients', '/deals', '/treasury', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  REGULATOR: ['/bdc/compliance', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  MANAGER: ['/ops', '/bdc', '/deals', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  ANALYST: ['/treasury', '/broker/market', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
  PARTNER: ['/trade', '/quotes', '/clients', '/deals', '/broker', '/nearest-bdc', '/dashboard', '/trust', '/notifications', '/support', '/settings', '/activity'],
};

export const ROLE_DEFAULT_REDIRECT: Record<UserRole, string> = {
  PUBLIC: '/signin',
  USER: '/app',
  BROKER: '/trade',
  BDC_OPERATOR: '/bdc',
  TREASURY: '/treasury',
  COMPLIANCE: '/bdc/compliance',
  ADMIN: '/ops',
  SUPER_ADMIN: '/trade',
  REGULATOR: '/bdc/compliance',
  MANAGER: '/ops',
  ANALYST: '/treasury',
  PARTNER: '/trade',
};

export interface SidebarItem {
  icon: string;
  label: string;
  href: string;
  roles: UserRole[];
}

export const SIDEBAR_NAV_ITEMS: SidebarItem[] = [
  { icon: 'MessageSquare', label: 'Chat-to-Trade', href: '/trade', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'ADMIN', 'SUPER_ADMIN', 'PARTNER'] },
  { icon: 'Receipt', label: 'Quick Quotes', href: '/quotes', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'ADMIN', 'SUPER_ADMIN', 'PARTNER'] },
  { icon: 'Briefcase', label: 'Broker OS', href: '/broker', roles: ['BROKER', 'PARTNER'] },
  { icon: 'Users', label: 'Client CRM', href: '/clients', roles: ['BROKER', 'PARTNER'] },
  { icon: 'Building', label: 'BDC Desk OS', href: '/bdc', roles: ['BDC_OPERATOR', 'TREASURY', 'ADMIN'] },
  { icon: 'ShieldCheck', label: '24h & FXBT Compliance', href: '/bdc/compliance', roles: ['BDC_OPERATOR', 'COMPLIANCE', 'REGULATOR', 'ADMIN'] },
  { icon: 'MapPin', label: 'Licensed BDCs', href: '/nearest-bdc', roles: ['USER', 'BROKER', 'PARTNER', 'BDC_OPERATOR'] },
  { icon: 'HeartHandshake', label: 'Light Escrow', href: '/escrow', roles: ['USER', 'BROKER', 'BDC_OPERATOR'] },
  { icon: 'Building2', label: 'Treasury', href: '/treasury', roles: ['TREASURY', 'ANALYST'] },
  { icon: 'Smartphone', label: 'Customer App', href: '/app', roles: ['USER'] },
  { icon: 'Activity', label: 'Ops & WhatsApp', href: '/ops/whatsapp', roles: ['ADMIN', 'MANAGER'] },
  { icon: 'LineChart', label: 'Market Watch', href: '/broker/market', roles: ['BROKER', 'BDC_OPERATOR', 'TREASURY', 'ANALYST'] },
];

export const SIDEBAR_BOTTOM_ITEMS: SidebarItem[] = [
  { icon: 'Shield', label: 'Trust & Ladder', href: '/trust', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'COMPLIANCE', 'ADMIN', 'SUPER_ADMIN', 'REGULATOR', 'PARTNER'] },
  { icon: 'Bell', label: 'Notifications', href: '/notifications', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'COMPLIANCE', 'ADMIN', 'SUPER_ADMIN', 'REGULATOR', 'PARTNER'] },
  { icon: 'HelpCircle', label: 'Support', href: '/support', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'COMPLIANCE', 'ADMIN', 'SUPER_ADMIN', 'REGULATOR', 'PARTNER'] },
  { icon: 'Settings', label: 'Settings', href: '/settings', roles: ['USER', 'BROKER', 'BDC_OPERATOR', 'TREASURY', 'COMPLIANCE', 'ADMIN', 'SUPER_ADMIN', 'REGULATOR', 'PARTNER'] },
];

export function isRouteAllowed(role: UserRole, pathname: string): boolean {
  if (role === 'SUPER_ADMIN') return true;
  const allowedPrefixes = ROLE_ROUTE_ACCESS[role] ?? [];
  return allowedPrefixes.some((prefix) => pathname.startsWith(prefix));
}

export function getRoleDefaultRedirect(role: UserRole): string {
  return ROLE_DEFAULT_REDIRECT[role] ?? '/trade';
}

export function getSidebarItemsForRole(role: UserRole): {
  nav: SidebarItem[];
  bottom: SidebarItem[];
} {
  if (role === 'SUPER_ADMIN') {
    return {
      nav: SIDEBAR_NAV_ITEMS,
      bottom: SIDEBAR_BOTTOM_ITEMS,
    };
  }

  return {
    nav: SIDEBAR_NAV_ITEMS.filter((item) => item.roles.includes(role)),
    bottom: SIDEBAR_BOTTOM_ITEMS.filter((item) => item.roles.includes(role)),
  };
}
