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
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
          {error || 'Report not found.'}
        </div>
      </div>
    );
  }

  const imageSrc = resolveImageUrl(report.imageUrls?.[0]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-[#22D3EE]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Browse</span>
      </Link>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-[#1F2937]/85 shadow-xl">
        <div className="h-64 bg-[#111827]">
          {imageSrc ? (
            <img src={imageSrc} alt={report.title} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
              <Package className="h-12 w-12 text-slate-600" />
              <span className="text-xs">No photograph uploaded</span>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                report.type === 'lost'
                  ? 'bg-rose-500/90 text-white'
                  : 'bg-[#10B981]/90 text-slate-950'
              }`}
            >
              {report.type}
            </span>
            <span className="rounded-full border border-slate-700 bg-[#111827] px-3 py-1 text-xs text-slate-300">
              {report.category}
            </span>
            <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs capitalize text-[#22D3EE]">
              {report.status.replace('_', ' ')}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold text-[#F8FAFC] sm:text-3xl">{report.title}</h1>

          <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#22D3EE]" />
              {report.venueName} ({report.locationType})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#7557F6]" />
              {new Date(report.occurredAt).toLocaleString()}
            </span>
          </div>

          <div className="mt-6 border-t border-slate-800 pt-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
              Public Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{report.publicDescription}</p>
          </div>

          {report.imageAttributes && Object.keys(report.imageAttributes).length > 0 && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827]/70 p-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
                <Cpu className="h-3.5 w-3.5" />
                Detected Item Features
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-slate-300">
                {(report.imageAttributes.colours || []).map((c) => (
                  <span key={c} className="rounded-md border border-slate-700 bg-[#1F2937] px-2.5 py-1 capitalize">
                    {c}
                  </span>
                ))}
                {(report.imageAttributes.visibleAttributes || []).map((attr) => (
                  <span key={attr} className="rounded-md border border-slate-700 bg-[#1F2937] px-2.5 py-1 capitalize">
                    {attr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {'privateDetails' in report && report.privateDetails ? (
            <div className="mt-6 rounded-xl border border-[#7557F6]/40 bg-[#111827] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#22D3EE]">
                <Lock className="h-4 w-4" />
                <span>Private Verification Details (Authorised View Only)</span>
              </div>
              <p className="mt-2 text-sm text-slate-200">{report.privateDetails}</p>
            </div>
          ) : (
            report.hasPrivateVerificationDetails && (
              <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827]/70 p-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-[#22D3EE]" />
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
