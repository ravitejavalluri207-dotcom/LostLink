import ReportForm from '../components/reports/ReportForm';

export default function ReportFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="font-wordmark text-xs uppercase tracking-widest text-[#10B981]">
          Found Item Submission
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#F8FAFC]">Report a Found Item</h1>
        <p className="mt-2 text-sm text-slate-400">
          Keep private identifying details separate so only the rightful owner can verify ownership.
        </p>
      </div>
      <ReportForm type="found" />
    </div>
  );
}
