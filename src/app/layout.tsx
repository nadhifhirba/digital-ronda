import type { Metadata, Viewport } from 'next';
import { SwRegister } from '@/components/sw-register';
import type { ReactNode } from 'react';
import Link from 'next/link';
import '@fontsource/chivo/latin-400.css';
import '@fontsource/chivo/latin-600.css';
import '@fontsource/chivo/latin-900.css';
import '@fontsource/chivo-mono/latin-400.css';
import '@fontsource/chivo-mono/latin-500.css';
import './globals.css';
import SiteNav from '@/components/site-nav';
import Clock from '@/components/clock';
import StoreSync from '@/components/store-sync';

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: 'Ronda', statusBarStyle: 'black' },
  icons: { apple: '/icons/apple-touch-icon.png' },
  title: 'Ronda, jadwal dan laporan ronda RW 08',
  description:
    'Jadwal ronda, peta pos, dan laporan warga RW 08 dalam satu layar malam. Data contoh tersimpan di peramban.',
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0c10',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <SwRegister />
        <StoreSync />
        <a className="skip" href="#main">
          Lewati ke konten
        </a>
        <header className="bar">
          <div className="bar-inner">
            <Link href="/" className="wordmark" aria-label="Ronda, ke peta">
              <svg className="mark" viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
                <path className="mark-beam" d="M18 20 L40 6 L40 34 Z" />
                <rect className="mark-log" x="4" y="7" width="15" height="26" rx="7.5" />
                <rect className="mark-slit" x="9.5" y="12" width="4" height="16" rx="2" />
                <circle className="mark-lamp" cx="18" cy="20" r="2.6" />
              </svg>
              Ronda
            </Link>
            <SiteNav />
            <span className="bar-time">
              <Clock />
            </span>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer className="foot">
          <div className="foot-inner">
            <p className="foot-emergency">
              Kejadian nyata? Telepon <a href="tel:110">110</a> atau <a href="tel:112">112</a>
            </p>
            <p className="foot-sample">Ronda RW 08. Laporan dan patroli tersimpan di peramban ini.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
