import { Link } from 'react-router-dom';
import { Calendar, Lock, MapPin, ShieldAlert } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';

const SCORE_ITEMS = [
  { key: 'imageSimilarity', label: 'Image Similarity', weight: '35%' },
  { key: 'descriptionSimilarity', label: 'Description Similarity', weight: '25%' },
  { key: 'categoryAgreement', label: 'Category Agreement', weight: '15%' },
  { key: 'locationRelevance', label: 'Location Relevance', weight: '15%' },
  { key: 'timeRelevance', label: 'Date / Time Relevance', weight: '10%' },
];

function ReportSummaryBox({ heading, badgeClass, report }) {
  const imageSrc = resolveImageUrl(report.imageUrls?.[0]);
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#111827]/80 p-5">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${badgeClass}`}>
          {heading}
        </span>
        <Link to={`/reports/${report.reportId}`} className="text-xs font-medium text-[#22D3EE] hover:underline">
          Open Report
        </Link>
      </div>
      {imageSrc && (
        <img
          src={imageSrc}
          alt={report.title}
          className="mt-3 h-40 w-full rounded-xl object-cover bg-slate-950"
        />
      )}
      <h3 className="mt-3 text-lg font-semibold text-[#F8FAFC]">{report.title}</h3>
      <p className="mt-1 text-xs text-slate-400">{report.category}</p>
      <p className="mt-2 text-sm text-slate-300">{report.publicDescription}</p>
      <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#22D3EE]" />
          <span>{report.venueName} ({report.locationType})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-[#7557F6]" />
          <span>{new Date(report.occurredAt).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

export default function MatchDetails({ match }) {
  const { lostReport, foundReport, componentScores, totalScore, triageBand, reasons, status } = match;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="font-wordmark text-xs uppercase tracking-widest text-[#22D3EE]">
              Match Evaluation · {match.matchId}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#F8FAFC]">
              Composite Score: {totalScore.toFixed(1)} / 100
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold uppercase text-[#22D3EE]">
              {triageBand} triage
            </span>
            <span className="rounded-full border border-slate-700 bg-[#111827] px-3 py-1 text-xs capitalize text-slate-200">
              {status.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              This match score is triage guidance only and never proof of ownership. Private
              verification details are withheld until ownership verification and review in Milestone 5 &amp; 6.
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SCORE_ITEMS.map(({ key, label, weight }) => {
            const val = componentScores?.[key] ?? 0;
            return (
              <div key={key} className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
                <p className="text-[11px] text-slate-400">
                  {label} ({weight})
                </p>
                <p className="mt-1 text-xl font-bold text-[#F8FAFC]">{val.toFixed(1)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7557F6] to-[#22D3EE]"
                    style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-[#111827]/70 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Why these reports matched
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
            {reasons.map((reason, idx) => (
              <li key={idx}>• {reason}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ReportSummaryBox
          heading="Lost Report"
          badgeClass="bg-rose-500/20 text-rose-300"
          report={lostReport}
        />
        <ReportSummaryBox
          heading="Found Report"
          badgeClass="bg-[#10B981]/20 text-[#10B981]"
          report={foundReport}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#7557F6]/40 bg-[#1F2937]/80 p-5">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5 text-[#22D3EE]" />
          <div>
            <p className="text-sm font-semibold text-[#F8FAFC]">Private Ownership Verification</p>
            <p className="text-xs text-slate-400">
              Answer private ownership questions, track human review approval, and confirm safe handover.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to={`/matches/${match.matchId}/verify`}
            className="shrink-0 rounded-xl bg-[#7557F6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6446e5]"
          >
            Open Verification
          </Link>
          <Link
            to="/matches"
            className="shrink-0 rounded-xl border border-slate-700 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-[#22D3EE]"
          >
            Back to Matches
          </Link>
        </div>
      </div>
    </div>
  );
}
