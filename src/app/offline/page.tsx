import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Sedang offline · Ronda' };

export default function OfflinePage() {
  return (
    <div className="offline-page">
      <h1>Kamu sedang offline</h1>
      <p>
        Ronda butuh sinyal untuk memuat data baru. Halaman yang sudah pernah kamu buka di ponsel ini masih bisa
        dilihat.
      </p>
      <a className="offline-retry" href="/">
        Coba lagi
      </a>
    </div>
  );
}
