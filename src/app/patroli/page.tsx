'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, PlayCircle, TriangleAlert } from 'lucide-react';
import BlockPlan from '@/components/block-plan';
import { formatSpan, onShift, overdueMinutes, patrolRoutes, routeOf, shiftState, useDigitalRondaStore } from '@/lib/store';
import useNow from '@/components/use-now';
import { formatRelativeTime, timeFormatter } from '@/lib/format';

export default function PatroliPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const startPatrol = useDigitalRondaStore((state) => state.startPatrol);
  const finishPatrol = useDigitalRondaStore((state) => state.finishPatrol);

  const [officer, setOfficer] = useState('Regu Malam');
  const [routeId, setRouteId] = useState(patrolRoutes[1].id);
  const [notice, setNotice] = useState('');
  const [offConfirm, setOffConfirm] = useState(false);
  const now = useNow();
  const shift = now === null ? null : shiftState(now);
  const offHours = shift?.kind === 'siang';
  const offShift = (patrol: { startTime: string }) => !onShift(new Date(patrol.startTime).getTime());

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

  const officerName = officer.trim();
  const officerError = !officerName
    ? 'Nama regu wajib diisi.'
    : officerName.length < 3
      ? 'Nama regu minimal 3 huruf.'
      : officerName.length > 40
        ? 'Nama regu maksimal 40 huruf.'
        : '';
  const [officerTouched, setOfficerTouched] = useState(false);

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
          <div className="plan-frame">
            <BlockPlan
              checkpoints={checkpoints}
              path={picked.stops}
              lit={picked.stops[0]}
              label={`Rute ${picked.name} di peta blok RW 08`}
            />
          </div>
          <p className="note" style={{ marginTop: 'var(--space-md)' }}>
            Garis terang mengikuti {picked.name}: {picked.route}. {picked.distance}, {picked.duration}.
          </p>
        </div>

        <form
          className="form patrol-form"
          onSubmit={(event) => {
            event.preventDefault();
            handleStart();
          }}
        >
          <label className="field">
            <span className="field-label">
              Nama regu atau petugas <span className="req">wajib</span>
            </span>
            <input
              className="input"
              name="regu"
              value={officer}
              onChange={(event) => setOfficer(event.target.value)}
              onBlur={() => setOfficerTouched(true)}
              autoComplete="name"
              aria-invalid={Boolean(officerError && officerTouched)}
              aria-describedby="regu-hint"
            />
            {officerError && officerTouched ? (
              <span className="field-error" id="regu-hint" role="alert">
                {officerError}
              </span>
            ) : (
              <span className="field-hint" id="regu-hint">
                Nama ini muncul di log patroli.
              </span>
            )}
          </label>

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
            <button type="submit" className="btn btn-primary" disabled={Boolean(officerError)}>
              <PlayCircle size={17} aria-hidden="true" />
              Mulai patroli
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
          <span className="note">{active.length} regu di jalan</span>
        </div>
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
          {active.length === 0 ? <p className="notice">Belum ada regu di jalan. Mulai satu rute di atas.</p> : null}
        </div>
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
