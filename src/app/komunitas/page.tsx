'use client';

import { useMemo } from 'react';
import PostPicker from '@/components/post-picker';
import { members, useDigitalRondaStore } from '@/lib/store';
import { formatAgo } from '@/lib/format';

const announcements = [
  {
    id: 'an-1',
    title: 'Jadwal pos malam diperbarui',
    text: 'Regu 1 bertugas pukul 21.00, regu 2 pukul 23.00, dan regu 3 pukul 01.00.',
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

const label: Record<string, string> = {
  keamanan: 'Keamanan',
  kebakaran: 'Kebakaran',
  kecelakaan: 'Kecelakaan',
  lainnya: 'Lainnya',
};

const stateClass: Record<string, string> = {
  baru: 'state state-new',
  diproses: 'state state-progress',
  selesai: 'state state-closed',
};

const stateLabel: Record<string, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  selesai: 'Selesai',
};

export default function KomunitasPage() {
  const reports = useDigitalRondaStore((state) => state.reports);

  const recent = useMemo(
    () =>
      [...reports]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 4),
    [reports],
  );

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Laporan dan pengumuman warga</h1>
        <p className="lede">
          Laporan tetangga, info pos, dan siapa yang berjaga malam ini.
        </p>
      </section>

      <div className="comm-grid">
        <section>
          <div className="section-head">
            <h2>Laporan warga</h2>
            <span className="note">{reports.length} laporan di feed</span>
          </div>
          <ol className="feed">
            {recent.map((report) => (
              <li key={report.id} className="feed-row">
                <span className="feed-time" suppressHydrationWarning>{formatAgo(report.timestamp)}</span>
                <div>
                  <p className="feed-title">{report.description}</p>
                  <p className="feed-sub">
                    {label[report.type]}, {report.location}, oleh {report.reportedBy}
                  </p>
                </div>
                <span className={`feed-state ${stateClass[report.status]}`}>
                  {stateLabel[report.status]}
                </span>
              </li>
            ))}
          </ol>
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
