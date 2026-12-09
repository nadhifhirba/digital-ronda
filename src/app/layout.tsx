import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Chivo, Chivo_Mono } from 'next/font/google';
import './globals.css';
import SiteNav from '@/components/site-nav';
import Clock from '@/components/clock';

const text = Chivo({
  subsets: ['latin'],
  weight: ['400', '500', '600', '900'],
  variable: '--font-chivo',
  display: 'swap',
});

const figures = Chivo_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-chivo-mono',
  display: 'swap',
});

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
    <html lang="id" className={`${text.variable} ${figures.variable}`}>
      <body>
        <a className="skip" href="#main">
          Lewati ke konten
        </a>
        <header className="bar">
          <div className="bar-inner">
            <Link href="/" className="wordmark" aria-label="Ronda, ke dasbor">
              <span className="kentongan" aria-hidden="true" />
              Ronda
            </Link>
            <SiteNav />
            <span className="bar-time">
              WIB <Clock />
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
            <p className="foot-sample">Ronda RW 08. Data di layar ini contoh dan hanya hidup di sesi ini.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
