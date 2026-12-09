import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { fetchMatchById } from '../services/api';
import MatchDetails from '../components/matches/MatchDetails';
import Loader from '../components/common/Loader';

export default function MatchDetailPage() {
  const { matchId } = useParams();
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchMatchById(matchId);
        if (active) setMatch(data);
      } catch (err) {
        if (active) setError(err?.response?.data?.detail || err?.message || 'Match could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [matchId]);

  if (loading) return <Loader label="Loading match details…" />;

  if (error || !match) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error || 'Match not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <MatchDetails match={match} />
    </div>
  );
}
