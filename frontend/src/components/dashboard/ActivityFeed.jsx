import { Bell, Check } from 'lucide-react';

export default function ActivityFeed({ notifications = [], onMarkRead }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">Activity &amp; Notifications</h2>
        <Bell className="h-4 w-4 text-blue-700" />
      </div>

      {notifications.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {notifications.slice(0, 6).map((item) => (
            <div
              key={item.notificationId}
              className={`rounded-xl border p-3.5 ${
                item.readAt
                  ? 'border-slate-200 bg-slate-50/60 opacity-80'
                  : 'border-blue-200 bg-blue-50/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.message}</p>
                </div>
                {!item.readAt && onMarkRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.notificationId)}
                    title="Mark as read"
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-emerald-300 hover:text-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
