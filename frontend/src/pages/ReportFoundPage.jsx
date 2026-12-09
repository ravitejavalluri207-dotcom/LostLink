import ReportForm from '../components/reports/ReportForm';

export default function ReportFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6">
        <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-emerald-700">
          Found Item Submission
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Report a Found Item</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Keep private identifying details separate so only the rightful owner can verify ownership.
        </p>
      </div>
      <ReportForm type="found" />
    </div>
  );
}
