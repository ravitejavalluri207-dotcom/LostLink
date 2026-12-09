import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldAlert, Sparkles } from 'lucide-react';

const BAND_STYLES = {
  high: 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]',
  medium: 'border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]',
  low: 'border-slate-600 bg-slate-700/40 text-slate-300',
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
    <article className="rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-6 shadow-lg transition hover:border-[#7557F6]/50">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#7557F6]/15 font-wordmark text-lg font-bold text-[#22D3EE] ring-1 ring-[#7557F6]/40">
            {Math.round(totalScore)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#F8FAFC]">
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
            <p className="mt-0.5 text-xs text-slate-400">
              Candidate discovery lead only — private ownership verification required.
            </p>
          </div>
        </div>

        <Link
          to={`/matches/${match.matchId}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7557F6] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6446e5]"
        >
          <span>Inspect Match</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#111827]/75 p-4">
          <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-300">
            Lost Report
          </span>
          <h3 className="mt-2 text-sm font-semibold text-[#F8FAFC]">{lostReport.title}</h3>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2">{lostReport.publicDescription}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-[#22D3EE]" />
            {lostReport.venueName}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111827]/75 p-4">
          <span className="rounded-full bg-[#10B981]/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#10B981]">
            Found Report
          </span>
          <h3 className="mt-2 text-sm font-semibold text-[#F8FAFC]">{foundReport.title}</h3>
          <p className="mt-1 text-xs text-slate-400 line-clamp-2">{foundReport.publicDescription}</p>
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-[#22D3EE]" />
            {foundReport.venueName}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {SCORE_LABELS.map(({ key, label }) => {
          const val = componentScores?.[key] ?? 0;
          return (
            <div key={key} className="rounded-lg bg-[#111827]/70 p-2.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{label}</span>
                <span className="font-semibold text-slate-200">{Math.round(val)}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7557F6] to-[#22D3EE]"
                  style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {reasons?.length > 0 && (
        <div className="mt-4 rounded-xl border border-slate-800 bg-[#111827]/50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE]">
            <Sparkles className="h-3.5 w-3.5" />
            Explainable Signals
          </p>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-300">
            {reasons.slice(0, 4).map((reason, idx) => (
              <li key={idx}>• {reason}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
        <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
        <span>Hidden identifying details remain protected until private ownership verification.</span>
      </div>
    </article>
  );
}
