import { useEffect, useState } from 'react';
import { fetchNotifications, markNotificationRead } from '../services/api';
import ActivityFeed from '../components/dashboard/ActivityFeed';
import Loader from '../components/common/Loader';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchNotifications();
        if (active) setNotifications(data);
      } catch (err) {
        if (active) setError(err?.response?.data?.detail || 'Failed to load notifications.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const updated = await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.notificationId === id ? updated : n)));
    } catch {
      // Ignore transient error
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="font-wordmark text-xs uppercase tracking-widest text-[#22D3EE]">
          Updates &amp; Alerts
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#F8FAFC]">Notifications</h1>
      </div>
      {loading ? (
        <Loader label="Loading notifications…" />
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-200">
          {error}
        </div>
      ) : (
        <ActivityFeed notifications={notifications} onMarkRead={handleMarkRead} />
      )}
    </div>
  );
}
