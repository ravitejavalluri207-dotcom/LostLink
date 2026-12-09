import { Link } from 'react-router-dom';
import { Calendar, Lock, MapPin, Package } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';

const STATUS_STYLES = {
  active: 'border-[#22D3EE]/30 bg-[#22D3EE]/10 text-[#22D3EE]',
  under_review: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  approved: 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]',
  returned: 'border-[#10B981]/40 bg-[#10B981]/20 text-emerald-200',
  closed: 'border-slate-600 bg-slate-700/40 text-slate-300',
  flagged: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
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
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#1F2937]/80 transition hover:border-[#7557F6]/50">
      <div className="relative h-44 bg-[#111827]">
        {imageSrc ? (
          <img src={imageSrc} alt={report.title} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-500">
            <Package className="h-9 w-9 text-slate-600" />
            <span className="text-xs">{report.category}</span>
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${
            report.type === 'lost'
              ? 'bg-rose-500/90 text-white'
              : 'bg-[#10B981]/90 text-slate-950'
          }`}
        >
          {report.type}
        </span>
        <span
          className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize backdrop-blur ${
            STATUS_STYLES[report.status] || STATUS_STYLES.active
          }`}
        >
          {report.status.replace('_', ' ')}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>{report.category}</span>
          <span className="capitalize">{report.locationType}</span>
        </div>

        <h3 className="mt-1.5 text-base font-semibold text-[#F8FAFC] line-clamp-1">
          {report.title}
        </h3>
        <p className="mt-2 flex-1 text-sm text-slate-300 line-clamp-2">
          {report.publicDescription}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#22D3EE]" />
            <span className="truncate">{report.venueName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#7557F6]" />
              <span>{formattedDate}</span>
            </span>
            {report.hasPrivateVerificationDetails && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#22D3EE]">
                <Lock className="h-3 w-3" />
                Private check
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/reports/${report.reportId}`}
          className="mt-4 block rounded-xl border border-slate-700 bg-[#111827] py-2 text-center text-xs font-semibold text-slate-200 transition hover:border-[#7557F6] hover:text-white"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
