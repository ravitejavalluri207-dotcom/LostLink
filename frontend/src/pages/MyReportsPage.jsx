import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, PlusCircle } from 'lucide-react';
import { fetchReports, updateReportStatus } from '../services/api';
import Loader from '../components/common/Loader';

export default function MyReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReports({ mine: true });
      setReports(data);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load your reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (reportId, nextStatus) => {
    setUpdatingId(reportId);
    try {
      const updated = await updateReportStatus(reportId, nextStatus);
      setReports((prev) => prev.map((r) => (r.reportId === reportId ? { ...r, status: updated.status } : r)));
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-blue-700">
            Reporter Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">My Reports</h1>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <PlusCircle className="h-4 w-4" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-600/30 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
          >
            <PlusCircle className="h-4 w-4" />
            Report Found
          </Link>
        </div>
      </div>

      {loading ? (
        <Loader label="Loading your reports…" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          {error}
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No reports submitted yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Submit a lost or found report to begin tracking recovery progress.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {reports.map((report) => (
            <div
              key={report.reportId}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      report.type === 'lost'
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                        : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    }`}
                  >
                    {report.type}
                  </span>
                  <span className="text-xs font-medium text-slate-600">{report.category}</span>
                  <span className="text-xs text-slate-400">· {report.venueName}</span>
                </div>
                <Link
                  to={`/reports/${report.reportId}`}
                  className="mt-1.5 block text-lg font-bold text-slate-900 hover:text-blue-700"
                >
                  {report.title}
                </Link>
                <p className="mt-1 text-sm text-slate-600 line-clamp-2">{report.publicDescription}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <select
                  aria-label="Update report status"
                  disabled={updatingId === report.reportId}
                  value={report.status}
                  onChange={(e) => handleStatusChange(report.reportId, e.target.value)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="active">Active</option>
                  <option value="returned">Returned</option>
                  <option value="closed">Closed</option>
                </select>
                <Link
                  to={`/reports/${report.reportId}`}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                >
                  Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
