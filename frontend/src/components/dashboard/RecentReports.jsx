import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';

export default function RecentReports({ reports = [] }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/80 p-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <h2 className="text-lg font-semibold text-[#F8FAFC]">Your Recent Reports</h2>
        <Link
          to="/my-reports"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE] hover:underline"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {reports.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          You have not submitted any reports yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {reports.slice(0, 5).map((report) => (
            <Link
              key={report.reportId}
              to={`/reports/${report.reportId}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827]/70 p-3.5 transition hover:border-[#7557F6]/50"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      report.type === 'lost'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-[#10B981]/20 text-[#10B981]'
                    }`}
                  >
                    {report.type}
                  </span>
                  <span className="truncate text-sm font-medium text-[#F8FAFC]">
                    {report.title}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                  <MapPin className="h-3 w-3 text-[#22D3EE]" />
                  <span className="truncate">{report.venueName}</span>
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-slate-700 bg-[#1F2937] px-2.5 py-1 text-xs capitalize text-slate-300">
                {report.status.replace('_', ' ')}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
