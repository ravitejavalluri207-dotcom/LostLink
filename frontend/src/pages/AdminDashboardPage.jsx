import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck, XCircle } from 'lucide-react';
import {
  decideAdminVerification,
  fetchAdminReports,
  fetchAdminVerifications,
  moderateAdminReport,
} from '../services/api';
import Loader from '../components/common/Loader';

const ADMIN_STATUSES = ['active', 'under_review', 'approved', 'returned', 'flagged', 'closed'];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('verifications');
  const [reports, setReports] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [handoverInputs, setHandoverInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [repData, verData] = await Promise.all([
        fetchAdminReports(),
        fetchAdminVerifications(),
      ]);
      setReports(repData);
      setVerifications(verData);
      const locMap = {};
      verData.forEach((v) => {
        locMap[v.verificationId] = v.safeHandoverLocation || '';
      });
      setHandoverInputs(locMap);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to load admin review queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleModerate = async (reportId, nextStatus) => {
    setBusyId(reportId);
    try {
      const updated = await moderateAdminReport(reportId, nextStatus);
      setReports((prev) => prev.map((r) => (r.reportId === reportId ? updated : r)));
    } catch (err) {
      setError(err?.response?.data?.detail || 'Moderation update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleVerificationDecision = async (verificationId, decision) => {
    setBusyId(verificationId);
    setError(null);
    try {
      const updated = await decideAdminVerification(verificationId, {
        decision,
        safeHandoverLocation: handoverInputs[verificationId] || undefined,
      });
      setVerifications((prev) =>
        prev.map((v) => (v.verificationId === verificationId ? updated : v))
      );
    } catch (err) {
      setError(err?.response?.data?.detail || 'Decision update failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#7557F6]/15 p-2.5 text-[#22D3EE] ring-1 ring-[#7557F6]/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="font-wordmark text-xs uppercase tracking-widest text-[#22D3EE]">
              Authorised Moderation &amp; Claims
            </p>
            <h1 className="text-3xl font-bold text-[#F8FAFC]">Admin Review Dashboard</h1>
          </div>
        </div>

        <div className="flex gap-2 rounded-xl border border-slate-800 bg-[#1F2937] p-1">
          <button
            type="button"
            onClick={() => setTab('verifications')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'verifications' ? 'bg-[#7557F6] text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Verification Queue ({verifications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === 'reports' ? 'bg-[#7557F6] text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            Reports ({reports.length})
          </button>
        </div>
      </div>

      {loading ? (
        <Loader label="Loading admin review queues…" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-200">
          {error}
        </div>
      ) : tab === 'verifications' ? (
        verifications.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-800 bg-[#1F2937]/70 p-12 text-center text-sm text-slate-400">
            No ownership verification claims submitted yet.
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            {verifications.map((ver) => (
              <div
                key={ver.verificationId}
                className="rounded-2xl border border-slate-800 bg-[#1F2937]/85 p-6 shadow-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <span className="font-wordmark text-xs text-[#22D3EE]">
                      {ver.verificationId} · Match {ver.matchId}
                    </span>
                    <h2 className="mt-1 text-lg font-bold text-[#F8FAFC]">
                      {ver.lostReportTitle} ↔ {ver.foundReportTitle}
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-semibold capitalize text-[#22D3EE]">
                    {ver.reviewStatus.replace(/_/g, ' ')} · {ver.attempts}/{ver.maxAttempts} attempts
                  </span>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#7557F6]/30 bg-[#111827] p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE]">
                      <Lock className="h-3.5 w-3.5" />
                      Finder Private Details (Admin Eyes Only)
                    </p>
                    <p className="mt-2 text-sm text-slate-200">
                      {ver.foundPrivateDetails || 'No private notes recorded by finder.'}
                    </p>
                    {ver.evaluationSummary && (
                      <p className="mt-3 border-t border-slate-800 pt-2.5 text-xs text-slate-400">
                        AI Assessment: {ver.evaluationSummary}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#111827] p-4">
                    <p className="text-xs font-semibold text-slate-300">Claimant Latest Answers</p>
                    {ver.latestAnswers?.length ? (
                      <ul className="mt-2 space-y-2 text-xs text-slate-200">
                        {ver.latestAnswers.map((ans) => (
                          <li key={ans.questionId} className="rounded-lg bg-[#1F2937] p-2.5">
                            <span className="text-slate-400">{ans.questionId}: </span>
                            {ans.answer}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-slate-400">Awaiting claimant answers.</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={handoverInputs[ver.verificationId] || ''}
                    onChange={(e) =>
                      setHandoverInputs((prev) => ({
                        ...prev,
                        [ver.verificationId]: e.target.value,
                      }))
                    }
                    placeholder="Safe handover location (e.g., Campus Security Desk)"
                    className="flex-1 rounded-xl border border-slate-700 bg-[#111827] px-3.5 py-2 text-xs text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === ver.verificationId}
                      onClick={() => handleVerificationDecision(ver.verificationId, 'approved')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === ver.verificationId}
                      onClick={() => handleVerificationDecision(ver.verificationId, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="mt-8 space-y-4">
          {reports.map((report) => (
            <div
              key={report.reportId}
              className="rounded-2xl border border-slate-800 bg-[#1F2937]/80 p-5"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                        report.type === 'lost'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-[#10B981]/20 text-[#10B981]'
                      }`}
                    >
                      {report.type}
                    </span>
                    <span className="text-slate-400">{report.category}</span>
                    <span className="text-slate-500">· {report.venueName}</span>
                    <span className="text-slate-500">· Org: {report.organisationId || 'public'}</span>
                  </div>

                  <Link
                    to={`/reports/${report.reportId}`}
                    className="block text-lg font-semibold text-[#F8FAFC] hover:text-[#22D3EE]"
                  >
                    {report.title}
                  </Link>
                  <p className="text-sm text-slate-300">{report.publicDescription}</p>
                  {report.privateDetails && (
                    <p className="text-xs text-[#22D3EE]">
                      Private verification note: {report.privateDetails}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <select
                    aria-label="Moderate status"
                    disabled={busyId === report.reportId}
                    value={report.status}
                    onChange={(e) => handleModerate(report.reportId, e.target.value)}
                    className="rounded-xl border border-slate-700 bg-[#111827] px-3 py-2 text-xs font-medium text-[#F8FAFC] focus:border-[#22D3EE] focus:outline-none"
                  >
                    {ADMIN_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
