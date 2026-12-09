import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { fetchMatches, runMatching } from '../services/api';
import MatchCard from '../components/matches/MatchCard';
import Loader from '../components/common/Loader';

export default function MatchesPage() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMatches();
      setMatches(data);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleRunMatching = async () => {
    setRunning(true);
    setError(null);
    try {
      await runMatching();
      await loadMatches();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to run matching.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-wordmark text-xs font-semibold uppercase tracking-widest text-teal-700">
            Explainable Candidate Discovery
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Candidate Matches</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ranked lost/found leads using category, description, location, and time signals.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunMatching}
          disabled={running || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Scanning Reports…' : 'Scan for Matches'}</span>
        </button>
      </div>

      {loading ? (
        <Loader label="Loading ranked match leads…" />
      ) : error ? (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          {error}
        </div>
      ) : matches.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <Sparkles className="mx-auto h-10 w-10 text-blue-700" />
          <h2 className="mt-3 text-lg font-semibold text-slate-900">No candidate matches yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Tap &ldquo;Scan for Matches&rdquo; to check active opposite-type reports for your items.
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {matches.map((match) => (
            <MatchCard key={match.matchId} match={match} />
          ))}
        </div>
      )}
    </div>
  );
}
