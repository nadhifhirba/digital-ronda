'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Siren } from 'lucide-react';
import Clock from '@/components/clock';
import NightMap from '@/components/night-map';
import { POINTS } from '@/components/block-plan';
import { patrolRoutes, putaran, useDigitalRondaStore } from '@/lib/store';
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

const SWEEP_MS = 4200;

export default function DashboardPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const raiseEmergency = useDigitalRondaStore((state) => state.raiseEmergency);

  const [lit, setLit] = useState('cp-3');
  const [sweeping, setSweeping] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [panicSeconds, setPanicSeconds] = useState(0);

  useEffect(() => {
    if (panicSeconds <= 0) return;
    const timer = window.setInterval(() => setPanicSeconds((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [panicSeconds]);

  useEffect(() => {
    if (!sweeping || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const order = checkpoints.map((c) => c.id);
    const timer = window.setInterval(() => {
      setLit((current) => order[(order.indexOf(current) + 1) % order.length]);
    }, SWEEP_MS);
    return () => window.clearInterval(timer);
  }, [sweeping, checkpoints]);

  const pick = (id: string) => {
    setSweeping(false);
    setLit(id);
  };

  const activePatrols = patrols.filter((p) => p.status === 'aktif');
  const fresh = checkpoints.filter((c) => Date.now() - new Date(c.lastChecked).getTime() < 45 * 60 * 1000);
  const open = reports.filter((r) => r.status === 'baru');
  const newest = [...reports].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  const recent = newest.slice(0, 4);
  const litPost = checkpoints.find((c) => c.id === lit) ?? checkpoints[0];
  const block = POINTS[litPost.id]?.letter ?? 'C';

  return (
    <>
      <section className="stage" aria-labelledby="stage-title">
        <NightMap
          checkpoints={checkpoints}
          lit={lit}
          onPick={pick}
          label="Peta blok RW 08 dengan lima pos ronda. Pilih pos untuk menyorotkan senter."
        />

        <dl className="stage-count">
          <div>
            <dt>patroli berjalan</dt>
            <dd className="fig">{activePatrols.length}</dd>
          </div>
          <div>
            <dt>pos dicek 45 menit terakhir</dt>
            <dd className="fig">
              {fresh.length}/{checkpoints.length}
            </dd>
          </div>
          <div>
            <dt>laporan baru</dt>
            <dd className="fig">{open.length}</dd>
          </div>
        </dl>

        <div className="stage-copy">
          <h1 id="stage-title" className="reveal">
            <span className="h1-lead">Senter menyala di</span>
            <span className="h1-big">Blok&nbsp;{block}</span>
          </h1>

          <p className="readout" aria-live="polite">
            <span className="readout-name">{litPost.name}</span>
            <span className="readout-who">
              jam <span className="fig">{litPost.hour}</span>, dicek {litPost.checkedBy}{' '}
              <span suppressHydrationWarning>{formatAgo(litPost.lastChecked)}</span>
            </span>
          </p>

          {panicSeconds > 0 ? (
            <div className="panic" aria-live="assertive">
              <div className="panic-head">
                <span className="panic-title">Darurat tercatat di perangkat ini</span>
                <span className="panic-count fig">{panicSeconds}</span>
              </div>
              <p className="note">
                Belum ada notifikasi yang keluar ke pos. Untuk kejadian nyata, hubungi 110.
              </p>
              <div className="panic-actions">
                <button type="button" className="btn btn-outline" onClick={() => setPanicSeconds(0)}>
                  Tutup
                </button>
              </div>
            </div>
          ) : confirming ? (
            <div className="confirm" role="alertdialog" aria-labelledby="confirm-title">
              <p id="confirm-title" className="confirm-title">
                Catat darurat di {litPost.name}?
              </p>
              <div className="actions">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    raiseEmergency(`Blok ${block}, dekat ${litPost.name}`);
                    setConfirming(false);
                    setPanicSeconds(30);
                  }}
                >
                  <Siren size={18} aria-hidden="true" />
                  Ya, aktifkan
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setConfirming(false)}>
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <div className="actions">
              <Link href="/lapor" className="btn btn-primary">
                Lapor kejadian
              </Link>
              <button type="button" className="btn btn-danger" onClick={() => setConfirming(true)}>
                <Siren size={18} aria-hidden="true" />
                Aktifkan darurat
              </button>
            </div>
          )}

          <p className="stage-status">
            <span className="stage-clock">
              <Clock />,{' '}
            </span>
            {putaran.label}, jaga <span className="fig">{putaran.from}</span> sampai{' '}
            <span className="fig">{putaran.to}</span>&nbsp;WIB
          </p>
        </div>
      </section>

      <div className="wrap">
        <section className="section">
          <div className="section-head">
            <h2>Rute malam ini</h2>
            <Link href="/patroli" className="link">
              Atur patroli
            </Link>
          </div>
          <div className="rows">
            {patrolRoutes.map((route, i) => {
              const running = activePatrols.some((p) => p.route.startsWith(route.name));
              return (
                <div key={route.id} className="row row-route">
                  <span className="route-no fig">{String(i + 1).padStart(2, '0')}</span>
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
              Semua laporan
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="notice">Belum ada laporan malam ini.</p>
          ) : (
            <ol className="feed">
              {recent.map((report) => (
                <li key={report.id} className="feed-row">
                  <span className="feed-time fig" suppressHydrationWarning>
                    {formatAgo(report.timestamp)}
                  </span>
                  <div>
                    <p className="feed-title">{report.description}</p>
                    <p className="feed-sub">
                      {typeLabel[report.type]}, {report.location}, oleh {report.reportedBy}
                    </p>
                  </div>
                  <span className={`feed-state ${stateClass[report.status]}`}>{stateLabel[report.status]}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
