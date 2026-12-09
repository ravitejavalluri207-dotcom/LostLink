import ReportForm from '../components/reports/ReportForm';

export default function ReportLostPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="font-wordmark text-xs uppercase tracking-widest text-rose-300">
          Lost Item Submission
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#F8FAFC]">Report a Lost Item</h1>
        <p className="mt-2 text-sm text-slate-400">
          Provide accurate public details and optional private identifying notes to assist recovery.
        </p>
      </div>
      <ReportForm type="lost" />
    </div>
  );
}
