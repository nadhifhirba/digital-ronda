'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import PostPicker from '@/components/post-picker';
import ReportFeed from '@/components/report-feed';
import { jadwalRingkas, members, sortReports, useDigitalRondaStore, type ReportStatus } from '@/lib/store';

const announcements = [
  {
    id: 'an-1',
    title: 'Jadwal pos malam diperbarui',
    text: jadwalRingkas(),
  },
  {
    id: 'an-2',
    title: 'Senter cadangan dan peluit sudah tersedia',
    text: 'Peralatan disimpan di loker pos utama supaya mudah diambil saat pergantian giliran.',
  },
  {
    id: 'an-3',
    title: 'Lampu teras menyala sampai pukul 05.00',
    text: 'Warga diminta menyalakan lampu teras dan menutup akses gang setelah lewat pukul 22.00.',
  },
];

export default function KomunitasPage() {
  const reports = useDigitalRondaStore((state) => state.reports);
  const setReportStatus = useDigitalRondaStore((state) => state.setReportStatus);
  const [undo, setUndo] = useState<{ id: string; from: ReportStatus; text: string; at: number } | null>(null);

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 8000);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const recent = useMemo(() => sortReports(reports).slice(0, 4), [reports]);

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Laporan dan pengumuman warga</h1>
        <p className="lede">Laporan tetangga, info pos, dan siapa yang berjaga malam ini.</p>
        <Link href="/lapor" className="btn btn-primary">
          Buat laporan
        </Link>
      </section>

      <div className="comm-grid">
        <section>
          <div className="section-head">
            <h2>Laporan warga</h2>
            <span className="note">{reports.length} laporan di feed, yang belum ditangani di atas</span>
          </div>
          <ReportFeed
            reports={recent}
            onAdvance={(report, to) => {
              setReportStatus(report.id, to);
              setUndo({
                id: report.id,
                from: report.status,
                at: Date.now(),
                text:
                  to === 'selesai'
                    ? `${report.location} ditandai selesai, pindah ke grup Sudah selesai.`
                    : `${report.location} ditandai ditangani, pindah ke grup Sedang diproses.`,
              });
            }}
          />
          <div className="toast-slot" role="status" aria-live="polite">
            {undo ? (
              <div className="toast" key={undo.at}>
                <p className="toast-text">{undo.text}</p>
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  onClick={() => {
                    setReportStatus(undo.id, undo.from);
                    setUndo(null);
                  }}
                >
                  Batalkan
                </button>
              </div>
            ) : null}
          </div>
        </section>

        <section>
          <PostPicker
            label="Peta blok RW 08 dengan lima pos ronda"
            hint="Ketuk pos untuk melihat siapa yang terakhir mengecek."
          />
          <div className="section-head">
            <h2>Info dari pos</h2>
          </div>
          <div className="announce">
            {announcements.map((item) => (
              <article key={item.id} className="announce-item">
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Warga yang berjaga</h2>
          <span className="note">{members.length} orang di jadwal malam</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Nama</th>
              <th scope="col" className="hide-sm">
                Peran
              </th>
              <th scope="col" className="col-num">
                Giliran
              </th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id}>
                <td>{member.name}</td>
                <td className="hide-sm">{member.role}</td>
                <td className="col-num">{member.shift}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
