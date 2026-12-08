'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, PlayCircle } from 'lucide-react';
import BlockPlan from '@/components/block-plan';
import { patrolRoutes, useDigitalRondaStore } from '@/lib/store';
import { dateTimeFormatter, formatRelativeTime } from '@/lib/format';

export default function PatroliPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const startPatrol = useDigitalRondaStore((state) => state.startPatrol);
  const finishPatrol = useDigitalRondaStore((state) => state.finishPatrol);

  const [officer, setOfficer] = useState('Regu Malam');
  const [routeId, setRouteId] = useState(patrolRoutes[1].id);
  const [notice, setNotice] = useState('');

  const active = useMemo(() => patrols.filter((p) => p.status === 'aktif'), [patrols]);
  const picked = patrolRoutes.find((r) => r.id === routeId) ?? patrolRoutes[0];
  const log = useMemo(
    () => [...patrols].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [patrols],
  );

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4000);
  };

  const handleStart = () => {
    const name = officer.trim() || 'Regu Malam';
    startPatrol(`${picked.name}: ${picked.route}`, name);
    flash(`${name} mulai ${picked.name}. Tercatat di log putaran ini.`);
  };

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Jalankan putaran malam</h1>
        <p className="lede">
          Pilih rute, catat regu, tandai selesai saat kembali ke pos.
        </p>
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
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            handleStart();
          }}
        >
          <label className="field">
            <span className="field-label">Nama regu atau petugas</span>
            <input
              className="input"
              name="regu"
              value={officer}
              onChange={(event) => setOfficer(event.target.value)}
              autoComplete="name"
              aria-describedby="regu-hint"
            />
            <span className="field-hint" id="regu-hint">
              Nama ini dipakai saat patroli baru dimulai dan muncul di log.
            </span>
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

          <div className="form-foot">
            <button type="submit" className="btn btn-primary">
              <PlayCircle size={17} aria-hidden="true" />
              Mulai patroli
            </button>
            <span className="note">Regu tercatat aktif sampai ditandai selesai.</span>
          </div>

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
        <div className="rows">
          {active.map((patrol) => (
            <div key={patrol.id} className="row">
              <div className="row-main">
                <p className="row-title">{patrol.officer}</p>
                <p className="row-sub">{patrol.route}</p>
              </div>
              <div className="row-meta">
                <span className="state state-ok">Aktif</span>
                <span suppressHydrationWarning>Mulai {formatRelativeTime(patrol.startTime)}</span>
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
              </div>
            </div>
          ))}
          {active.length === 0 ? (
            <p className="notice">Belum ada regu di jalan. Mulai satu rute di atas.</p>
          ) : null}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Log putaran</h2>
          <span className="note">{patrols.length} entri</span>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Regu dan rute</th>
              <th scope="col">Mulai</th>
              <th scope="col" className="col-num">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {log.map((patrol) => (
              <tr key={patrol.id}>
                <td>
                  {patrol.officer}
                  <span className="row-sub" style={{ display: 'block' }}>
                    {patrol.route}
                  </span>
                </td>
                <td className="clock">{dateTimeFormatter.format(new Date(patrol.startTime))}</td>
                <td className="col-num">
                  <span className={patrol.status === 'aktif' ? 'state state-ok' : 'state state-idle'}>
                    {patrol.status === 'aktif' ? 'Aktif' : 'Selesai'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
