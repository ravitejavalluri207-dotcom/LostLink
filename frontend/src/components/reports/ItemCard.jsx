import { Link } from 'react-router-dom';
import { Calendar, Lock, MapPin, Package } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';

const STATUS_STYLES = {
  active: 'border-blue-200 bg-blue-50 text-blue-700',
  under_review: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  returned: 'border-emerald-300 bg-emerald-100 text-emerald-800',
  closed: 'border-slate-200 bg-slate-100 text-slate-600',
  flagged: 'border-rose-200 bg-rose-50 text-rose-700',
};

export default function ItemCard({ report }) {
  const imageSrc = resolveImageUrl(report.imageUrls?.[0]);
  const formattedDate = new Date(report.occurredAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs transition hover:border-blue-300 hover:shadow-md">
      <div className="relative h-44 bg-slate-100">
        {imageSrc ? (
          <img src={imageSrc} alt={report.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
            <Package className="h-9 w-9 text-slate-300" />
            <span className="text-xs font-medium text-slate-500">{report.category}</span>
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide shadow-xs ${
            report.type === 'lost'
              ? 'bg-rose-600 text-white'
              : 'bg-emerald-600 text-white'
          }`}
        >
          {report.type}
        </span>
        <span
          className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
            STATUS_STYLES[report.status] || STATUS_STYLES.active
          }`}
        >
          {report.status.replace('_', ' ')}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>{report.category}</span>
          <span className="capitalize">{report.locationType}</span>
        </div>

        <h3 className="mt-1.5 text-base font-bold text-slate-900 line-clamp-1">
          {report.title}
        </h3>
        <p className="mt-2 flex-1 text-sm text-slate-600 line-clamp-2">
          {report.publicDescription}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-teal-700" />
            <span className="truncate">{report.venueName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-blue-700" />
              <span>{formattedDate}</span>
            </span>
            {report.hasPrivateVerificationDetails && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                <Lock className="h-3 w-3" />
                Private check
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/reports/${report.reportId}`}
          className="mt-4 block rounded-xl border border-slate-200 bg-slate-50 py-2 text-center text-xs font-semibold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
