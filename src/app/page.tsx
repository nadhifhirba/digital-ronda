'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Footprints, Phone, Siren } from 'lucide-react';
import Clock from '@/components/clock';
import ReportFeed from '@/components/report-feed';
import MutasiBook from '@/components/mutasi-book';
import useNow from '@/components/use-now';
import {
  formatSpan,
  jadwalJaga,
  members,
  newestFirst,
  overdueMinutes,
  patrolRoutes,
  routeOf,
  shiftState,
  sortReports,
  useDigitalRondaStore,
  wibMinutes,
  type Report,
  type ReportStatus,
} from '@/lib/store';
import { formatAgo } from '@/lib/format';
import { RT_NAME, RW_NAME, typeLabel } from '@/lib/rt-area';

const RtMap = dynamic(() => import('@/components/rt-map'), {
  ssr: false,
  loading: () => <div className="rt-map rt-map-wait" aria-hidden="true" />,
});

const statusWord: Record<ReportStatus, string> = {
  baru: 'belum ditangani',
  diproses: 'sedang diproses',
  selesai: 'selesai',
};

const SERIOUS = new Set(['keamanan', 'kebakaran', 'kecelakaan']);

type Verdict = 'aman' | 'waspada' | 'darurat';

export default function DashboardPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const raiseEmergency = useDigitalRondaStore((state) => state.raiseEmergency);
  const setReportStatus = useDigitalRondaStore((state) => state.setReportStatus);
  const [handled, setHandled] = useState('');

  const [picked, setPicked] = useState<string | null>(null);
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

  const activePatrols = patrols.filter((p) => p.status === 'aktif');
  const checked = checkpoints.filter((c) => c.lastChecked !== null);
  const open = reports.filter((r) => r.status === 'baru');
  const recent = sortReports(reports).slice(0, 4);
  const firstOpenPost = checkpoints.find((c) => c.lastChecked === null) ?? checkpoints[0];
  const post = checkpoints.find((c) => c.id === picked) ?? firstOpenPost;
  const postNumber = checkpoints.indexOf(post) + 1;

  const unresolved = reports.filter((r) => r.status !== 'selesai');
  const panic = unresolved.find((r) => r.id.startsWith('panic-'));
  const serious = unresolved.filter((r) => SERIOUS.has(r.type));
  const verdict: Verdict = panic ? 'darurat' : serious.length > 0 ? 'waspada' : 'aman';
  const tonight = [
    ...newestFirst(unresolved),
    ...newestFirst(reports.filter((r) => r.status === 'selesai')),
  ].slice(0, 4);

  const headline =
    verdict === 'darurat'
      ? `Darurat di ${RT_NAME}`
      : verdict === 'waspada'
        ? `${RT_NAME} waspada ${day ? 'semalam' : 'malam ini'}`
        : `${RT_NAME} aman ${day ? 'semalam' : 'malam ini'}`;
  const because =
    verdict === 'darurat'
      ? `Tombol darurat ditekan ${formatAgo(panic!.timestamp)} di ${panic!.location}. Telepon 110 atau 112 bila belum.`
      : verdict === 'waspada'
        ? `${unresolved.length} laporan belum selesai: ${open.length} belum ditangani, ${unresolved.length - open.length} sedang diproses. Terbaru ${typeLabel[serious[0].type].toLowerCase()} di ${serious[0].location}.`
        : unresolved.length > 0
          ? `Tidak ada kejadian keamanan. ${unresolved.length} laporan kecil sedang diproses.`
          : 'Tidak ada kejadian yang perlu ditangani.';

  const slot = shift?.kind === 'jaga' ? shift.slot : null;
  const nearStart = now !== null && (shift?.kind === 'jaga' || wibMinutes(now) >= 22 * 60);
  const crew = members.filter((m) => m.slot === (slot?.id ?? 1)).map((m) => m.name.split(' ')[0]);
  const watchRoutes = activePatrols
    .map((p) => routeOf(p))
    .filter((r): r is (typeof patrolRoutes)[number] => Boolean(r));

  const advance = (report: Report, to: ReportStatus) => {
    setReportStatus(report.id, to);
    setHandled(
      to === 'selesai'
        ? `${report.location} ditandai selesai.`
        : `${report.location} sekarang sedang diproses.`,
    );
  };

  return (
    <>
      <section className="now" data-verdict={verdict} aria-labelledby="now-title">
        <header className="now-head">
          <p className="now-kicker" suppressHydrationWarning>
            {RT_NAME}, {RW_NAME}. {day ? 'Rekap semalam' : 'Malam ini'}, <Clock />
          </p>
          <h1 id="now-title" className="now-verdict" suppressHydrationWarning>
            <span className="now-dot" aria-hidden="true" />
            {headline}
          </h1>
          <p className="now-because" suppressHydrationWarning>
            {because}
          </p>
          <dl className="now-stats">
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
        </header>

        <figure className="now-map">
          <RtMap
            checkpoints={checkpoints}
            reports={reports}
            routes={patrolRoutes.map((r) => ({ ...r, active: watchRoutes.some((w) => w.id === r.id) }))}
            selected={post.id}
            onSelect={setPicked}
            label={`Peta ${RT_NAME} ${RW_NAME} dengan batas RT, lima pos ronda, rute patroli dan laporan warga. Pilih pos untuk memulai ronda dari sana.`}
          />
          <figcaption className="now-key">
            <span className="key key-line">batas {RT_NAME}</span>
            <span className="key key-post">pos sudah dicek</span>
            <span className="key key-post-wait">belum dicek</span>
            {watchRoutes.length > 0 ? <span className="key key-route">rute berjalan</span> : null}
            <span className="key key-route key-route-plan">rute terjadwal</span>
            <span className="key key-report key-report-keamanan">keamanan</span>
            <span className="key key-report key-report-kebakaran">kebakaran</span>
            <span className="key key-report key-report-kecelakaan">kecelakaan</span>
            <span className="key key-report key-report-lainnya">lainnya</span>
            <span className="key key-report key-report-closed">selesai</span>
          </figcaption>
        </figure>

        <div className="now-body">
          <section className="now-card now-card-watch" aria-labelledby="watch-title">
            <h2 id="watch-title">Yang jaga</h2>
            <p className="now-line" suppressHydrationWarning>
              {shift === null
                ? `Pos dijaga pukul 23.00 sampai 04.00 WIB.`
                : slot
                  ? `${slot.regu}: ${crew.join(', ')}, sampai ${slot.to} WIB.`
                  : `Ronda mulai ${shift.kind === 'siang' ? shift.first.from : '23.00'} WIB, dibuka Regu 1: ${crew.join(', ')}.`}
            </p>
            {activePatrols.length > 0 ? (
              <ul className="now-list">
                {activePatrols.map((p) => {
                  const late = overdueMinutes(p) > 0;
                  return (
                    <li key={p.id} suppressHydrationWarning>
                      <span className="now-who">{p.officer}</span> keliling {routeOf(p)?.name ?? p.route}
                      {late ? <span className="now-late">, lewat waktu</span> : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <p className="now-sub" suppressHydrationWarning>
              {shift === null
                ? ''
                : shift.kind === 'jaga'
                  ? `Selesai ${formatSpan(shift.minutesLeft)} lagi${shift.next ? `, lalu ${shift.next.regu}` : ''}.`
                  : `${formatSpan(shift.minutesToStart)} lagi.`}
            </p>
          </section>

          <section className="now-card now-card-reports" aria-labelledby="reports-title">
            <h2 id="reports-title">Laporan {day ? 'semalam' : 'malam ini'}</h2>
            {tonight.length === 0 ? (
              <p className="now-line">Belum ada laporan.</p>
            ) : (
              <ul className="now-reports">
                {tonight.map((r) => (
                  <li key={r.id} data-type={r.type} data-status={r.status}>
                    <span className="now-type">{typeLabel[r.type]}</span>
                    <span className="now-place">{r.location}</span>
                    <span className="now-when" suppressHydrationWarning>
                      {formatAgo(r.timestamp)}, {statusWord[r.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="actions now-actions">
            {nearStart ? (
              <Link href={`/patroli?pos=${post.id}`} className="btn btn-primary">
                <Footprints size={18} aria-hidden="true" />
                Mulai ronda dari Pos {postNumber}
              </Link>
            ) : (
              <a href="#rute" className="btn btn-primary">
                <Footprints size={18} aria-hidden="true" />
                Lihat rute malam nanti
              </a>
            )}
            <Link href="/lapor" className="btn btn-outline">
              Lapor kejadian
            </Link>
          </div>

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
                  Catat darurat di {RT_NAME}, dekat {post.name}?
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      raiseEmergency(`${RT_NAME}, dekat ${post.name}`);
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

        <section className="section" id="rute">
          <div className="section-head">
            <h2>
                {day ? 'Rute malam nanti' : 'Rute malam ini'}
                {day ? <span className="h-when">, mulai {jadwalJaga.from}</span> : null}
              </h2>
            <Link href="/patroli" className="link">
              Atur patroli
            </Link>
          </div>
          <div className="rows">
            {patrolRoutes.map((route) => {
              const running = activePatrols.filter((p) => p.route.startsWith(route.name));
              const late = running.some((p) => overdueMinutes(p) > 0);
              const state = late ? 'Lewat waktu' : running.length > 0 ? 'Berjalan' : day ? route.regu : 'Menunggu';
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
