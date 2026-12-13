import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Sedang offline · Ronda' };

export default function OfflinePage() {
  return (
    <main style={{ padding: '32px 20px', maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.6rem', margin: '0 0 12px' }}>Kamu sedang offline</h1>
      <p style={{ margin: '0 0 20px', lineHeight: 1.5 }}>
        Ronda tidak bisa memuat data baru tanpa sinyal. Isian yang sudah tersimpan di ponsel ini tetap bisa dibuka.
        Halaman ini penuh lagi begitu koneksi kembali.
      </p>
      <Link href="/" style={{ textDecoration: 'underline' }}>
        Coba muat ulang
      </Link>
    </main>
  );
}
