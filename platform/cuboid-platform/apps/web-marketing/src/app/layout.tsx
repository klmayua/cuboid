import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ScrollToTop } from '@/components/ScrollToTop';
import { CuboidOsProvider } from '@/components/os/CuboidOsProvider';

export const metadata: Metadata = {
  title: 'CUBOID FX — Nigerian BDC & Broker Operating System',
  description:
    'CBN-aligned Nigerian FX network for Tier-1/Tier-2 licensed BDCs, authorized field brokers, Light Escrow NIP verification, 24h NFEM stock clocks, and QR digital receipts.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Cuboid FX',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#05070D',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#05070D] text-[#F5F8FF]">
        <CuboidOsProvider>
          <ScrollToTop />
          {children}
        </CuboidOsProvider>
      </body>
    </html>
  );
}
