'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ReportType = 'keamanan' | 'kebakaran' | 'kecelakaan' | 'lainnya';
export type ReportStatus = 'baru' | 'diproses' | 'selesai';
export type PatrolStatus = 'aktif' | 'selesai';

export type Checkpoint = {
  id: string;
  name: string;
  location: string;
  lat: number;
  lng: number;
  lastChecked: string | null;
  checkedBy: string;
  hour: string;
};

export type Report = {
  id: string;
  type: ReportType;
  description: string;
  location: string;
  reportedBy: string;
  timestamp: string;
  status: ReportStatus;
  photoUrl?: string;
};

export type Patrol = {
  id: string;
  officer: string;
  route: string;
  startTime: string;
  status: PatrolStatus;
};

type SubmitReportInput = {
  type: ReportType;
  description: string;
  location: string;
  reportedBy: string;
  photoUrl?: string;
};

type DigitalRondaStore = {
  checkpoints: Checkpoint[];
  reports: Report[];
  patrols: Patrol[];
  submitReport: (input: SubmitReportInput) => Report;
  raiseEmergency: (location: string, officer?: string) => Report;
  startPatrol: (route: string, officer: string) => Patrol;
  finishPatrol: (patrolId: string) => void;
  setReportStatus: (reportId: string, status: ReportStatus) => void;
  markCheckpointChecked: (checkpointId: string, checkedBy: string) => void;
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const WIB = 7 * HOUR;

export const wibMinutes = (at: number) => {
  const local = new Date(at + WIB);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
};

const clockMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split('.').map(Number);
  return h * 60 + m;
};

const SHIFT_START = clockMinutes('23.00');
const SHIFT_END = clockMinutes('04.00');

export const onShift = (at: number) => {
  const m = wibMinutes(at);
  return m >= SHIFT_START || m < SHIFT_END;
};

const seedAnchor = (at: number) => {
  if (onShift(at)) return at;
  const midnight = Math.floor((at + WIB) / DAY) * DAY - WIB;
  return midnight + 2 * HOUR;
};


const createId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

export function seedState(at: number) {
  const anchor = seedAnchor(at);
  const seedNight = anchor === at;
  const minutesAgo = (minutes: number) => new Date(anchor - minutes * 60 * 1000).toISOString();

  const checkpoints: Checkpoint[] = [
    {
      id: 'cp-1',
      name: 'Pos 1',
      location: 'Jl. Melati Raya Blok A',
      lat: -6.2148,
      lng: 106.8454,
      lastChecked: minutesAgo(18),
      checkedBy: 'Budi',
      hour: '23.00',
    },
    {
      id: 'cp-2',
      name: 'Pos 2',
      location: 'Jl. Kenanga 02',
      lat: -6.2162,
      lng: 106.8471,
      lastChecked: minutesAgo(7),
      checkedBy: 'Rizal',
      hour: '01.00',
    },
    {
      id: 'cp-3',
      name: 'Pos 3',
      location: 'Gang Dahlia Timur',
      lat: -6.2181,
      lng: 106.8447,
      lastChecked: minutesAgo(33),
      checkedBy: 'Maya',
      hour: '02.00',
    },
    {
      id: 'cp-4',
      name: 'Pos 4',
      location: 'Perum Cempaka Indah',
      lat: -6.2129,
      lng: 106.8489,
      lastChecked: null,
      checkedBy: 'Sari',
      hour: '03.00',
    },
    {
      id: 'cp-5',
      name: 'Pos 5',
      location: 'Jl. Mawar Asri Ujung',
      lat: -6.2194,
      lng: 106.8428,
      lastChecked: null,
      checkedBy: 'Fajar',
      hour: '04.00',
    },
  ];

  const reports: Report[] = [
    {
      id: 'rp-1',
      type: 'keamanan',
      description: 'Motor tanpa plat lewat berulang kali di sekitar gerbang komplek setelah jam 1 pagi.',
      location: 'Gerbang Utama RW 08',
      reportedBy: 'Rina',
      timestamp: minutesAgo(14),
      status: 'diproses',
    },
    {
      id: 'rp-2',
      type: 'kebakaran',
      description: 'Terlihat percikan dari kabel lampu teras rumah kosong di blok C.',
      location: 'Blok C-12',
      reportedBy: 'Andi',
      timestamp: minutesAgo(41),
      status: 'selesai',
    },
    {
      id: 'rp-3',
      type: 'kecelakaan',
      description: 'Pengendara terpeleset di jalan basah dekat tikungan pos 3.',
      location: 'Tikungan Pos 3',
      reportedBy: 'Maya',
      timestamp: minutesAgo(64),
      status: 'diproses',
    },
    {
      id: 'rp-4',
      type: 'lainnya',
      description: 'Lampu jalan padam di jalur belakang sehingga area terasa gelap.',
      location: 'Jalur Belakang RT 04',
      reportedBy: 'Warga RT 04',
      timestamp: minutesAgo(89),
      status: 'baru',
    },
  ];

  const patrols: Patrol[] = [
    {
      id: 'pt-1',
      officer: 'Budi & Fajar',
      route: 'Rute Utara: Pos 1 → Pos 3 → Pos 5',
      startTime: minutesAgo(22),
      status: seedNight ? 'aktif' : 'selesai',
    },
    {
      id: 'pt-2',
      officer: 'Rizal',
      route: 'Rute Tengah: Pos 2 → Pos 4 → Pos 2',
      startTime: minutesAgo(58),
      status: seedNight ? 'aktif' : 'selesai',
    },
    {
      id: 'pt-3',
      officer: 'Sari & Maya',
      route: 'Rute Selatan: Pos 5 → Pos 4 → Pos 3',
      startTime: minutesAgo(110),
      status: 'selesai',
    },
  ];
  return { checkpoints, reports, patrols };
}

const PRERENDER_AT = Date.UTC(2026, 11, 10, 19, 0);

export const patrolRoutes = [
  {
    id: 'route-1',
    regu: 'Regu 1',
    name: 'Rute Utara',
    route: 'Pos 1 → Pos 3 → Pos 5',
    stops: ['cp-1', 'cp-3', 'cp-5'],
    distance: '2,8 km',
    duration: '35 menit',
    minutes: 35,
    focus: 'Jalur perumahan padat dan gerbang utama',
  },
  {
    id: 'route-2',
    regu: 'Regu 2',
    name: 'Rute Tengah',
    route: 'Pos 2 → Pos 4 → Pos 2',
    stops: ['cp-2', 'cp-4', 'cp-2'],
    distance: '1,9 km',
    duration: '25 menit',
    minutes: 25,
    focus: 'Jalan kecil dan titik lampu jalan',
  },
  {
    id: 'route-3',
    regu: 'Regu 3',
    name: 'Rute Selatan',
    route: 'Pos 5 → Pos 4 → Pos 3',
    stops: ['cp-5', 'cp-4', 'cp-3'],
    distance: '3,1 km',
    duration: '40 menit',
    minutes: 40,
    focus: 'Perum Cempaka, Gang Dahlia, dan akses belakang yang sepi',
  },
];

export const jadwalJaga = {
  from: '23.00',
  to: '04.00',
  putaran: [
    { id: 1, label: 'Putaran 1', regu: 'Regu 1', from: '23.00', to: '01.00' },
    { id: 2, label: 'Putaran 2', regu: 'Regu 2', from: '01.00', to: '03.00' },
    { id: 3, label: 'Putaran 3', regu: 'Regu 3', from: '03.00', to: '04.00' },
  ],
};

export type Putaran = (typeof jadwalJaga.putaran)[number];

export type ShiftState =
  | { kind: 'jaga'; slot: Putaran; next: Putaran | null; minutesLeft: number }
  | { kind: 'siang'; first: Putaran; minutesToStart: number };

const untilClock = (from: number, to: number) => (to - from + 24 * 60) % (24 * 60);

export const shiftState = (at: number): ShiftState => {
  const m = wibMinutes(at);
  if (!onShift(at)) {
    return { kind: 'siang', first: jadwalJaga.putaran[0], minutesToStart: untilClock(m, SHIFT_START) };
  }
  const index = jadwalJaga.putaran.findIndex((p) => {
    const from = clockMinutes(p.from);
    const to = clockMinutes(p.to);
    return from < to ? m >= from && m < to : m >= from || m < to;
  });
  const slot = jadwalJaga.putaran[Math.max(0, index)];
  return {
    kind: 'jaga',
    slot,
    next: jadwalJaga.putaran[index + 1] ?? null,
    minutesLeft: untilClock(m, clockMinutes(slot.to)),
  };
};

export const formatSpan = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} menit`;
  return m === 0 ? `${h} jam` : `${h} jam ${m} menit`;
};

const giliran = (id?: number) => {
  const slot = jadwalJaga.putaran.find((p) => p.id === id);
  return slot ? `${slot.regu}, ${slot.from} sampai ${slot.to}` : `${jadwalJaga.from} sampai ${jadwalJaga.to}`;
};

export const jadwalRingkas = () => {
  const starts = jadwalJaga.putaran.map((p, i) =>
    i === 0 ? `${p.regu} mulai pukul ${p.from}` : `${p.regu.toLowerCase()} pukul ${p.from}`,
  );
  const last = starts.pop();
  return `Pos dijaga pukul ${jadwalJaga.from} sampai ${jadwalJaga.to}. ${starts.join(', ')}, dan ${last}.`;
};

export const members = [
  { id: 'm-1', name: 'Budi Santoso', role: 'Koordinator ronda', slot: 1, shift: giliran(1) },
  { id: 'm-2', name: 'Sari Lestari', role: 'Operator laporan', slot: 1, shift: giliran(1) },
  { id: 'm-3', name: 'Rizal Pratama', role: 'Patroli keliling', slot: 2, shift: giliran(2) },
  { id: 'm-4', name: 'Maya Putri', role: 'Kontrol pintu gerbang', slot: 2, shift: giliran(2) },
  { id: 'm-5', name: 'Deni Wicaksono', role: 'Monitoring kamera', slot: 3, shift: giliran(3) },
  { id: 'm-6', name: 'Fajar Hidayat', role: 'Cadangan cepat tanggap', slot: null, shift: `Siaga ${giliran()}` },
];

export const routeOf = (patrol: Patrol) => patrolRoutes.find((r) => patrol.route.startsWith(r.name));

export const overdueMinutes = (patrol: Patrol, at = Date.now()) => {
  const route = routeOf(patrol);
  if (!route || patrol.status !== 'aktif') return 0;
  const elapsed = Math.round((at - new Date(patrol.startTime).getTime()) / 60000);
  return Math.max(0, elapsed - route.minutes);
};

const statusOrder: ReportStatus[] = ['baru', 'diproses', 'selesai'];

export const newestFirst = (list: Report[]) =>
  [...list].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

export const groupReports = (list: Report[]) =>
  statusOrder
    .map((status) => ({ status, items: newestFirst(list.filter((r) => r.status === status)) }))
    .filter((group) => group.items.length > 0);

export const sortReports = (list: Report[]) => groupReports(list).flatMap((group) => group.items);

export const useDigitalRondaStore = create<DigitalRondaStore>()(
  persist(
    (set) => ({
      ...seedState(PRERENDER_AT),
      submitReport: ({ type, description, location, reportedBy, photoUrl }) => {
        const report: Report = {
          id: createId('rp'),
          type,
          description,
          location,
          reportedBy,
          photoUrl,
          timestamp: new Date().toISOString(),
          status: 'baru',
        };

        set((state) => ({ reports: [report, ...state.reports] }));
        return report;
      },
      raiseEmergency: (location, officer = 'Tombol darurat') => {
        const report: Report = {
          id: createId('panic'),
          type: 'keamanan',
          description: 'Tombol darurat ditekan. Mohon respons cepat ke lokasi warga.',
          location,
          reportedBy: officer,
          timestamp: new Date().toISOString(),
          status: 'baru',
        };

        set((state) => ({ reports: [report, ...state.reports] }));
        return report;
      },
      startPatrol: (route, officer) => {
        const patrol: Patrol = {
          id: createId('pt'),
          officer,
          route,
          startTime: new Date().toISOString(),
          status: 'aktif',
        };

        set((state) => ({ patrols: [patrol, ...state.patrols] }));
        return patrol;
      },
      finishPatrol: (patrolId) => {
        set((state) => ({
          patrols: state.patrols.map((patrol) => (patrol.id === patrolId ? { ...patrol, status: 'selesai' } : patrol)),
        }));
      },
      setReportStatus: (reportId, status) => {
        set((state) => ({
          reports: state.reports.map((report) => (report.id === reportId ? { ...report, status } : report)),
        }));
      },
      markCheckpointChecked: (checkpointId, checkedBy) => {
        set((state) => ({
          checkpoints: state.checkpoints.map((checkpoint) =>
            checkpoint.id === checkpointId
              ? { ...checkpoint, checkedBy, lastChecked: new Date().toISOString() }
              : checkpoint,
          ),
        }));
      },
    }),
    {
      name: 'ronda-rw08',
      version: 2,
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<DigitalRondaStore>;
        return {
          ...state,
          patrols: (state.patrols ?? []).map((patrol) => {
            const route = patrolRoutes.find((r) => patrol.route.startsWith(r.name));
            return route ? { ...patrol, route: `${route.name}: ${route.route}` } : patrol;
          }),
        } as DigitalRondaStore;
      },
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: (state) => ({
        checkpoints: state.checkpoints,
        patrols: state.patrols,
        reports: state.reports.map(({ photoUrl, ...rest }) =>
          photoUrl && !photoUrl.startsWith('blob:') ? { ...rest, photoUrl } : rest,
        ),
      }),
    },
  ),
);
