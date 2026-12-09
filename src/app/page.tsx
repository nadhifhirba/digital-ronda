'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Siren } from 'lucide-react';
import BlockPlan from '@/components/block-plan';
import { members, patrolRoutes, putaran, useDigitalRondaStore } from '@/lib/store';
import { formatAgo } from '@/lib/format';

const typeLabel: Record<string, string> = {
  keamanan: 'Keamanan',
  kebakaran: 'Kebakaran',
  kecelakaan: 'Kecelakaan',
  lainnya: 'Lainnya',
};

const stateLabel: Record<string, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  selesai: 'Selesai',
};

const stateClass: Record<string, string> = {
  baru: 'state state-new',
  diproses: 'state state-progress',
  selesai: 'state state-closed',
};

export default function DashboardPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const raiseEmergency = useDigitalRondaStore((state) => state.raiseEmergency);

  const [lit, setLit] = useState('cp-3');
  const [panicSeconds, setPanicSeconds] = useState(0);

  useEffect(() => {
    if (panicSeconds <= 0) return;
    const timer = window.setInterval(() => setPanicSeconds((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [panicSeconds]);

  const activePatrols = patrols.filter((p) => p.status === 'aktif');
  const fresh = checkpoints.filter((c) => Date.now() - new Date(c.lastChecked).getTime() < 45 * 60 * 1000);
  const newest = [...reports].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const recent = newest.slice(0, 4);
  const litPost = checkpoints.find((c) => c.id === lit) ?? checkpoints[0];

  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-text reveal">
          <h1>Senter menyala di Blok C</h1>
          <p className="lede">
            Rizal berjalan dari Pos 2 ke Pos 4.
          </p>

          {panicSeconds > 0 ? (
            <div className="panic" aria-live="assertive">
              <div className="panic-head">
                <span className="panic-title">Darurat tercatat di perangkat ini</span>
                <span className="panic-count">{panicSeconds}</span>
              </div>
              <p className="note">
                Belum ada notifikasi yang keluar ke pos ronda. Untuk kejadian nyata, hubungi 110.
              </p>
              <div className="panic-actions">
                <button type="button" className="btn btn-outline" onClick={() => setPanicSeconds(0)}>
                  Tutup
                </button>
              </div>
            </div>
          ) : (
            <div className="actions">
              <Link href="/lapor" className="btn btn-primary">
                Lapor kejadian
              </Link>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  raiseEmergency('Blok C, dekat Pos Ronda 2');
                  setPanicSeconds(30);
                }}
              >
                <Siren size={17} aria-hidden="true" />
                Aktifkan darurat
              </button>
            </div>
          )}

          <p className="hero-status">
            <strong>{putaran.label}</strong>, giliran jaga <strong>{putaran.from}</strong> sampai{' '}
            <strong>{putaran.to}</strong> WIB.
          </p>
        </div>

        <figure className="plan-figure">
          <div className="plan-frame">
            <BlockPlan checkpoints={checkpoints} lit={lit} label="Peta blok RW 08 dengan lima pos ronda" />
          </div>
          <p className="readout" aria-live="polite">
            <strong>{litPost.name}</strong>
            <span className="fig">{litPost.hour}</span>
            <span>
              {litPost.location}, dicek {litPost.checkedBy}
            </span>
          </p>
          <div className="plan-rail" role="group" aria-label="Pilih pos ronda">
            {checkpoints.map((cp, i) => (
              <button
                key={cp.id}
                type="button"
                className="pos-row"
                aria-pressed={lit === cp.id}
                onClick={() => setLit(cp.id)}
              >
                <span className="pos-idx">{i + 1}</span>
                <span className="pos-name">{cp.name}</span>
                <span className="pos-hour">{cp.hour}</span>
              </button>
            ))}
          </div>
        </figure>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Malam ini di RW 08</h2>
          <p className="note">Angka mengikuti data yang tercatat di perangkat ini.</p>
        </div>
        <div className="strip">
          <div className="stat">
            <span className="stat-value">{activePatrols.length}</span>
            <span className="stat-label">Patroli berjalan</span>
          </div>
          <div className="stat">
            <span className="stat-value">
              {fresh.length}/{checkpoints.length}
            </span>
            <span className="stat-label">Pos dicek 45 menit terakhir</span>
          </div>
          <div className="stat">
            <span className="stat-value">{reports.filter((r) => r.status === 'baru').length}</span>
            <span className="stat-label">Laporan belum ditangani</span>
          </div>
          <div className="stat">
            <span className="stat-value">{members.length}</span>
            <span className="stat-label">Warga siaga malam ini</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Rute malam ini</h2>
          <Link href="/patroli" className="link">
            Atur rute malam ini
          </Link>
        </div>
        <div className="rows">
          {patrolRoutes.map((route, i) => {
            const running = activePatrols.some((p) => p.route.startsWith(route.name));
            return (
              <div key={route.id} className="row row-route">
                <span className="route-no">{String(i + 1).padStart(2, '0')}</span>
                <div className="row-main">
                  <p className="row-title">{route.name}</p>
                  <p className="row-sub">{route.focus}</p>
                </div>
                <span className="row-meta">
                  <span className="fig">{route.distance}</span>
                  <span>{route.duration}</span>
                </span>
                <span className={running ? 'state state-ok' : 'state state-idle'}>
                  {running ? 'Berjalan' : 'Menunggu'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Laporan warga</h2>
          <Link href="/komunitas" className="link">
            Semua laporan dan pengumuman
          </Link>
        </div>
        <ol className="feed">
          {recent.map((report) => (
            <li key={report.id} className="feed-row">
              <span className="feed-time" suppressHydrationWarning>{formatAgo(report.timestamp)}</span>
              <div>
                <p className="feed-title">{report.description}</p>
                <p className="feed-sub">
                  {typeLabel[report.type]}, {report.location}, oleh {report.reportedBy}
                </p>
              </div>
              <span className={`feed-state ${stateClass[report.status]}`}>
                {stateLabel[report.status]}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
