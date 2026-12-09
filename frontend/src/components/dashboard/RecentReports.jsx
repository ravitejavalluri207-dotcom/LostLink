import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';

export default function RecentReports({ reports = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">Your Recent Reports</h2>
        <Link
          to="/my-reports"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {reports.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          You have not submitted any reports yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {reports.slice(0, 5).map((report) => (
            <Link
              key={report.reportId}
              to={`/reports/${report.reportId}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-300 hover:bg-white"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      report.type === 'lost'
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                        : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    }`}
                  >
                    {report.type}
                  </span>
                  <span className="truncate text-sm font-semibold text-slate-900">
                    {report.title}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3 w-3 text-teal-700" />
                  <span className="truncate">{report.venueName}</span>
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                {report.status.replace('_', ' ')}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
