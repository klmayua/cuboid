import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cuboid — Nigerian Digital FX Network',
    short_name: 'Cuboid',
    description:
      'Mobile-first FX workstation for licensed Nigerian BDCs and authorized brokers: chat-to-trade, WhatsApp quotes, non-custodial escrow, and CBN compliance.',
    start_url: '/trade',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#05070D',
    theme_color: '#05070D',
    categories: ['finance', 'business', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Chat-to-Trade',
        short_name: 'Trade',
        description: 'Request FX from CBN-licensed BDCs',
        url: '/trade',
      },
      {
        name: 'Quick Quote',
        short_name: 'Quote',
        description: 'Generate a WhatsApp FX quote card',
        url: '/quotes',
      },
      {
        name: 'Client CRM',
        short_name: 'Clients',
        description: 'Manage customer requests and follow-ups',
        url: '/clients',
      },
      {
        name: 'BDC Tower',
        short_name: 'BDC',
        description: '24h NFEM stock & compliance export',
        url: '/bdc',
      },
    ],
  };
}
