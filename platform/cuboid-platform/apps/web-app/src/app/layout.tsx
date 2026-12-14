import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PwaProvider } from '@/components/pwa/PwaProvider';

export const metadata: Metadata = {
  title: 'Cuboid — Nigerian Digital FX Network',
  description:
    'Mobile-first FX workstation for licensed Nigerian BDCs and authorized brokers: chat-to-trade, WhatsApp quotes, non-custodial escrow, and CBN compliance.',
  applicationName: 'Cuboid FX',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Cuboid FX',
  },
  formatDetection: {
    telephone: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#05070D',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#05070D] text-[#F5F8FF]">
        <PwaProvider>{children}</PwaProvider>
      </body>
    </html>
  );
}
