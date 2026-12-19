import type { Metadata, Viewport } from 'next';
import '@/ui/tokens.css';
import '../globals.css';
import '@/ui/ui.css';
import { Shell } from '@/ui/Shell';

export const metadata: Metadata = {
  title: 'Echo',
  description: 'Real problems, confirmed by real people, turned into businesses.',
};

export const viewport: Viewport = { themeColor: '#000000', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
