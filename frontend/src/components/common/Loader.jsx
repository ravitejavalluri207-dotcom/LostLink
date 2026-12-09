import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-slate-300">
      <Loader2 className="h-7 w-7 animate-spin text-[#22D3EE]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
