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

function FeedRow({ report }: { report: Report }) {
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
      </span>
    </li>
  );
}

export default function ReportFeed({ reports, grouped = true }: { reports: Report[]; grouped?: boolean }) {
  if (!grouped) {
    return (
      <ol className="feed">
        {reports.map((report) => (
          <FeedRow key={report.id} report={report} />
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
              <FeedRow key={report.id} report={report} />
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
