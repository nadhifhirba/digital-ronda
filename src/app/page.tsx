'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Footprints, Phone, Siren } from 'lucide-react';
import Clock from '@/components/clock';
import NightMap from '@/components/night-map';
import ReportFeed from '@/components/report-feed';
import MutasiBook from '@/components/mutasi-book';
import useNow from '@/components/use-now';
import { POINTS } from '@/components/block-plan';
import { formatSpan, overdueMinutes, patrolRoutes, shiftState, sortReports, useDigitalRondaStore, type Report, type ReportStatus } from '@/lib/store';
import { formatAgo } from '@/lib/format';

const SWEEP_MS = 4200;

function Legend() {
  return (
    <details className="legend">
      <summary>Arti simbol</summary>
      <ul aria-label="Arti simbol peta">
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="pos-hut pos-hut-done" d="M12 3 L22 15 H2 Z M5 15 H19 V21 H5 Z" transform="scale(0.8) translate(3 3)" />
        </svg>
        pos sudah dicek
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path className="pos-hut pos-hut-wait" d="M12 3 L22 15 H2 Z M5 15 H19 V21 H5 Z" transform="scale(0.8) translate(3 3)" />
        </svg>
        belum dicek
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle className="legend-ring" cx="12" cy="12" r="9" />
        </svg>
        jangkauan senter
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <polygon className="legend-cone" points="2,12 22,5 22,19" />
        </svg>
        arah ke pos berikutnya
      </li>
      <li>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <line className="legend-trail" x1="2" y1="12" x2="22" y2="12" />
        </svg>
        urutan pos 1 sampai 5
      </li>
      </ul>
    </details>
  );
}

export default function DashboardPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const raiseEmergency = useDigitalRondaStore((state) => state.raiseEmergency);
  const setReportStatus = useDigitalRondaStore((state) => state.setReportStatus);
  const [handled, setHandled] = useState('');

  const [lit, setLit] = useState('cp-3');
  const [sweeping, setSweeping] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [panicSeconds, setPanicSeconds] = useState(0);
  const now = useNow();
  const shift = now === null ? null : shiftState(now);
  const day = shift?.kind === 'siang';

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
  const checked = checkpoints.filter((c) => c.lastChecked !== null);
  const open = reports.filter((r) => r.status === 'baru');
  const recent = sortReports(reports).slice(0, 4);
  const litPost = checkpoints.find((c) => c.id === lit) ?? checkpoints[0];
  const block = POINTS[litPost.id]?.letter ?? 'C';
  const nextPost = sweeping ? (checkpoints.find((c) => c.lastChecked === null) ?? litPost) : litPost;
  const nextNumber = checkpoints.indexOf(nextPost) + 1;

  const advance = (report: Report, to: ReportStatus) => {
    setReportStatus(report.id, to);
    setHandled(
      to === 'selesai'
        ? `${report.location} ditandai selesai.`
        : `${report.location} ditandai ditangani, sekarang di grup Sedang diproses.`,
    );
  };

  return (
    <>
      <section className="stage" aria-labelledby="stage-title" data-time={day ? 'siang' : 'malam'}>
        <div className="stage-map">
          <NightMap
            checkpoints={checkpoints}
            lit={lit}
            onPick={pick}
            label="Peta blok RW 08 dengan lima pos ronda. Pilih pos untuk menyorotkan senter."
          />

          <Legend />
        </div>

        <dl className="stage-count">
          <div>
            <dt>patroli berjalan</dt>
            <dd>{activePatrols.length}</dd>
          </div>
          <div>
            <dt>pos sudah dicek</dt>
            <dd>
              {checked.length}/{checkpoints.length}
            </dd>
          </div>
          <div>
            <dt>laporan baru</dt>
            <dd>{open.length}</dd>
          </div>
        </dl>

        <div className="stage-copy">
          <h1 id="stage-title" className="reveal">
            <span className="h1-lead">{day ? 'Rekap ronda semalam di' : 'Senter menyala di'}</span>
            <span className="h1-big">Blok&nbsp;{block}</span>
          </h1>

          <dl className="stage-mini">
            <div>
              <dt>patroli berjalan</dt>
              <dd>{activePatrols.length}</dd>
            </div>
            <div>
              <dt>pos dicek</dt>
              <dd>
                {checked.length}/{checkpoints.length}
              </dd>
            </div>
            <div>
              <dt>laporan baru</dt>
              <dd>{open.length}</dd>
            </div>
          </dl>

          <p className="readout" aria-live="polite">
            <span className="readout-name">{litPost.name}</span>
            <span className="readout-who">
              jadwal {litPost.hour},{' '}
              {litPost.lastChecked ? (
                <>
                  dicek {litPost.checkedBy} <span suppressHydrationWarning>{formatAgo(litPost.lastChecked)}</span>
                </>
              ) : (
                <>belum dicek, giliran {litPost.checkedBy}</>
              )}
            </span>
          </p>

          <div className="actions">
            <Link href={`/patroli?pos=${nextPost.id}`} className="btn btn-primary">
              <Footprints size={18} aria-hidden="true" />
              Mulai ronda dari Pos {nextNumber}
            </Link>
            <Link href="/lapor" className="btn btn-outline">
              Lapor kejadian
            </Link>
          </div>

          <p className="stage-status" suppressHydrationWarning>
            <span className="stage-clock">
              <Clock />,{' '}
            </span>
            {shift === null
              ? 'Jadwal jaga pukul 23.00 sampai 04.00 WIB.'
              : shift.kind === 'jaga'
                ? `${shift.slot.label} berjalan, ${shift.slot.regu} jaga ${shift.slot.from} sampai ${shift.slot.to} WIB, selesai ${formatSpan(shift.minutesLeft)} lagi.`
                : `Siang hari, pos belum dijaga. Ronda mulai ${shift.first.from} WIB, ${formatSpan(shift.minutesToStart)} lagi, dibuka ${shift.first.regu}.`}
          </p>

          <section className="sos-zone" aria-labelledby="sos-title">
            <h2 id="sos-title" className="sos-label">
              Keadaan darurat
            </h2>
            {panicSeconds > 0 ? (
              <div className="panic" aria-live="assertive">
                <div className="panic-head">
                  <span className="panic-title">Darurat tercatat di perangkat ini</span>
                  <span className="panic-count">{panicSeconds}</span>
                </div>
                <p className="note">Belum ada notifikasi yang keluar ke pos. Untuk kejadian nyata, telepon sekarang.</p>
                <div className="panic-actions">
                  <a href="tel:110" className="btn btn-outline btn-call">
                    <Phone size={18} aria-hidden="true" />
                    Polisi 110
                  </a>
                  <a href="tel:112" className="btn btn-outline btn-call">
                    <Phone size={18} aria-hidden="true" />
                    Darurat 112
                  </a>
                  <button type="button" className="btn btn-outline" onClick={() => setPanicSeconds(0)}>
                    Tutup
                  </button>
                </div>
              </div>
            ) : confirming ? (
              <div className="confirm" role="alertdialog" aria-labelledby="confirm-title">
                <p id="confirm-title" className="confirm-title">
                  Catat darurat di {litPost.name}, Blok {block}?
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
              <div className="sos">
                <button type="button" className="btn btn-sos" onClick={() => setConfirming(true)}>
                  <Siren size={18} aria-hidden="true" />
                  Aktifkan darurat
                </button>
                <p className="sos-call">
                  Kejadian nyata? Telepon <a href="tel:110">110</a> atau <a href="tel:112">112</a>
                </p>
              </div>
            )}
          </section>
        </div>
      </section>

      <div className="wrap">
        <div className="duo">
        {now !== null ? (
          <section className="section">
            <div className="section-head">
              <h2>{day ? 'Rekap untuk grup warga' : 'Serah terima regu'}</h2>
              <span className="note">Ditulis otomatis dari pos, patroli, dan laporan di perangkat ini</span>
            </div>
            <MutasiBook now={now} />
          </section>
        ) : null}

        <section className="section">
          <div className="section-head">
            <h2>{day ? 'Rute malam nanti' : 'Rute malam ini'}</h2>
            <Link href="/patroli" className="link">
              Atur patroli
            </Link>
          </div>
          <div className="rows">
            {patrolRoutes.map((route) => {
              const running = activePatrols.filter((p) => p.route.startsWith(route.name));
              const late = running.some((p) => overdueMinutes(p) > 0);
              const state = late ? 'Lewat waktu' : running.length > 0 ? 'Berjalan' : day ? 'Mulai 23.00' : 'Menunggu';
              const cls = late ? 'state state-late' : running.length > 0 ? 'state state-ok' : 'state state-idle';
              return (
                <div key={route.id} className="row row-route">
                  <div className="row-main">
                    <p className="row-title">{route.name}</p>
                    <p className="row-sub">
                      {route.route}. {route.focus}
                    </p>
                  </div>
                  <span className="route-dist">{route.distance}</span>
                  <span className="route-dur">{route.duration}</span>
                  <span className={cls} suppressHydrationWarning>
                    {state}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
        </div>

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
            <ReportFeed reports={recent} onAdvance={advance} />
          )}
          <p className="feed-done note" role="status">
            {handled}
          </p>
        </section>
      </div>
    </>
  );
}
