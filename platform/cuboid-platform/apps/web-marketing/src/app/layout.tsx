import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ScrollToTop } from '@/components/ScrollToTop';
import { CuboidOsProvider } from '@/components/os/CuboidOsProvider';

export const metadata: Metadata = {
  title: 'Cuboid FX | Nigerian BDC & Broker OS',
  description:
    'CBN-aligned Nigerian FX network for Tier 1 and Tier 2 licensed BDCs, authorized field brokers, Light Escrow NIP verification, 24h NFEM stock clocks, and QR digital receipts.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Cuboid FX',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#05070D',
};

const EARLY_PWA_CAPTURE_SCRIPT = `
(function(){
  try {
    window.__cuboidDeferredPrompt = null;
    window.addEventListener('beforeinstallprompt', function(e) {
      e.preventDefault();
      window.__cuboidDeferredPrompt = e;
      window.dispatchEvent(new CustomEvent('cuboid:install-ready'));
    });
  } catch(err) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_PWA_CAPTURE_SCRIPT }} />
      </head>
      <body className="antialiased bg-[#05070D] text-[#F5F8FF]">
        <CuboidOsProvider>
          <ScrollToTop />
          {children}
        </CuboidOsProvider>
      </body>
    </html>
  );
}
