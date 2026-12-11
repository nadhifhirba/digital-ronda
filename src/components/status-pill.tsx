import { CircleCheck, CircleDot, Hourglass, type LucideIcon } from 'lucide-react';
import type { ReportStatus } from '@/lib/store';

const config: Record<ReportStatus, { label: string; icon: LucideIcon }> = {
  baru: { label: 'Baru', icon: CircleDot },
  diproses: { label: 'Diproses', icon: Hourglass },
  selesai: { label: 'Selesai', icon: CircleCheck },
};

export default function StatusPill({ status }: { status: ReportStatus }) {
  const { label, icon: Icon } = config[status];
  return (
    <span className={`pill pill-${status}`}>
      <Icon size={15} aria-hidden="true" />
      {label}
    </span>
  );
}
