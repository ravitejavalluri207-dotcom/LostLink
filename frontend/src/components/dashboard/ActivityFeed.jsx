import { Bell, Check } from 'lucide-react';

export default function ActivityFeed({ notifications = [], onMarkRead }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#1F2937]/80 p-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <h2 className="text-lg font-semibold text-[#F8FAFC]">Activity &amp; Notifications</h2>
        <Bell className="h-4 w-4 text-[#22D3EE]" />
      </div>

      {notifications.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          No notifications yet.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {notifications.slice(0, 6).map((item) => (
            <div
              key={item.notificationId}
              className={`rounded-xl border p-3.5 ${
                item.readAt
                  ? 'border-slate-800 bg-[#111827]/50 opacity-75'
                  : 'border-[#7557F6]/30 bg-[#111827]/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#F8FAFC]">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.message}</p>
                </div>
                {!item.readAt && onMarkRead && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.notificationId)}
                    title="Mark as read"
                    className="shrink-0 rounded-lg border border-slate-700 bg-[#1F2937] p-1.5 text-slate-300 hover:border-[#10B981]/50 hover:text-[#10B981]"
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
