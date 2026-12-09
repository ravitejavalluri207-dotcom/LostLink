import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';

export default function PlaceholderPage({ title, description, milestone = 'Milestone 2' }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/75 p-8 text-center shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#7557F6]/15 text-[#22D3EE] ring-1 ring-[#7557F6]/30">
          <Layers className="h-6 w-6" />
        </div>
        <span className="mt-4 inline-block rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs font-medium text-[#22D3EE]">
          Planned for {milestone}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#F8FAFC] sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
          {description}
        </p>
        <div className="mt-7 flex justify-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111827] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-[#7557F6] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
