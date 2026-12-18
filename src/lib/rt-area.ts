import type { Checkpoint, Report, ReportType } from '@/lib/store';

export type LatLng = [number, number];

export const RT_NAME = 'RT 04';
export const RW_NAME = 'RW 08';

export const RT_BOUNDARY: LatLng[] = [
  [-6.215, 106.845],
  [-6.2149, 106.8468],
  [-6.2156, 106.8476],
  [-6.2169, 106.8474],
  [-6.2172, 106.8458],
  [-6.2165, 106.8447],
];

export const POST_AT: Record<string, LatLng> = {
  'cp-1': [-6.2151, 106.8456],
  'cp-2': [-6.2155, 106.847],
  'cp-3': [-6.2163, 106.8452],
  'cp-4': [-6.2167, 106.8467],
  'cp-5': [-6.216, 106.8461],
};

const REPORT_AT: Record<string, LatLng> = {
  'rp-1': [-6.2149, 106.8453],
  'rp-2': [-6.2158, 106.8466],
  'rp-3': [-6.2165, 106.845],
  'rp-4': [-6.217, 106.8462],
};

export const typeLabel: Record<ReportType, string> = {
  keamanan: 'Keamanan',
  kebakaran: 'Kebakaran',
  kecelakaan: 'Kecelakaan',
  lainnya: 'Lainnya',
};

const hash = (value: string) => {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
};

export const reportAt = (report: Report, checkpoints: Checkpoint[]): LatLng | null => {
  const fixed = REPORT_AT[report.id];
  if (fixed) return fixed;
  const post = checkpoints.find((c) => new RegExp(`\\b${c.name}\\b`, 'i').test(report.location));
  if (!post) return null;
  const base = POST_AT[post.id];
  if (!base) return null;
  const h = hash(report.id);
  const angle = (h % 360) * (Math.PI / 180);
  return [base[0] + Math.sin(angle) * 0.00012, base[1] + Math.cos(angle) * 0.00012];
};

export const reportKey = (report: Report, all: Report[]) => {
  const ordered = [...all].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const index = ordered.findIndex((r) => r.id === report.id);
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
};
