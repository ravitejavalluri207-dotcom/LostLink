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
      accent: 'text-[#22D3EE] bg-[#22D3EE]/10',
    },
    {
      label: 'Active Cases',
      value: activeCount,
      icon: SearchCheck,
      accent: 'text-[#7557F6] bg-[#7557F6]/15',
    },
    {
      label: 'Returned Items',
      value: returnedCount,
      icon: CheckCircle2,
      accent: 'text-[#10B981] bg-[#10B981]/15',
    },
    {
      label: 'Unread Alerts',
      value: unreadCount,
      icon: Bell,
      accent: 'text-amber-300 bg-amber-500/15',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, accent }) => (
        <div
          key={label}
          className="rounded-2xl border border-slate-800 bg-[#1F2937]/80 p-5"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {label}
            </span>
            <div className={`rounded-xl p-2 ${accent}`}>
              <Icon className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#F8FAFC]">{value}</p>
        </div>
      ))}
    </div>
  );
}
