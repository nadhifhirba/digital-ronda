import StatusPill from '@/components/status-pill';
import { groupReports, type Report, type ReportStatus, type ReportType } from '@/lib/store';
import { formatAgo } from '@/lib/format';

const typeLabel: Record<ReportType, string> = {
  keamanan: 'Keamanan',
  kebakaran: 'Kebakaran',
  kecelakaan: 'Kecelakaan',
  lainnya: 'Lainnya',
};

const groupLabel: Record<ReportStatus, string> = {
  baru: 'Belum ditangani',
  diproses: 'Sedang diproses',
  selesai: 'Sudah selesai',
};

const nextStep: Partial<Record<ReportStatus, { to: ReportStatus; label: string }>> = {
  baru: { to: 'diproses', label: 'Tandai ditangani' },
  diproses: { to: 'selesai', label: 'Tandai selesai' },
};

type Advance = (report: Report, to: ReportStatus) => void;

function FeedRow({ report, onAdvance }: { report: Report; onAdvance?: Advance }) {
  const step = onAdvance ? nextStep[report.status] : undefined;
  return (
    <li className="feed-row">
      <span className="feed-time" suppressHydrationWarning>
        {formatAgo(report.timestamp)}
      </span>
      <div>
        <p className="feed-title">{report.description}</p>
        <p className="feed-sub">
          {typeLabel[report.type]}, {report.location}, oleh {report.reportedBy}
        </p>
      </div>
      <span className="feed-state">
        <StatusPill status={report.status} />
        {step ? (
          <button type="button" className="btn btn-outline btn-small" onClick={() => onAdvance!(report, step.to)}>
            {step.label}
          </button>
        ) : null}
      </span>
    </li>
  );
}

export default function ReportFeed({
  reports,
  grouped = true,
  onAdvance,
}: {
  reports: Report[];
  grouped?: boolean;
  onAdvance?: Advance;
}) {
  if (!grouped) {
    return (
      <ol className="feed">
        {reports.map((report) => (
          <FeedRow key={report.id} report={report} onAdvance={onAdvance} />
        ))}
      </ol>
    );
  }

  return (
    <div className="feed-groups">
      {groupReports(reports).map((group) => (
        <section key={group.status} className="feed-group" aria-labelledby={`feed-${group.status}`}>
          <h3 className="feed-group-title" id={`feed-${group.status}`}>
            {groupLabel[group.status]}
            <span className="feed-group-count">{group.items.length}</span>
          </h3>
          <ol className="feed">
            {group.items.map((report) => (
              <FeedRow key={report.id} report={report} onAdvance={onAdvance} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
