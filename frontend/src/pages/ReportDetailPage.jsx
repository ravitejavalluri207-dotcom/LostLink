import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Cpu, Lock, MapPin, Package } from 'lucide-react';
import { fetchReportById, resolveImageUrl } from '../services/api';
import Loader from '../components/common/Loader';

export default function ReportDetailPage() {
  const { reportId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchReportById(reportId);
        if (active) setReport(data);
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.detail || err?.message || 'Report could not be loaded.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reportId]);

  if (loading) return <Loader label="Loading report details…" />;

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link
          to="/browse"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Browse</span>
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error || 'Report not found.'}
        </div>
      </div>
    );
  }

  const imageSrc = resolveImageUrl(report.imageUrls?.[0]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Browse</span>
      </Link>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-64 bg-slate-100">
          {imageSrc ? (
            <img src={imageSrc} alt={report.title} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
              <Package className="h-12 w-12 text-slate-300" />
              <span className="text-xs font-medium text-slate-500">No photograph uploaded</span>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                report.type === 'lost'
                  ? 'bg-rose-600 text-white'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {report.type}
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
              {report.category}
            </span>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
              {report.status.replace('_', ' ')}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">{report.title}</h1>

          <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-teal-700" />
              {report.venueName} ({report.locationType})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-blue-700" />
              {new Date(report.occurredAt).toLocaleString()}
            </span>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Public Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{report.publicDescription}</p>
          </div>

          {report.imageAttributes && Object.keys(report.imageAttributes).length > 0 && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700">
                <Cpu className="h-3.5 w-3.5" />
                Detected Item Features
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-700">
                {(report.imageAttributes.colours || []).map((c) => (
                  <span key={c} className="rounded-md border border-slate-200 bg-white px-2.5 py-1 capitalize">
                    {c}
                  </span>
                ))}
                {(report.imageAttributes.visibleAttributes || []).map((attr) => (
                  <span key={attr} className="rounded-md border border-slate-200 bg-white px-2.5 py-1 capitalize">
                    {attr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {'privateDetails' in report && report.privateDetails ? (
            <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                <Lock className="h-4 w-4 text-blue-700" />
                <span>Private Verification Details (Authorised View Only)</span>
              </div>
              <p className="mt-2 text-sm text-slate-700">{report.privateDetails}</p>
            </div>
          ) : (
            report.hasPrivateVerificationDetails && (
              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-teal-700" />
                  Private verification details are stored securely and hidden from public view.
                </span>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
