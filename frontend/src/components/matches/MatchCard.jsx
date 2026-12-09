import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

const BAND_STYLES = {
  high: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  medium: 'border-blue-200 bg-blue-50 text-blue-800',
  low: 'border-slate-200 bg-slate-100 text-slate-600',
};

const SCORE_LABELS = [
  { key: 'imageSimilarity', label: 'Image (35%)' },
  { key: 'descriptionSimilarity', label: 'Description (25%)' },
  { key: 'categoryAgreement', label: 'Category (15%)' },
  { key: 'locationRelevance', label: 'Location (15%)' },
  { key: 'timeRelevance', label: 'Time (10%)' },
];

export default function MatchCard({ match }) {
  const { lostReport, foundReport, componentScores, totalScore, triageBand, reasons } = match;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-blue-300 hover:shadow-md sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 font-wordmark text-lg font-bold text-blue-800 ring-1 ring-blue-200">
            {Math.round(totalScore)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                Match Lead · {totalScore.toFixed(1)} / 100
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                  BAND_STYLES[triageBand] || BAND_STYLES.low
                }`}
              >
                {triageBand} signal
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Candidate discovery lead only — private ownership verification required.
            </p>
          </div>
        </div>

        <Link
          to={`/matches/${match.matchId}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
        >
          <span>Inspect Match</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-700 ring-1 ring-rose-200">
            Lost Report
          </span>
          <h3 className="mt-2 text-sm font-bold text-slate-900">{lostReport.title}</h3>
          <p className="mt-1 text-xs text-slate-600 line-clamp-2">{lostReport.publicDescription}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-teal-700" />
            {lostReport.venueName}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700 ring-1 ring-emerald-200">
            Found Report
          </span>
          <h3 className="mt-2 text-sm font-bold text-slate-900">{foundReport.title}</h3>
          <p className="mt-1 text-xs text-slate-600 line-clamp-2">{foundReport.publicDescription}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-teal-700" />
            {foundReport.venueName}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {SCORE_LABELS.map(({ key, label }) => {
          const val = componentScores?.[key] ?? 0;
          return (
            <div key={key} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>{label}</span>
                <span className="font-semibold text-slate-800">{Math.round(val)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-700 to-teal-600"
                  style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {reasons?.length > 0 && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            Explainable Signals
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
            {reasons.slice(0, 4).map((reason, idx) => (
              <li key={idx}>• {reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
        <span>Hidden identifying details remain protected until private ownership verification.</span>
      </div>
    </article>
  );
}
