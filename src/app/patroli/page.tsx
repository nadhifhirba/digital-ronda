'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, PlayCircle, TriangleAlert } from 'lucide-react';
import dynamic from 'next/dynamic';
import { formatSpan, jadwalJaga, onShift, overdueMinutes, patrolRoutes, routeOf, shiftState, useDigitalRondaStore } from '@/lib/store';
import useNow from '@/components/use-now';
import { formatRelativeTime, timeFormatter } from '@/lib/format';

const RtMap = dynamic(() => import('@/components/rt-map'), {
  ssr: false,
  loading: () => <div className="rt-map-shell rt-map-wait" aria-hidden="true" />,
});

export default function PatroliPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const startPatrol = useDigitalRondaStore((state) => state.startPatrol);
  const finishPatrol = useDigitalRondaStore((state) => state.finishPatrol);

  const [officer, setOfficer] = useState('');
  const [routeId, setRouteId] = useState(patrolRoutes[1].id);
  const [startPost, setStartPost] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [offConfirm, setOffConfirm] = useState(false);
  const now = useNow();
  const shift = now === null ? null : shiftState(now);
  const offHours = shift?.kind === 'siang';
  const offShift = (patrol: { startTime: string }) => !onShift(new Date(patrol.startTime).getTime());
  const reguOnDuty = shift?.kind === 'jaga' ? shift.slot.regu : shift?.kind === 'siang' ? shift.first.regu : null;

  useEffect(() => {
    const pos = new URLSearchParams(window.location.search).get('pos');
    if (!pos) return;
    const route = patrolRoutes.find((r) => r.stops[0] === pos) ?? patrolRoutes.find((r) => r.stops.includes(pos));
    if (!route) return;
    setRouteId(route.id);
    setStartPost(pos);
  }, []);

  useEffect(() => {
    if (reguOnDuty) setOfficer((current) => current || reguOnDuty);
  }, [reguOnDuty]);

  const active = useMemo(() => patrols.filter((p) => p.status === 'aktif'), [patrols]);
  const picked = patrolRoutes.find((r) => r.id === routeId) ?? patrolRoutes[0];
  const done = useMemo(
    () =>
      patrols
        .filter((p) => p.status === 'selesai')
        .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [patrols],
  );

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4000);
  };

  const officerName = officer;
  const officerError = officer ? '' : 'Pilih regu yang jalan.';
  const [officerTouched, setOfficerTouched] = useState(false);
  const startStop = startPost && picked.stops.includes(startPost) ? startPost : picked.stops[0];
  const startIndex = checkpoints.findIndex((c) => c.id === startStop) + 1;

  const handleStart = (outside = false) => {
    if (officerError) {
      setOfficerTouched(true);
      return;
    }
    if (offHours && !outside) {
      setOffConfirm(true);
      return;
    }
    const name = officerName;
    startPatrol(`${picked.name}: ${picked.route}`, name);
    setOffConfirm(false);
    flash(
      outside
        ? `${name} mulai ${picked.name} di luar jam ronda. Dicatat terpisah, tidak masuk rekap malam.`
        : `${name} mulai ${picked.name}. Tercatat di log putaran ini.`,
    );
  };

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Jalankan patroli malam</h1>
        <p className="lede">Pilih rute, catat regu, tandai selesai saat kembali ke pos.</p>
      </section>

      <div className="patrol-grid">
        <div>
          <RtMap
            checkpoints={checkpoints}
            reports={[]}
            routes={patrolRoutes.map((r) => ({
              ...r,
              active: active.some((p) => p.route.startsWith(r.name)),
              picked: r.id === picked.id,
            }))}
            selected={{ kind: 'post', id: startStop }}
            onSelect={(pick) => {
              if (pick?.kind !== 'post') return;
              const route = patrolRoutes.find((r) => r.stops[0] === pick.id) ?? patrolRoutes.find((r) => r.stops.includes(pick.id));
              if (route) setRouteId(route.id);
              setStartPost(pick.id);
            }}
            layers={{ posts: true, reports: false, routes: true }}
            label={`Peta RT 04 RW 08 dengan ${picked.name} ditandai, mulai dari Pos ${startIndex}`}
          />
          <p className="note map-note">
            Garis kuning mengikuti {picked.name}: {picked.route}. {picked.distance}, {picked.duration}. Ketuk pos di peta
            untuk memulai dari sana.
          </p>
        </div>

        <form
          className="form patrol-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleStart();
          }}
        >
          <div className="field" role="group" aria-labelledby="regu-label" aria-describedby="regu-hint">
            <span className="field-label" id="regu-label">
              Regu yang jalan <span className="req">wajib</span>
            </span>
            <div className="choices choices-3">
              {jadwalJaga.putaran.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  className="choice"
                  aria-pressed={officer === slot.regu}
                  onClick={() => {
                    setOfficer(slot.regu);
                    setOfficerTouched(false);
                  }}
                >
                  <span className="choice-main">{slot.regu}</span>
                  <span className="choice-sub">
                    {slot.from} sampai {slot.to}
                  </span>
                </button>
              ))}
            </div>
            {officerError && officerTouched ? (
              <span className="field-error" id="regu-hint" role="alert">
                {officerError}
              </span>
            ) : (
              <span className="field-hint" id="regu-hint">
                {reguOnDuty ? `${reguOnDuty} sedang jaga, sudah dipilih. ` : ''}Regu ini muncul di log patroli.
              </span>
            )}
          </div>

          <div className="field">
            <span className="field-label">Rute malam ini</span>
            <div className="form" style={{ gap: 'var(--space-xs)' }}>
              {patrolRoutes.map((route) => (
                <button
                  key={route.id}
                  type="button"
                  className="route-choice"
                  aria-pressed={route.id === routeId}
                  onClick={() => setRouteId(route.id)}
                >
                  <span className="route-radio" aria-hidden="true" />
                  <span className="route-name">{route.name}</span>
                  <span className="route-km">{route.distance}</span>
                  <span className="route-line">
                    {route.route}. {route.duration}.
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-foot" hidden={offConfirm && offHours}>
            <button type="submit" className="btn btn-primary">
              <PlayCircle size={17} aria-hidden="true" />
              Mulai dari Pos {startIndex}
            </button>
            <span className="form-reason">
              {officerError
                ? `Belum bisa dimulai: ${officerError.charAt(0).toLowerCase()}${officerError.slice(1)}`
                : offHours
                  ? 'Di luar jam ronda, diminta konfirmasi sekali lagi.'
                  : 'Regu tercatat aktif sampai ditandai selesai.'}
            </span>
          </div>

          {offHours && shift?.kind === 'siang' ? (
            <div
              className="offhours"
              role={offConfirm ? 'alertdialog' : 'note'}
              aria-labelledby={offConfirm ? 'off-title' : undefined}
            >
              <p className="offhours-title">Belum jam ronda</p>
              <p className="note">
                Pos dijaga 23.00 sampai 04.00 WIB, mulai {formatSpan(shift.minutesToStart)} lagi. Patroli yang dimulai
                sekarang dicatat di luar jadwal, tidak masuk rekap malam, dan diminta konfirmasi dulu.
              </p>
              {offConfirm ? (
                <div className="offhours-ask">
                  <p id="off-title" className="confirm-title">
                    Catat {picked.name} sekarang, di luar jam ronda?
                  </p>
                  <div className="actions">
                    <button type="button" className="btn btn-primary" onClick={() => handleStart(true)}>
                      Ya, catat di luar jadwal
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => setOffConfirm(false)}>
                      Batal
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {notice ? (
            <p className="notice" role="status">
              {notice}
            </p>
          ) : null}
        </form>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Regu yang sedang berjalan</h2>
          {active.length > 0 ? <span className="note">{active.length} regu di jalan</span> : null}
        </div>
        {active.length === 0 ? (
          <p className="note">Belum ada regu di jalan. Pilih regu dan rute di atas untuk mulai.</p>
        ) : (
        <div className="lamps">
          {active.map((patrol) => {
            const late = overdueMinutes(patrol);
            const route = routeOf(patrol);
            return (
              <article key={patrol.id} className={late > 0 ? 'lamp lamp-late' : 'lamp'}>
                <div className="lamp-main">
                  <p className="row-title">{patrol.officer}</p>
                  <p className="row-sub">{patrol.route}</p>
                </div>
                <div className="lamp-meta">
                  {offShift(patrol) ? (
                    <span className="state state-idle">Di luar jam ronda</span>
                  ) : late > 0 ? (
                    <span className="state state-late" suppressHydrationWarning>
                      <TriangleAlert size={16} aria-hidden="true" />
                      Lewat {late} menit dari {route?.minutes} menit
                    </span>
                  ) : (
                    <span className="state state-ok">Berjalan sesuai waktu</span>
                  )}
                  <span className="lamp-since" suppressHydrationWarning>
                    Mulai {formatRelativeTime(patrol.startTime)}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    finishPatrol(patrol.id);
                    flash(`${patrol.officer} kembali ke pos.`);
                  }}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Tandai selesai
                </button>
              </article>
            );
          })}
        </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Sudah kembali ke pos</h2>
          <span className="note">{done.length} putaran selesai</span>
        </div>
        {done.length === 0 ? (
          <p className="notice">Belum ada regu yang kembali. Tandai selesai untuk mencatatnya di sini.</p>
        ) : (
          <ol className="timeline">
            {done.map((patrol) => (
              <li key={patrol.id} className="timeline-item">
                <span className="timeline-time" suppressHydrationWarning>
                  {timeFormatter.format(new Date(patrol.startTime)).replace(':', '.')}
                </span>
                <div>
                  <p className="row-title">{patrol.officer}</p>
                  <p className="row-sub">
                    {patrol.route}
                    {offShift(patrol) ? ', di luar jam ronda' : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
