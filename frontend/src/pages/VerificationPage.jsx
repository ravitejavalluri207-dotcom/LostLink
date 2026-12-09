import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  confirmHandover,
  fetchMatchById,
  fetchVerification,
  submitVerification,
} from '../services/api';
import Loader from '../components/common/Loader';
import VerificationQuestion from '../components/verification/VerificationQuestion';

const REVIEW_BADGES = {
  awaiting_answers: 'border-slate-200 bg-slate-100 text-slate-700',
  ready_for_approval: 'border-blue-200 bg-blue-50 text-blue-800',
  human_review_required: 'border-amber-200 bg-amber-50 text-amber-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  rejected: 'border-rose-200 bg-rose-50 text-rose-700',
};

export default function VerificationPage() {
  const { matchId } = useParams();
  const [match, setMatch] = useState(null);
  const [verification, setVerification] = useState(null);
  const [answersMap, setAnswersMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [matchData, verData] = await Promise.all([
        fetchMatchById(matchId),
        fetchVerification(matchId),
      ]);
      setMatch(matchData);
      setVerification(verData);
      const initial = {};
      (verData.questions || []).forEach((q) => {
        const prev = (verData.latestAnswers || []).find((a) => a.questionId === q.questionId);
        initial[q.questionId] = prev?.answer || '';
      });
      setAnswersMap(initial);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Unable to load verification.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAnswerChange = (questionId, value) => {
    setAnswersMap((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitAnswers = async (e) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const payload = (verification.questions || []).map((q) => ({
      questionId: q.questionId,
      answer: (answersMap[q.questionId] || '').trim(),
    }));

    if (payload.some((item) => !item.answer)) {
      setError('Please answer all verification questions before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await submitVerification(matchId, payload);
      setVerification(updated);
      const refreshedMatch = await fetchMatchById(matchId);
      setMatch(refreshedMatch);
      setFeedback(
        updated.reviewStatus === 'ready_for_approval'
          ? 'Your answers have been logged and marked ready for review approval.'
          : 'Your answers have been recorded and routed to human review.'
      );
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Verification submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmHandover = async () => {
    setError(null);
    setConfirming(true);
    try {
      const updated = await confirmHandover(matchId);
      setVerification(updated);
      const refreshedMatch = await fetchMatchById(matchId);
      setMatch(refreshedMatch);
      setFeedback('Item recovery confirmed and marked as returned.');
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Could not confirm handover.');
    } finally {
      setConfirming(false);
    }
  };

  if (loading) return <Loader label="Loading private ownership verification…" />;

  if (!match || !verification) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error || 'Verification record unavailable.'}
        </div>
      </div>
    );
  }

  const isFinalised = verification.reviewStatus === 'approved' || verification.reviewStatus === 'rejected';
  const attemptsExhausted = verification.attempts >= verification.maxAttempts;
  const canSubmit = !isFinalised && !attemptsExhausted;
  const isReturned = match.status === 'returned';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to={`/matches/${matchId}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Match Details</span>
      </Link>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-teal-700">
              Private Ownership Check
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">{match.lostReport.title}</h1>
            <p className="mt-1 text-xs text-slate-500">
              Matched against found report: <span className="font-medium text-slate-700">{match.foundReport.title}</span>
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                REVIEW_BADGES[verification.reviewStatus] || REVIEW_BADGES.awaiting_answers
              }`}
            >
              {verification.reviewStatus.replace(/_/g, ' ')}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Attempts: {verification.attempts} / {verification.maxAttempts}
            </span>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {verification.reviewStatus === 'approved' && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              <div className="flex-1">
                <h2 className="text-base font-bold text-slate-900">
                  {isReturned ? 'Item Returned & Closed' : 'Approved for Safe Handover'}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-900">
                  <MapPin className="h-4 w-4 text-teal-700" />
                  <span>{verification.safeHandoverLocation}</span>
                </p>
                {verification.reviewNote && (
                  <p className="mt-1.5 text-xs text-slate-600">Reviewer note: {verification.reviewNote}</p>
                )}

                {!isReturned && (
                  <button
                    type="button"
                    onClick={handleConfirmHandover}
                    disabled={confirming}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{confirming ? 'Confirming…' : 'Confirm Item Was Returned'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitAnswers} className="mt-6 space-y-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Lock className="h-3.5 w-3.5 text-blue-700" />
            <span>
              Finder private notes are never shown here. Automated checks assist staff review and never transfer ownership silently.
            </span>
          </div>

          {(verification.questions || []).map((q, idx) => (
            <VerificationQuestion
              key={q.questionId}
              question={q}
              index={idx}
              value={answersMap[q.questionId] || ''}
              onChange={handleAnswerChange}
              disabled={!canSubmit || submitting}
            />
          ))}

          {canSubmit ? (
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Submitting Answers…' : 'Submit Private Verification'}</span>
              </button>
            </div>
          ) : (
            !isFinalised && (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                Maximum attempts reached. An authorised reviewer will inspect this case in the Review Queue.
              </p>
            )
          )}
        </form>
      </div>
    </div>
  );
}
