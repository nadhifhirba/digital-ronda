import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Barlow_Condensed, Hanken_Grotesk, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import SiteNav from '@/components/site-nav';
import Clock from '@/components/clock';

const display = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-barlow',
  display: 'swap',
});

const text = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-hanken',
  display: 'swap',
});

const figures = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Digital Ronda, jadwal dan laporan ronda RW 08',
  description:
    'Jadwal ronda, peta pos, dan laporan warga RW 08 dalam satu layar malam. Data contoh tersimpan di peramban.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b0e0c',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable} ${figures.variable}`}>
      <body>
        <a className="skip" href="#main">
          Lewati ke konten
        </a>
        <header className="bar">
          <div className="bar-inner">
            <Link href="/" className="wordmark" aria-label="Digital Ronda, ke dasbor">
              Digital Ronda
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
            <p>Digital Ronda, RW 08. Data contoh, hanya di sesi ini.</p>
            <p>
              Darurat nyata: <a href="tel:110">110</a> atau <a href="tel:112">112</a>.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
