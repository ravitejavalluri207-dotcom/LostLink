import { useCallback, useEffect, useState } from 'react';
import { PackageSearch } from 'lucide-react';
import { fetchReports } from '../services/api';
import ReportFilters from '../components/reports/ReportFilters';
import ItemCard from '../components/reports/ItemCard';
import Loader from '../components/common/Loader';

const INITIAL_FILTERS = {
  search: '',
  type: '',
  category: '',
  locationType: '',
};

export default function BrowseItemsPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReports(filters);
      setReports(data);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(loadReports, 180);
    return () => clearTimeout(timer);
  }, [loadReports]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6">
        <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-teal-700">
          Public-Safe Directory
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
          Browse Lost &amp; Found Items
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Private verification details and exact coordinates are never exposed in public listings.
        </p>
      </div>

      <ReportFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />

      {loading ? (
        <Loader label="Fetching public reports…" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error}
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <PackageSearch className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No matching reports</h2>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search filters or submit a new report.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => (
            <ItemCard key={report.reportId} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
