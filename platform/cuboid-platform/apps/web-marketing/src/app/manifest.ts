import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cuboid FX — Nigerian BDC & Broker OS',
    short_name: 'Cuboid FX',
    description:
      'CBN-aligned Nigerian FX network for licensed Tier-1/Tier-2 BDCs, authorized field brokers, Light Escrow NIP verification, and QR digital receipts.',
    start_url: '/app/trade',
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
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
