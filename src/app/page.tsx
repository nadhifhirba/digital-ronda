'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Footprints, Phone, Siren } from 'lucide-react';
import Clock from '@/components/clock';
import MutasiBook from '@/components/mutasi-book';
import { lastNightRegu, nightOf, passedBy } from '@/lib/mutasi';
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
  useDigitalRondaStore,
  wibMinutes,
  type Report,
  type ReportStatus,
} from '@/lib/store';
import { formatAgo } from '@/lib/format';
import { RT_NAME, RW_NAME, reportKey, typeLabel } from '@/lib/rt-area';
import StatusPill from '@/components/status-pill';
import type { MapLayers, MapPick } from '@/components/rt-map';

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).replace(':', '.');

const RtMap = dynamic(() => import('@/components/rt-map'), {
  ssr: false,
  loading: () => <div className="rt-map-shell rt-map-wait" aria-hidden="true" />,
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

  const [selected, setSelected] = useState<MapPick | undefined>(undefined);
  const [layers, setLayers] = useState<MapLayers>({ posts: true, reports: true, routes: true });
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
  const firstOpenPost = checkpoints.find((c) => c.lastChecked === null) ?? checkpoints[0];
  const pickedPostId = selected?.kind === 'post' ? selected.id : null;
  const post = checkpoints.find((c) => c.id === pickedPostId) ?? firstOpenPost;
  const postNumber = checkpoints.indexOf(post) + 1;

  const unresolved = reports.filter((r) => r.status !== 'selesai');
  const panic = unresolved.find((r) => r.id.startsWith('panic-'));
  const serious = unresolved.filter((r) => SERIOUS.has(r.type));
  const verdict: Verdict = panic ? 'darurat' : serious.length > 0 ? 'waspada' : 'aman';
  const tonight = [
    ...newestFirst(unresolved),
    ...newestFirst(reports.filter((r) => r.status === 'selesai')),
  ].slice(0, 5);
  const focus: MapPick = selected === undefined ? (tonight[0] ? { kind: 'report', id: tonight[0].id } : null) : selected;
  const pickedPost = focus?.kind === 'post' ? checkpoints.find((c) => c.id === focus.id) : undefined;
  const pickedReport = focus?.kind === 'report' ? reports.find((r) => r.id === focus.id) : undefined;

  const lastNight = day && now !== null ? `semalam, ${nightOf(now)}` : 'malam ini';
  const headline =
    verdict === 'darurat'
      ? `Darurat di ${RT_NAME}`
      : verdict === 'waspada'
        ? `${RT_NAME} waspada ${lastNight}`
        : `${RT_NAME} aman ${lastNight}`;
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
      <section className="board" data-verdict={verdict} aria-labelledby="now-title">
        <header className="board-head">
          <p className="kicker" suppressHydrationWarning>
            {RT_NAME}, {RW_NAME}. {day ? 'Rekap semalam' : 'Malam ini'}, <Clock />
          </p>
          <h1 id="now-title" className="verdict" suppressHydrationWarning>
            <span className="verdict-dot" aria-hidden="true" />
            {headline}
          </h1>
          <p className="verdict-why" suppressHydrationWarning>
            {because}
          </p>
        </header>

        <dl className="tally">
          <div>
            <dt>pos dicek</dt>
            <dd>
              {checked.length}
              <small>/{checkpoints.length}</small>
            </dd>
          </div>
          <div data-tone={unresolved.length > 0 ? 'open' : undefined}>
            <dt>laporan terbuka</dt>
            <dd>{unresolved.length}</dd>
          </div>
          <div>
            <dt>regu di jalan</dt>
            <dd>{activePatrols.length}</dd>
          </div>
        </dl>

        <div className="board-actions">
          <div className="board-cta">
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
          <div className="layer-chips" role="group" aria-label="Tampilkan di peta">
            {(
              [
                ['posts', 'Pos'],
                ['reports', 'Laporan'],
                ['routes', 'Rute'],
              ] as const
            ).map(([key, text]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-pressed={layers[key]}
                onClick={() => setLayers((l) => ({ ...l, [key]: !l[key] }))}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="board-map">
          <RtMap
            checkpoints={checkpoints}
            reports={reports}
            routes={patrolRoutes.map((r) => ({ ...r, active: watchRoutes.some((w) => w.id === r.id) }))}
            selected={focus}
            onSelect={setSelected}
            layers={layers}
            label={`Peta ${RT_NAME} ${RW_NAME}: batas RT, lima pos ronda dengan jam terakhir dicek, laporan warga berhuruf, dan rute patroli.`}
          />
          <p className="map-key" aria-hidden="true">
            <span className="key key-post is-done">dicek</span>
            <span className="key key-post">belum dicek</span>
            <span className="key key-report is-baru">belum ditangani</span>
            <span className="key key-report is-diproses">diproses</span>
            <span className="key key-report is-selesai">selesai</span>
            <span className="key key-route">rute</span>
          </p>
        </div>

        <aside className="board-side" aria-label="Rincian peta">
          <div className="pick-card" aria-live="polite">
            {pickedPost ? (
              <>
                <p className="pick-kicker">
                  <span className="badge badge-post">{checkpoints.indexOf(pickedPost) + 1}</span>
                  Pos {checkpoints.indexOf(pickedPost) + 1}
                </p>
                <h2 className="pick-title">{pickedPost.location}</h2>
                <p className="pick-line" suppressHydrationWarning>
                  Jadwal {pickedPost.hour}.{' '}
                  {pickedPost.lastChecked
                    ? `Dicek ${pickedPost.checkedBy} ${formatAgo(pickedPost.lastChecked)}.`
                    : `Belum dicek, giliran ${pickedPost.checkedBy}.`}
                </p>
                <div className="pick-actions">
                  <Link href={`/patroli?pos=${pickedPost.id}`} className="btn btn-outline btn-small">
                    Mulai dari pos ini
                  </Link>
                  <Link href={`/lapor?pos=${pickedPost.id}`} className="btn btn-quiet btn-small">
                    Lapor di sini
                  </Link>
                </div>
              </>
            ) : pickedReport ? (
              <>
                <p className="pick-kicker">
                  <span className={`badge badge-report is-${pickedReport.status}`}>
                    {reportKey(pickedReport, reports)}
                  </span>
                  {typeLabel[pickedReport.type]}, {pickedReport.location}
                </p>
                <h2 className="pick-title pick-title-text">{pickedReport.description}</h2>
                <p className="pick-line" suppressHydrationWarning>
                  {formatAgo(pickedReport.timestamp)}, oleh {pickedReport.reportedBy}.
                </p>
                <div className="pick-actions">
                  <StatusPill status={pickedReport.status} />
                  {pickedReport.status !== 'selesai' ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-small"
                      onClick={() => advance(pickedReport, pickedReport.status === 'baru' ? 'diproses' : 'selesai')}
                    >
                      {pickedReport.status === 'baru' ? 'Tandai diproses' : 'Tandai selesai'}
                    </button>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="pick-line">Ketuk pos atau laporan di peta untuk melihat rinciannya.</p>
            )}
            <p className="pick-done" role="status">
              {handled}
            </p>
          </div>

          <section className="side-list" aria-labelledby="list-posts">
            <h2 id="list-posts" className="side-title">
              Pos ronda <span>{checked.length} dari {checkpoints.length} dicek</span>
            </h2>
            <ul>
              {checkpoints.map((cp, i) => (
                <li key={cp.id}>
                  <button
                    type="button"
                    className="side-row"
                    aria-pressed={focus?.kind === 'post' && focus.id === cp.id}
                    onClick={() => setSelected({ kind: 'post', id: cp.id })}
                  >
                    <span className={cp.lastChecked ? 'badge badge-post is-done' : 'badge badge-post'}>{i + 1}</span>
                    <span className="side-main">{cp.location}</span>
                    <span className="side-meta" suppressHydrationWarning>
                      {cp.lastChecked ? `${timeOf(cp.lastChecked)}, ${cp.checkedBy.split(' ')[0]}` : `belum, ${cp.hour}`}
                      {!cp.lastChecked && now !== null && passedBy(cp, patrols, now) ? (
                        <small className="side-meta-sub">dilewati patroli {passedBy(cp, patrols, now)}</small>
                      ) : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="side-list" aria-labelledby="list-reports">
            <h2 id="list-reports" className="side-title">
              Laporan {day ? 'semalam' : 'malam ini'} <span>{unresolved.length} terbuka</span>
            </h2>
            {tonight.length === 0 ? (
              <p className="pick-line">Belum ada laporan.</p>
            ) : (
              <ul>
                {tonight.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="side-row"
                      aria-pressed={focus?.kind === 'report' && focus.id === r.id}
                      onClick={() => setSelected({ kind: 'report', id: r.id })}
                    >
                      <span className={`badge badge-report is-${r.status}`}>{reportKey(r, reports)}</span>
                      <span className="side-main">
                        {typeLabel[r.type]}, {r.location}
                      </span>
                      <span className="side-meta" suppressHydrationWarning>
                        {statusWord[r.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <section className="watch" aria-labelledby="watch-title">
          <h2 id="watch-title" className="side-title">
            Yang jaga
          </h2>
          <p className="watch-line" suppressHydrationWarning>
            {shift === null
              ? `Pos dijaga pukul 23.00 sampai 04.00 WIB.`
              : slot
                ? `${slot.regu}: ${crew.join(', ')}, sampai ${slot.to} WIB.`
                : `Ronda mulai ${shift.kind === 'siang' ? shift.first.from : '23.00'} WIB, dibuka Regu 1: ${crew.join(', ')}.`}
          </p>
          {activePatrols.length > 0 ? (
            <ul className="watch-list">
              {activePatrols.map((p) => {
                const late = overdueMinutes(p) > 0;
                return (
                  <li key={p.id} suppressHydrationWarning>
                    <span className="watch-who">{p.officer}</span> keliling {routeOf(p)?.name ?? p.route}
                    {late ? <span className="watch-late">, lewat waktu</span> : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
          <p className="watch-sub" suppressHydrationWarning>
            {shift === null
              ? ''
              : shift.kind === 'jaga'
                ? `Selesai ${formatSpan(shift.minutesLeft)} lagi${shift.next ? `, lalu ${shift.next.regu}` : ''}.`
                : `${formatSpan(shift.minutesToStart)} lagi.`}
          </p>
        </section>

        <section className="sos-zone" aria-labelledby="sos-title">
          <h2 id="sos-title" className="side-title sos-label">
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
                    {day && now !== null && lastNightRegu(route.name, route.regu, patrols, now) ? (
                      <p className="row-note" suppressHydrationWarning>
                        Malam nanti {route.regu}, semalam {lastNightRegu(route.name, route.regu, patrols, now)}.
                      </p>
                    ) : null}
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

      </div>
    </>
  );
}
