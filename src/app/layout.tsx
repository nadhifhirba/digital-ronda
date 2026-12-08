import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Rajdhani, Share_Tech_Mono } from 'next/font/google';
import './globals.css';
import SiteNav from '@/components/site-nav';

const rajdhani = Rajdhani({
  subsets: ['latin'], weight: ['400', '500', '600', '700'],
  variable: '--font-rajdhani', display: 'swap',
});

const shareTech = Share_Tech_Mono({
  subsets: ['latin'], weight: ['400'],
  variable: '--font-share-tech', display: 'swap',
});

export const metadata: Metadata = {
  title: 'DIGITAL_RONDA — Sistem Keamanan Lingkungan',
  description: 'Kentongan modern: jadwal ronda, laporan warga, dan tombol darurat untuk lingkungan RT/RW.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#060E08',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className="dark" suppressHydrationWarning>
      <body className={`${rajdhani.variable} ${shareTech.variable}`}>
        <a className="skip-link" href="#main">Lewati ke konten utama</a>
        <div className="radar-bg min-h-screen">
          <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-3 py-3 sm:px-5 sm:py-4">
            <header className="sticky top-2 z-40 mb-5 flex flex-col gap-3 rounded-lg border border-[#22C55E]/10 bg-[#0F2414]/95 px-4 py-3 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
              <Link href="/" className="flex items-center gap-3" aria-label="DIGITAL_RONDA, ke dasbor">
                <span aria-hidden="true" className="glyph-box">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l7 3v5.5c0 4.2-2.9 7.5-7 9.5-4.1-2-7-5.3-7-9.5V6l7-3Z" />
                    <path d="M9.5 12l1.8 1.8L15 10" />
                  </svg>
                </span>
                <span>
                  <h1 className="text-sm font-bold uppercase tracking-[0.2em] text-[#E2E8F0]" style={{ fontFamily: 'var(--font-rajdhani)' }}>
                    DIGITAL<span className="text-[#22C55E]">_RONDA</span>
                  </h1>
                  <span className="block text-[9px] uppercase tracking-[0.25em] text-[#64748B]">Sistem keamanan warga</span>
                </span>
              </Link>
              <SiteNav />
            </header>
            <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
