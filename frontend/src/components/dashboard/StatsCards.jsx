import { Bell, CheckCircle2, FileText, SearchCheck } from 'lucide-react';

export default function StatsCards({ reports = [], notifications = [] }) {
  const activeCount = reports.filter((r) => r.status === 'active').length;
  const returnedCount = reports.filter((r) => r.status === 'returned').length;
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const cards = [
    {
      label: 'My Reports',
      value: reports.length,
      icon: FileText,
      accent: 'text-blue-700 bg-blue-50 ring-1 ring-blue-100',
    },
    {
      label: 'Active Cases',
      value: activeCount,
      icon: SearchCheck,
      accent: 'text-teal-700 bg-teal-50 ring-1 ring-teal-100',
    },
    {
      label: 'Returned Items',
      value: returnedCount,
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50 ring-1 ring-emerald-100',
    },
    {
      label: 'Unread Alerts',
      value: unreadCount,
      icon: Bell,
      accent: 'text-amber-700 bg-amber-50 ring-1 ring-amber-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, accent }) => (
        <div
          key={label}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {label}
            </span>
            <div className={`rounded-xl p-2 ${accent}`}>
              <Icon className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
        </div>
      ))}
    </div>
  );
}
