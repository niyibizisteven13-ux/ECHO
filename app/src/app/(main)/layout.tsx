import type { Metadata, Viewport } from 'next';
import '@/ui/tokens.css';
import '../globals.css';
import '@/ui/ui.css';
import { Shell } from '@/ui/Shell';

export const metadata: Metadata = {
  title: 'Tornship',
  description: 'Real problems, confirmed by real people, turned into businesses.',
  applicationName: 'Tornship',
  appleWebApp: { capable: true, title: 'Tornship', statusBarStyle: 'black' },
  icons: { icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192' }], apple: '/icons/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: '#000000', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
