export default function VerificationQuestion({ question, index, value, onChange, disabled }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#111827]/75 p-4">
      <label className="block text-sm font-medium text-[#F8FAFC]">
        <span className="mr-2 font-wordmark text-xs text-[#22D3EE]">Q{index + 1}.</span>
        {question.prompt}
      </label>
      {question.hint && (
        <p className="mt-1 text-xs text-slate-400">{question.hint}</p>
      )}
      <textarea
        rows={2}
        required
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(question.questionId, e.target.value)}
        placeholder="Enter your answer…"
        className="mt-2.5 w-full rounded-xl border border-slate-700 bg-[#1F2937] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
      />
    </div>
  );
}
