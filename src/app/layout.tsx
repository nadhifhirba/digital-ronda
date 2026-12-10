import type { Metadata, Viewport } from 'next';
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

export const metadata: Metadata = {
  title: 'Ronda, jadwal dan laporan ronda RW 08',
  description:
    'Jadwal ronda, peta pos, dan laporan warga RW 08 dalam satu layar malam. Data contoh tersimpan di peramban.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0c10',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <a className="skip" href="#main">
          Lewati ke konten
        </a>
        <header className="bar">
          <div className="bar-inner">
            <Link href="/" className="wordmark" aria-label="Ronda, ke peta">
              <span className="kentongan" aria-hidden="true" />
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
              Darurat nyata: <a href="tel:110">110</a> atau <a href="tel:112">112</a>
            </p>
          </div>
          <div className="foot-inner foot-sample">
            <p>Ronda RW 08. Semua data di layar ini contoh dan hanya hidup di sesi ini.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
