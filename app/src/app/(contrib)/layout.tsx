import type { Metadata, Viewport } from 'next';
import './contrib.css';

export const metadata: Metadata = {
  title: 'Tornship Contributors',
  description: 'Use your skills on real problems. Build a verified profile and a record of outcomes.',
};
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1 };

export default function ContribRoot({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="c-body">{children}</body>
    </html>
  );
}
