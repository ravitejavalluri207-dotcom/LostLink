export default function VerificationQuestion({ question, index, value, onChange, disabled }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <label className="block text-sm font-semibold text-slate-900">
        <span className="mr-2 font-wordmark text-xs text-blue-700">Q{index + 1}.</span>
        {question.prompt}
      </label>
      {question.hint && (
        <p className="mt-1 text-xs text-slate-500">{question.hint}</p>
      )}
      <textarea
        rows={2}
        required
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(question.questionId, e.target.value)}
        placeholder="Enter your answer…"
        className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:outline-none disabled:opacity-60"
      />
    </div>
  );
}
