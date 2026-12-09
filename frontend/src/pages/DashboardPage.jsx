import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchNotifications, fetchReports, markNotificationRead } from '../services/api';
import Loader from '../components/common/Loader';
import StatsCards from '../components/dashboard/StatsCards';
import RecentReports from '../components/dashboard/RecentReports';
import ActivityFeed from '../components/dashboard/ActivityFeed';

export default function DashboardPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [myReports, myNotifications] = await Promise.all([
          fetchReports({ mine: true }),
          fetchNotifications(),
        ]);
        if (active) {
          setReports(myReports);
          setNotifications(myNotifications);
        }
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.detail || err?.message || 'Failed to load dashboard.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleMarkRead = async (notificationId) => {
    try {
      const updated = await markNotificationRead(notificationId);
      setNotifications((prev) =>
        prev.map((item) => (item.notificationId === notificationId ? updated : item))
      );
    } catch {
      // Ignore transient UI error
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-wordmark text-xs uppercase tracking-widest text-[#22D3EE]">
            Personal Recovery Hub
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#F8FAFC]">
            Welcome, {user?.displayName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-2 rounded-xl bg-[#7557F6] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6446e5]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Report Lost</span>
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-2 rounded-xl border border-[#22D3EE]/40 bg-[#1F2937] px-4 py-2.5 text-sm font-semibold text-[#22D3EE] hover:border-[#22D3EE]"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Report Found</span>
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#1F2937] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500"
          >
            <Search className="h-4 w-4" />
            <span>Browse All</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <Loader label="Loading dashboard…" />
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
          {error}
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <StatsCards reports={reports} notifications={notifications} />
          <div className="grid gap-6 lg:grid-cols-2">
            <RecentReports reports={reports} />
            <ActivityFeed notifications={notifications} onMarkRead={handleMarkRead} />
          </div>
        </div>
      )}
    </div>
  );
}
