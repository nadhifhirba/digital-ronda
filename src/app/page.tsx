'use client';

import { useEffect, useMemo, useState } from 'react';
import { BellRing, ShieldAlert, Siren, Radio } from 'lucide-react';
import { IconBell, IconPin, IconRoute, IconUsers } from '@/components/icons';
import { useDigitalRondaStore } from '@/lib/store';
import { dateTimeFormatter, formatRelativeTime } from '@/lib/format';

const reportTypeLabel: Record<string, string> = {
  keamanan: 'Keamanan', kebakaran: 'Kebakaran', kecelakaan: 'Kecelakaan', lainnya: 'Lainnya',
};

export default function DashboardPage() {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const raiseEmergency = useDigitalRondaStore((state) => state.raiseEmergency);

  const [panicSeconds, setPanicSeconds] = useState(0);
  const [panicNote, setPanicNote] = useState('Siaga penuh di area permukiman malam ini.');

  useEffect(() => {
    if (panicSeconds <= 0) return;
    const timer = setInterval(() => setPanicSeconds((c) => (c <= 1 ? 0 : c - 1)), 1000);
    return () => clearInterval(timer);
  }, [panicSeconds > 0]);

  const sortedReports = useMemo(
    () => [...reports].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [reports],
  );

  const activePatrols = patrols.filter((p) => p.status === 'aktif');
  const recentReports = sortedReports.slice(0, 4);
  const freshCheckpoints = checkpoints.filter(
    (c) => Date.now() - new Date(c.lastChecked).getTime() < 45 * 60 * 1000,
  );

  return (
    <div className="relative z-10 space-y-4">
      {/* Status bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#0A1A0E] px-4 py-2.5 text-xs border border-[#22C55E]/10">
        <span className="status-indicator">
          <span className="status-dot green" aria-hidden="true" />
          <span>SIAGA</span>
        </span>
        <span className="text-[#64748B]">|</span>
        <span className="data-mono text-[#94A3B8]">
          {activePatrols.length} PATROLS · {freshCheckpoints.length}/{checkpoints.length} CKP FRESH
        </span>
        <span className="ml-auto data-mono text-[#64748B]">
          {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB
        </span>
      </div>

      {/* Emergency button */}
      <section aria-label="Tombol darurat">
        <div aria-live="assertive" className="sr-only">
          {panicSeconds > 0 ? `Darurat aktif, ${panicSeconds} detik tersisa` : 'Darurat tidak aktif'}
        </div>
        {panicSeconds > 0 ? (
          <div className="rounded-xl border-2 border-[#DC2626]/50 bg-[#1A0A0A] p-8 text-center">
            <Siren size={40} className="mx-auto mb-4 text-[#DC2626] animate-pulse" aria-hidden="true" />
            <p className="data-mono text-2xl font-bold text-[#DC2626] uppercase tracking-[0.2em]">PANIC ACTIVE</p>
            <p className="mt-3 text-5xl font-black text-[#F59E0B]" style={{ fontFamily: "var(--font-share-tech)" }}>
              {panicSeconds}s
            </p>
            <p className="mt-2 text-sm text-[#94A3B8]">{panicNote}</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              raiseEmergency(panicNote);
              setPanicSeconds(30);
            }}
            aria-label="Aktifkan sirene darurat selama 30 detik"
            className="emergency-btn"
          >
            <Siren size={24} aria-hidden="true" />
            Aktifkan darurat
          </button>
        )}
      </section>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Patroli aktif', value: activePatrols.length, icon: IconRoute, color: '#22C55E' },
          { label: 'Checkpoint segar', value: freshCheckpoints.length, icon: IconPin, color: '#F59E0B' },
          { label: 'Laporan baru', value: reports.filter(r => r.status === 'baru').length, icon: IconBell, color: '#3B82F6' },
          { label: 'Warga terdaftar', value: '847', icon: IconUsers, color: '#94A3B8' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="tactical-panel p-5">
              <div className="flex items-center gap-2 mb-3">
                <Icon className="stat-icon" style={{ color: stat.color }} />
                <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#64748B]">{stat.label}</span>
              </div>
              <span className="data-mono text-3xl font-bold text-[#E2E8F0]">{stat.value}</span>
            </div>
          );
        })}
      </div>

      {/* Active patrols */}
      <section>
        <h2 className="section-title mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.15em] text-[#22C55E]">
          <Radio size={14} aria-hidden="true" />
          Rute patroli aktif
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {['Rute Utara', 'Rute Tengah', 'Rute Selatan'].map((route, i) => {
            const isActive = i < activePatrols.length;
            return (
              <div
                key={route}
                className="checkpoint-card"
                style={{ borderLeft: `3px solid ${isActive ? '#22C55E' : '#64748B30'}` }}
              >
                <div className="flex items-center justify-between">
                  <span className="section-title text-base font-bold">{route}</span>
                  <span className={`status-dot ${isActive ? 'green' : ''}`} style={!isActive ? { background: '#64748B', boxShadow: 'none' } : {}} />
                </div>
                <p className="mt-2 data-mono text-[11px] text-[#64748B]">
                  {isActive ? 'ON PATROL' : 'STANDBY'}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent reports */}
      <section>
        <h2 className="section-title mb-4 flex items-center gap-2 text-sm uppercase tracking-[0.15em] text-[#F59E0B]">
          <BellRing size={14} aria-hidden="true" />
          Laporan terbaru
        </h2>
        <div className="space-y-2">
          {recentReports.length === 0 ? (
            <div className="tactical-panel p-8 text-center">
              <ShieldAlert size={28} className="mx-auto mb-3 text-[#22C55E]" aria-hidden="true" />
              <p className="data-mono text-sm text-[#64748B]">Belum ada laporan, area aman.</p>
            </div>
          ) : (
            recentReports.map((report) => (
              <div key={report.id} className="tactical-panel flex items-center justify-between p-5">
                <div className="flex items-start gap-4">
                  <span className={`status-dot mt-1.5 ${report.status === 'baru' ? 'red' : report.status === 'diproses' ? 'amber' : 'green'}`} />
                  <div>
                    <p className="section-title text-sm font-bold">
                      {reportTypeLabel[report.type] || 'Lainnya'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">{report.description}</p>
                  </div>
                </div>
                <span className="data-mono shrink-0 text-[11px] text-[#64748B]">
                  {formatRelativeTime(report.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
