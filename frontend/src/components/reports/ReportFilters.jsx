import { Search, RotateCcw } from 'lucide-react';

const CATEGORIES = [
  'Backpack / Bag',
  'Bottle / Tumbler',
  'Electronics',
  'Wallet / Purse',
  'Keys / Access Card',
  'ID / Documents',
  'Eyewear',
  'Clothing / Accessories',
  'Other',
];

export default function ReportFilters({ filters, onChange, onReset }) {
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-5">
      <div className="relative lg:col-span-2">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange('search', e.target.value)}
          placeholder="Search items, venues, descriptions…"
          className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
      </div>

      <select
        value={filters.type}
        onChange={(e) => onChange('type', e.target.value)}
        className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
      >
        <option value="">All Types</option>
        <option value="lost">Lost Reports</option>
        <option value="found">Found Reports</option>
      </select>

      <select
        value={filters.category}
        onChange={(e) => onChange('category', e.target.value)}
        className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
      >
        <option value="">All Categories</option>
        {CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <div className="flex gap-2">
        <select
          value={filters.locationType}
          onChange={(e) => onChange('locationType', e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
        >
          <option value="">All Locations</option>
          <option value="campus">Campus</option>
          <option value="public">Public</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          title="Reset filters"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-slate-600 transition hover:border-blue-400 hover:text-blue-700"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
