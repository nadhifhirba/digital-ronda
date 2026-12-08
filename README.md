# DIGITAL_RONDA

Kentongan modern untuk lingkungan RT/RW. Satu tempat untuk jadwal ronda, laporan warga, dan tombol
darurat yang bisa ditekan dari ponsel.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm start
```

## Route

- `/` status siaga, tombol darurat 30 detik, ringkasan patroli dan laporan.
- `/patroli` mulai dan akhiri ronda, lihat log per regu.
- `/lapor` formulir laporan warga (keamanan, kebakaran, kecelakaan, lainnya).
- `/komunitas` feed laporan, pengumuman, dan daftar anggota.

## Status

Prototipe portofolio. Semua data contoh hidup di `src/lib/store.ts` dan hanya bertahan di memori
peramban; tombol darurat tidak menghubungi layanan darurat sungguhan dan tidak mengirim notifikasi
ke siapa pun. Jangan pakai untuk keadaan darurat nyata.

Aksesibilitas: satu `h1` di kepala halaman, landmark `main`/`nav`, tautan lompat ke konten,
`:focus-visible` di semua kontrol, status darurat diumumkan lewat `aria-live`, dan animasi berhenti
saat `prefers-reduced-motion` aktif.
