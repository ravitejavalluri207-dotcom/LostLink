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
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${badgeClass}`}>
          {heading}
        </span>
        <Link to={`/reports/${report.reportId}`} className="text-xs font-semibold text-blue-700 hover:underline">
          Open Report
        </Link>
      </div>
      {imageSrc && (
        <img
          src={imageSrc}
          alt={report.title}
          className="mt-3 h-40 w-full rounded-xl bg-slate-100 object-cover"
        />
      )}
      <h3 className="mt-3 text-lg font-bold text-slate-900">{report.title}</h3>
      <p className="mt-1 text-xs font-medium text-slate-500">{report.category}</p>
      <p className="mt-2 text-sm text-slate-600">{report.publicDescription}</p>
      <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-teal-700" />
          <span>{report.venueName} ({report.locationType})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-blue-700" />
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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-teal-700">
              Match Evaluation · {match.matchId}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Composite Score: {totalScore.toFixed(1)} / 100
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase text-blue-800">
              {triageBand} triage
            </span>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
              {status.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              This match score is triage guidance only and never proof of ownership. Private
              verification details remain protected throughout review.
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {SCORE_ITEMS.map(({ key, label, weight }) => {
            const val = componentScores?.[key] ?? 0;
            return (
              <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  {label} ({weight})
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">{val.toFixed(1)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-700 to-teal-600"
                    style={{ width: `${Math.min(100, Math.max(0, val))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Why these reports matched
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
            {reasons.map((reason, idx) => (
              <li key={idx}>• {reason}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ReportSummaryBox
          heading="Lost Report"
          badgeClass="bg-rose-50 text-rose-700 ring-1 ring-rose-200"
          report={lostReport}
        />
        <ReportSummaryBox
          heading="Found Report"
          badgeClass="bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
          report={foundReport}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5 text-blue-700" />
          <div>
            <p className="text-sm font-bold text-slate-900">Private Ownership Verification</p>
            <p className="text-xs text-slate-600">
              Answer private ownership questions, track human review approval, and confirm safe handover.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to={`/matches/${match.matchId}/verify`}
            className="shrink-0 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
          >
            Open Verification
          </Link>
          <Link
            to="/matches"
            className="shrink-0 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Matches
          </Link>
        </div>
      </div>
    </div>
  );
}
